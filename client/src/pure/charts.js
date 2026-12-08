export const niceCeil = (value) => {
  if (!(value > 0)) {return 0}
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
  const step = steps.find(s => s * magnitude >= value)
  return step * magnitude
}

export const getAxisTicks = (scale) =>
  [4, 3, 2, 1, 0].map(step => ({ key: step, value: (scale * step) / 4 }))

export const scaleToPercent = (value, scale) => {
  if (scale === 0) {return 0}
  return (value / scale) * 100
}

export const scaleToPixels = (value, max, size) => {
  if (max <= 0) {return 0}
  return (value / max) * size
}

export const donutSegment = (value, total, circumference) =>
  total > 0 ? (value / total) * circumference : 0

export const roundUpAxisMax = (max) => Math.max(10, Math.ceil(max / 10) * 10)

export const clampPercent = (n) => Math.max(0, Math.min(100, Number(n) || 0))

export const healthColor = (status) =>
  ({ healthy: '#16a34a', watch: '#ca8a04', critical: '#dc2626' }[status] || '#64748b')

export const growthClass = (pct) => (pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat')

export const moneyBarWidth = (ins, value) =>
  Math.max(2, (value / Math.max(1, ins.stock_value, ins.revenue)) * 100)

export const coverageGaugeWidth = (ins) =>
  Math.min(100, (Math.max(0, ins.stock_coverage_ratio) / 3) * 100)

export const coverageColor = (ratio) =>
  (ratio < 1 ? 'var(--danger)' : ratio < 1.5 ? 'var(--warning)' : 'var(--success)')

export const buildCategoryChartRows = (insights, barMax) => {
  const max = Math.max(1, ...insights.map(i => Math.max(i.stock_value, i.revenue)))
  return insights.map(i => ({
    id: i.category.id,
    name: i.category.name,
    color: i.category.color,
    stock: i.stock_value,
    revenue: i.revenue,
    stockW: (i.stock_value / max) * barMax,
    revenueW: (i.revenue / max) * barMax
  }))
}

export const averageHealth = (insights) => {
  if (insights.length === 0) {return 0}
  return Math.round(insights.reduce((s, i) => s + i.health_score, 0) / insights.length)
}
