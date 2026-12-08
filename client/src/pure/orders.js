import { MONTH_NAMES } from './labels'

const MS_PER_DAY = 1000 * 60 * 60 * 24
const MONTHLY_GOAL = 800000

export const sortByOrderDate = (list) =>
  list.toSorted((a, b) => new Date(a.order_date) - new Date(b.order_date))

export const sumTotalCost = (list) => list.reduce((sum, o) => sum + (o.total_cost || 0), 0)

export const sumOrderValue = (orders) => orders.reduce((sum, o) => sum + (o.total_value || 0), 0)

export const countByStatus = (orders) => {
  const counts = { delivered: 0, shipped: 0, processing: 0, backordered: 0 }
  orders.forEach(order => {
    const status = order.status.toLowerCase()
    if (counts[status] !== undefined) {counts[status]++}
  })
  return counts
}

export const sumStatusCounts = (counts) =>
  counts.delivered + counts.shipped + counts.processing + counts.backordered

export const computeOrderHealth = (orders) => {
  const totalOrders = orders.length
  const totalValue = sumOrderValue(orders)
  const avgOrderValue = totalOrders > 0 ? totalValue / totalOrders : 0

  const delivered = orders.filter(o => o.status.toLowerCase() === 'delivered')
  const onTime = delivered.filter(o => {
    if (o.actual_delivery && o.expected_delivery) {
      return new Date(o.actual_delivery) <= new Date(o.expected_delivery)
    }
    return false
  }).length
  const onTimeRate = delivered.length > 0 ? (onTime / delivered.length) * 100 : 0

  let totalDays = 0
  let countWithDates = 0
  delivered.forEach(o => {
    if (o.order_date && o.actual_delivery) {
      const days = Math.round((new Date(o.actual_delivery) - new Date(o.order_date)) / MS_PER_DAY)
      totalDays += days
      countWithDates++
    }
  })
  const avgFulfillmentDays = countWithDates > 0 ? totalDays / countWithDates : 0

  return { totalOrders, totalValue, avgOrderValue, onTimeRate, avgFulfillmentDays }
}

export const buildCategoryData = (orders, inventory, period, color = '#64748b') => {
  const orderedSkus = new Set()
  orders.forEach(order => {
    if (order.items) {
      order.items.forEach(item => orderedSkus.add(item.sku))
    }
  })

  const included = period === 'all'
    ? inventory
    : inventory.filter(item => orderedSkus.has(item.sku))

  const categoryMap = {}
  included.forEach(item => {
    const cat = item.category.toLowerCase()
    if (!categoryMap[cat]) {
      categoryMap[cat] = { name: item.category, value: 0, color, category: cat, count: 0 }
    }
    categoryMap[cat].value += item.quantity_on_hand * item.unit_cost
    categoryMap[cat].count += 1
  })
  return Object.values(categoryMap)
}

export const pickTopCategory = (categories) => {
  if (categories.length === 0) {return null}
  return categories.reduce((best, c) => (c.value > best.value ? c : best))
}

export const maxCategoryValue = (categories) => {
  if (categories.length === 0) {return 1}
  return Math.max(...categories.map(c => c.value))
}

export const buildOrderTrend = (orders) => {
  const monthMap = {}
  MONTH_NAMES.forEach(month => {
    monthMap[month] = { month, orders: 0 }
  })

  if (Array.isArray(orders)) {
    orders.forEach(order => {
      if (order && order.order_date) {
        const monthIndex = new Date(order.order_date).getMonth()
        if (!isNaN(monthIndex) && monthIndex >= 0 && monthIndex <= 11) {
          monthMap[MONTH_NAMES[monthIndex]].orders++
        }
      }
    })
  }

  return MONTH_NAMES.map(month => monthMap[month])
}

export const maxOrderCount = (trend) => {
  if (trend.length === 0) {return 10}
  const max = Math.max(...trend.map(d => d.orders))
  return Math.max(10, Math.ceil(max / 10) * 10)
}

export const buildTopProducts = (orders, inventory, { location = 'all', category = 'all' } = {}, limit = 12) => {
  const productMap = {}

  orders.forEach(order => {
    if (!order.items) {return}
    order.items.forEach(item => {
      const sku = item.sku
      const invItem = inventory.find(i => i.sku === sku)

      if (!invItem && (location !== 'all' || category !== 'all')) {return}

      if (!productMap[sku]) {
        productMap[sku] = {
          name: item.name,
          sku,
          category: invItem?.category || 'Unknown',
          warehouse: invItem?.warehouse || 'Unknown',
          unitsOrdered: 0,
          revenue: 0,
          quantityOnHand: invItem ? invItem.quantity_on_hand : null,
          reorderPoint: invItem ? invItem.reorder_point : null,
          stockLevel: invItem ? (invItem.quantity_on_hand > invItem.reorder_point ? 'In Stock' : 'Low Stock') : 'Unknown',
          firstOrderDate: order.order_date
        }
      } else if (order.order_date && (!productMap[sku].firstOrderDate || order.order_date < productMap[sku].firstOrderDate)) {
        productMap[sku].firstOrderDate = order.order_date
      }
      productMap[sku].unitsOrdered += item.quantity
      productMap[sku].revenue += item.quantity * item.unit_price
    })
  })

  return Object.values(productMap)
    .toSorted((a, b) => {
      const dateA = new Date(a.firstOrderDate || '9999-12-31')
      const dateB = new Date(b.firstOrderDate || '9999-12-31')
      if (dateA.getTime() !== dateB.getTime()) {
        return dateA.getTime() - dateB.getTime()
      }
      return b.revenue - a.revenue
    })
    .slice(0, limit)
}

export const computeRevenueGoal = (period) => (period === 'all' ? MONTHLY_GOAL * 12 : MONTHLY_GOAL)

export const formatRevenueGoal = (goal) => {
  if (goal >= 1000000) {return `$${(goal / 1000000).toFixed(1)}M`}
  return `$${(goal / 1000).toFixed(0)}K`
}

export const calculatePercentage = (value, goal) => ((value / goal) * 100).toFixed(2)
