import { describe, it, expect } from 'vitest'
import {
  sortByOrderDate, sumTotalCost, sumOrderValue, countByStatus, sumStatusCounts, computeOrderHealth, buildCategoryData,
  pickTopCategory, maxCategoryValue, buildOrderTrend, maxOrderCount, buildTopProducts, computeRevenueGoal,
  formatRevenueGoal, calculatePercentage
} from '../../../client/src/pure/orders'

describe('simple order helpers', () => {
  it('sortByOrderDate does not mutate', () => {
    const list = [{ order_date: '2025-02-01' }, { order_date: '2025-01-01' }]
    expect(sortByOrderDate(list).map(o => o.order_date)).toEqual(['2025-01-01', '2025-02-01'])
    expect(list[0].order_date).toBe('2025-02-01')
  })
  it('sums treat missing as 0', () => {
    expect(sumTotalCost([{ total_cost: 5 }, {}])).toBe(5)
    expect(sumOrderValue([{ total_value: 7 }, {}])).toBe(7)
    expect(sumOrderValue([])).toBe(0)
  })
  it('countByStatus is case-insensitive and ignores unknown', () => {
    const counts = countByStatus([{ status: 'Delivered' }, { status: 'SHIPPED' }, { status: 'processing' }, { status: 'Backordered' }, { status: 'Cancelled' }])
    expect(counts).toEqual({ delivered: 1, shipped: 1, processing: 1, backordered: 1 })
    expect(sumStatusCounts(counts)).toBe(4)
    expect(sumStatusCounts(countByStatus([]))).toBe(0)
  })
})

describe('computeOrderHealth', () => {
  it('handles empty', () => {
    expect(computeOrderHealth([])).toEqual({ totalOrders: 0, totalValue: 0, avgOrderValue: 0, onTimeRate: 0, avgFulfillmentDays: 0 })
  })
  it('computes rates and averages', () => {
    const orders = [
      { status: 'Delivered', total_value: 100, order_date: '2025-01-01', expected_delivery: '2025-01-10', actual_delivery: '2025-01-05' },
      { status: 'Delivered', total_value: 300, order_date: '2025-01-01', expected_delivery: '2025-01-03', actual_delivery: '2025-01-07' },
      { status: 'Delivered', total_value: 0 },
      { status: 'Shipped' }
    ]
    const h = computeOrderHealth(orders)
    expect(h.totalOrders).toBe(4)
    expect(h.totalValue).toBe(400)
    expect(h.avgOrderValue).toBe(100)
    expect(h.onTimeRate).toBeCloseTo(100 / 3)
    expect(h.avgFulfillmentDays).toBe(5)
  })
})

describe('categories', () => {
  const inventory = [
    { sku: 'A', category: 'Sensors', quantity_on_hand: 2, unit_cost: 10 },
    { sku: 'B', category: 'sensors', quantity_on_hand: 1, unit_cost: 5 },
    { sku: 'C', category: 'Actuators', quantity_on_hand: 1, unit_cost: 100 }
  ]
  const orders = [{ items: [{ sku: 'A' }] }, {}, { items: [{ sku: 'C' }] }]
  it('includes all inventory for period all', () => {
    const data = buildCategoryData(orders, inventory, 'all')
    expect(data).toEqual([
      { name: 'Sensors', value: 25, color: '#64748b', category: 'sensors', count: 2 },
      { name: 'Actuators', value: 100, color: '#64748b', category: 'actuators', count: 1 }
    ])
  })
  it('only ordered skus for a period', () => {
    const data = buildCategoryData(orders, inventory, '2025-01', '#000')
    expect(data.map(d => [d.category, d.value, d.color])).toEqual([['sensors', 20, '#000'], ['actuators', 100, '#000']])
  })
  it('pickTopCategory and maxCategoryValue', () => {
    expect(pickTopCategory([])).toBeNull()
    expect(maxCategoryValue([])).toBe(1)
    const cats = [{ value: 1 }, { value: 9 }, { value: 3 }]
    expect(pickTopCategory(cats)).toBe(cats[1])
    expect(maxCategoryValue(cats)).toBe(9)
  })
})

describe('order trend', () => {
  it('counts orders per month and ignores invalid', () => {
    const trend = buildOrderTrend([
      { order_date: '2025-01-15T12:00:00' }, { order_date: '2025-01-20T12:00:00' }, { order_date: '2025-12-02T12:00:00' },
      { order_date: 'garbage' }, { order_date: null }, null
    ])
    expect(trend).toHaveLength(12)
    expect(trend[0]).toEqual({ month: 'Jan', orders: 2 })
    expect(trend[11]).toEqual({ month: 'Dec', orders: 1 })
  })
  it('tolerates non arrays', () => {
    expect(buildOrderTrend(null).every(m => m.orders === 0)).toBe(true)
  })
  it('maxOrderCount', () => {
    expect(maxOrderCount([])).toBe(10)
    expect(maxOrderCount([{ orders: 3 }])).toBe(10)
    expect(maxOrderCount([{ orders: 11 }])).toBe(20)
  })
})

