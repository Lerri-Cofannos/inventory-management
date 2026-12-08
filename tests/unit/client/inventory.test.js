import { describe, it, expect } from 'vitest'
import {
  STATUS_ORDER, STATUS_CLASS, getStockStatusKey, sortByStatus, searchInventory, countLowStock, categoryPillStyle,
  inventoryValue, stockPercentage, unitsVsReorder, formatUnitsDelta, backlogShortage, totalUnitsShort,
  filterItemsByCategory, filterByField
} from '../../../client/src/pure/inventory'

const item = (sku, qty, reorder, extra = {}) => ({ sku, name: `Item ${sku}`, quantity_on_hand: qty, reorder_point: reorder, unit_cost: 2, ...extra })

describe('stock status', () => {
  it('maps thresholds', () => {
    expect(getStockStatusKey(item('a', 10, 10))).toBe('lowStock')
    expect(getStockStatusKey(item('a', 15, 10))).toBe('adequate')
    expect(getStockStatusKey(item('a', 16, 10))).toBe('inStock')
  })
  it('exposes order and class maps', () => {
    expect(STATUS_ORDER.lowStock).toBeLessThan(STATUS_ORDER.inStock)
    expect(STATUS_CLASS.adequate).toBe('warning')
  })
  it('sortByStatus is non-mutating', () => {
    const list = [item('hi', 100, 10), item('lo', 1, 10), item('mid', 12, 10)]
    expect(sortByStatus(list).map(i => i.sku)).toEqual(['lo', 'mid', 'hi'])
    expect(list[0].sku).toBe('hi')
  })
  it('countLowStock', () => {
    expect(countLowStock([item('a', 1, 10), item('b', 100, 10)])).toBe(1)
    expect(countLowStock([])).toBe(0)
  })
})

describe('searchInventory', () => {
  const items = [item('SKU-1', 100, 10, { name: 'Widget' }), item('ABC', 1, 10, { name: 'Gadget' })]
  const identity = (n) => n
  it('matches name, sku and translated name; sorts by status', () => {
    expect(searchInventory(items, ' widget ', identity).map(i => i.sku)).toEqual(['SKU-1'])
    expect(searchInventory(items, 'abc', identity).map(i => i.sku)).toEqual(['ABC'])
    expect(searchInventory(items, 'ガジェット', (n) => (n === 'Gadget' ? 'ガジェット' : n)).map(i => i.sku)).toEqual(['ABC'])
    expect(searchInventory(items, 'et', identity).map(i => i.sku)).toEqual(['ABC', 'SKU-1'])
  })
})

describe('categoryPillStyle', () => {
  it('is empty without color', () => {
    expect(categoryPillStyle(undefined)).toEqual({})
  })
  it('builds colored style', () => {
    expect(categoryPillStyle('#fff')).toEqual({
      color: '#fff',
      background: 'color-mix(in srgb, #fff 12%, transparent)',
      borderColor: 'color-mix(in srgb, #fff 35%, transparent)'
    })
  })
})

describe('detail math', () => {
  it('inventoryValue', () => {
    expect(inventoryValue(null)).toBe(0)
    expect(inventoryValue(item('a', 5, 1))).toBe(10)
  })
  it('stockPercentage', () => {
    expect(stockPercentage(null)).toBe(0)
    expect(stockPercentage(item('a', 5, 0))).toBe(0)
    expect(stockPercentage(item('a', 15, 10))).toBe(150)
  })
  it('unitsVsReorder and label', () => {
    expect(unitsVsReorder(null)).toBe(0)
    expect(unitsVsReorder(item('a', 3, 10))).toBe(-7)
    expect(formatUnitsDelta(5, 'units')).toBe('+5 units')
    expect(formatUnitsDelta(0, 'units')).toBe('0 units')
    expect(formatUnitsDelta(-2, 'units')).toBe('-2 units')
  })
})

describe('backlog', () => {
  it('backlogShortage', () => {
    expect(backlogShortage(null)).toBe(0)
    expect(backlogShortage({ quantity_needed: 10, quantity_available: 4 })).toBe(6)
  })
  it('totalUnitsShort uses absolute values', () => {
    expect(totalUnitsShort([{ quantity_needed: 10, quantity_available: 4 }, { quantity_needed: 1, quantity_available: 3 }])).toBe(8)
    expect(totalUnitsShort([])).toBe(0)
  })
})

describe('filters', () => {
  const rows = [{ category: 'Sensors', trend: 'up' }, { category: 'actuators', trend: 'down' }, { trend: 'up' }]
  it('filterItemsByCategory', () => {
    expect(filterItemsByCategory(rows, 'all')).toBe(rows)
    expect(filterItemsByCategory(rows, 'SENSORS')).toEqual([rows[0]])
    expect(filterItemsByCategory(rows, 'none')).toEqual([])
  })
  it('filterByField', () => {
    expect(filterByField(rows, 'trend', 'up')).toHaveLength(2)
  })
})
