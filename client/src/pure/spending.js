import { MONTH_NAMES } from './labels'
import { parseLocalDate } from './dates'
import { sumOrderValue } from './orders'

export const monthNameFromPeriod = (period) => {
  const monthMap = {
    '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
    '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug',
    '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec'
  }
  return monthMap[period.split('-')[1]]
}

export const filterMonthlyByPeriod = (monthly, period) => {
  if (period === 'all') {return monthly}
  const selected = monthNameFromPeriod(period)
  return monthly.filter(m => m.month === selected)
}

export const matchesPeriod = (dateString, period) => {
  if (period === 'all') {return true}
  return typeof dateString === 'string' && dateString.slice(0, 7) === period
}

export const filterByPeriod = (list, dateField, period) => {
  if (period === 'all') {return list}
  return list.filter(row => matchesPeriod(row[dateField], period))
}

export const getStackedTotal = (month) =>
  month.procurement + month.operational + month.labor + month.overhead

export const summarizeSpending = (filteredMonthly, baseSummary) => {
  if (filteredMonthly.length === 0) {return baseSummary}

  const totals = filteredMonthly.reduce((acc, month) => ({
    procurement: acc.procurement + month.procurement,
    operational: acc.operational + month.operational,
    labor: acc.labor + month.labor,
    overhead: acc.overhead + month.overhead
  }), { procurement: 0, operational: 0, labor: 0, overhead: 0 })

  return {
    total_procurement_cost: totals.procurement,
    total_operational_cost: totals.operational,
    total_labor_cost: totals.labor,
    total_overhead: totals.overhead,
    procurement_change: baseSummary.procurement_change || 0,
    operational_change: baseSummary.operational_change || 0,
    labor_change: baseSummary.labor_change || 0,
    overhead_change: baseSummary.overhead_change || 0
  }
}

export const computeRevenueMetrics = (orders) => {
  const totalRevenue = sumOrderValue(orders)
  const orderCount = orders.length
  return {
    totalRevenue,
    orderCount,
    avgOrderValue: orderCount > 0 ? totalRevenue / orderCount : 0
  }
}

export const totalCostsOf = (summary) =>
  summary.total_procurement_cost + summary.total_operational_cost +
  summary.total_labor_cost + summary.total_overhead

export const computeProfitMargin = (totalRevenue, netProfit) => {
  if (totalRevenue === 0) {return 0}
  return ((netProfit / totalRevenue) * 100).toFixed(1)
}

export const buildMonthlyRevenue = (orders, monthlySpending) => {
  const byMonth = MONTH_NAMES.map(month => ({ month, revenue: 0, costs: 0 }))

  orders.forEach(order => {
    const orderDate = parseLocalDate(order.order_date)
    if (!orderDate) {return}
    byMonth[orderDate.getMonth()].revenue += order.total_value || 0
  })

  monthlySpending.forEach(spending => {
    const monthIndex = MONTH_NAMES.indexOf(spending.month)
    if (monthIndex >= 0) {
      byMonth[monthIndex].costs = getStackedTotal(spending)
    }
  })

  return byMonth
}

export const maxRevenueValue = (monthlyRevenue) =>
  Math.max(0, ...monthlyRevenue.flatMap(m => [m.revenue, m.costs]))

export const maxStackedTotal = (monthly) => Math.max(0, ...monthly.map(month => getStackedTotal(month)))

export const findPeakMonth = (monthly) => {
  if (monthly.length === 0) {return null}
  return monthly.reduce((best, m) => getStackedTotal(m) > getStackedTotal(best) ? m : best)
}

export const findTopCategory = (categories) => {
  if (categories.length === 0) {return null}
  return categories.reduce((best, c) => c.amount > best.amount ? c : best)
}

export const percentOfTotal = (value, total) => {
  if (total === 0) {return '0.0'}
  return ((value / total) * 100).toFixed(1)
}

export const costTotal = (costData) => {
  if (!costData) {return 0}
  return costData.procurement + costData.operational + costData.labor + costData.overhead
}

export const formatCompactAmount = (amount, symbol) => {
  if (Math.abs(amount) >= 1000000) {return `${symbol}${(amount / 1000000).toFixed(1)}M`}
  if (Math.abs(amount) >= 1000) {return `${symbol}${Math.round(amount / 1000)}K`}
  return `${symbol}${Math.round(amount)}`
}

export const currencySymbol = (currency) => (currency === 'JPY' ? '¥' : '$')