describe('buildTopProducts', () => {
  const inventory = [
    { sku: 'A', category: 'Sensors', warehouse: 'Tokyo', quantity_on_hand: 50, reorder_point: 10 },
    { sku: 'B', category: 'Actuators', warehouse: 'London', quantity_on_hand: 5, reorder_point: 10 }
  ]
  const orders = [
    { order_date: '2025-03-01', items: [{ sku: 'A', name: 'Aa', quantity: 2, unit_price: 10 }, { sku: 'Z', name: 'Zed', quantity: 1, unit_price: 1 }] },
    { order_date: '2025-01-01', items: [{ sku: 'A', name: 'Aa', quantity: 1, unit_price: 10 }, { sku: 'B', name: 'Bb', quantity: 4, unit_price: 5 }] },
    { order_date: null, items: [{ sku: 'A', name: 'Aa', quantity: 1, unit_price: 10 }] },
    { order_date: '2025-01-01' }
  ]
  it('aggregates, takes the earliest date and sorts by date then revenue', () => {
    const top = buildTopProducts(orders, inventory)
    expect(top.map(p => p.sku)).toEqual(['A', 'B', 'Z'])
    const a = top.find(p => p.sku === 'A')
    expect(a).toMatchObject({ unitsOrdered: 4, revenue: 40, firstOrderDate: '2025-01-01', stockLevel: 'In Stock', quantityOnHand: 50, reorderPoint: 10 })
    expect(top.find(p => p.sku === 'B').stockLevel).toBe('Low Stock')
    expect(top.find(p => p.sku === 'Z')).toMatchObject({ category: 'Unknown', warehouse: 'Unknown', stockLevel: 'Unknown', quantityOnHand: null, reorderPoint: null })
  })
  it('breaks date ties by revenue', () => {
    const top = buildTopProducts([{ order_date: '2025-01-01', items: [
      { sku: 'A', name: 'a', quantity: 1, unit_price: 1 }, { sku: 'B', name: 'b', quantity: 1, unit_price: 9 }
    ] }], inventory)
    expect(top.map(p => p.sku)).toEqual(['B', 'A'])
  })
  it('sorts products without dates last', () => {
    const top = buildTopProducts([
      { order_date: null, items: [{ sku: 'A', name: 'a', quantity: 1, unit_price: 1 }] },
      { order_date: '2025-05-01', items: [{ sku: 'B', name: 'b', quantity: 1, unit_price: 1 }] }
    ], inventory)
    expect(top.map(p => p.sku)).toEqual(['B', 'A'])
  })
  it('orders several undated products by revenue', () => {
    const top = buildTopProducts([
      { order_date: null, items: [{ sku: 'A', name: 'a', quantity: 1, unit_price: 1 }, { sku: 'B', name: 'b', quantity: 1, unit_price: 5 }] },
      { order_date: '2025-05-01', items: [{ sku: 'Z', name: 'z', quantity: 1, unit_price: 1 }] }
    ], inventory)
    expect(top.map(p => p.sku)).toEqual(['Z', 'B', 'A'])
  })
  it('fills a missing first date from a later order', () => {
    const top = buildTopProducts([
      { order_date: null, items: [{ sku: 'A', name: 'a', quantity: 1, unit_price: 1 }] },
      { order_date: '2025-05-01', items: [{ sku: 'A', name: 'a', quantity: 1, unit_price: 1 }] }
    ], inventory)
    expect(top[0].firstOrderDate).toBe('2025-05-01')
  })
  it('skips products missing from filtered inventory', () => {
    const top = buildTopProducts(orders, inventory, { location: 'Tokyo' })
    expect(top.map(p => p.sku)).toEqual(['A', 'B'])
    expect(buildTopProducts(orders, inventory, { category: 'Sensors' }).find(p => p.sku === 'Z')).toBeUndefined()
  })
  it('limits results', () => {
    expect(buildTopProducts(orders, inventory, {}, 1)).toHaveLength(1)
  })
})

describe('revenue goal', () => {
  it('computeRevenueGoal', () => {
    expect(computeRevenueGoal('all')).toBe(9600000)
    expect(computeRevenueGoal('2025-01')).toBe(800000)
  })
  it('formatRevenueGoal', () => {
    expect(formatRevenueGoal(9600000)).toBe('$9.6M')
    expect(formatRevenueGoal(800000)).toBe('$800K')
  })
  it('calculatePercentage', () => {
    expect(calculatePercentage(1, 3)).toBe('33.33')
  })
})
