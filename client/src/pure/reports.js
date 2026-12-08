import { MONTH_KEYS } from './labels'

export const toNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

export const toRate = (value) => {
  if (value === null || value === undefined || value === '') {return null}
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

export const sumField = (list, field) => list.reduce((sum, row) => sum + toNumber(row[field]), 0)

export const maxField = (list, field) => list.reduce((max, row) => Math.max(max, toNumber(row[field])), 0)

export const findMaxBy = (list, field) => {
  let best = null
  for (const row of list) {
    if (best === null || toNumber(row[field]) > toNumber(best[field])) {best = row}
  }
  return best
}

export const parseQuarter = (quarter) => {
  const match = /^Q([1-4])-(\d{4})$/u.exec(String(quarter ?? ''))
  return match ? { quarter: match[1], year: match[2] } : null
}

export const parseMonthString = (monthStr) => {
  const match = /^(\d{4})-(\d{2})$/u.exec(String(monthStr ?? ''))
  const monthIndex = match ? Number(match[2]) - 1 : -1
  if (!match || monthIndex < 0 || monthIndex > 11) {return null}
  return { monthKey: MONTH_KEYS[monthIndex], year: match[1] }
}

export const formatQuarterLabel = (quarter, t) => {
  const parsed = parseQuarter(quarter)
  if (!parsed) {return '-'}
  return t('reports.quarterLabel', parsed)
}

export const formatMonthLabel = (monthStr, t) => {
  const parsed = parseMonthString(monthStr)
  if (!parsed) {return '-'}
  return t('reports.monthLabel', { month: t(`months.${parsed.monthKey}`), year: parsed.year })
}

export const formatFulfillment = (rate) => {
  const value = toRate(rate)
  return value === null ? '-' : `${value.toFixed(1)}%`
}

export const fulfillmentClass = (rate) => {
  const value = toRate(rate)
  if (value === null) {return 'badge'}
  if (value >= 90) {return 'badge success'}
  if (value >= 75) {return 'badge warning'}
  return 'badge danger'
}

export const changeDelta = (current, previous) => toNumber(current) - toNumber(previous)

export const formatChange = (current, previous, formatAmount) => {
  const change = changeDelta(current, previous)
  if (change === 0) {return formatAmount(0)}
  return (change > 0 ? '+' : '-') + formatAmount(Math.abs(change))
}

export const changeClass = (current, previous) => {
  const change = changeDelta(current, previous)
  if (change > 0) {return 'positive-change'}
  if (change < 0) {return 'negative-change'}
  return ''
}

export const formatGrowthRate = (current, previous, notApplicable) => {
  const base = toNumber(previous)
  if (base === 0) {return notApplicable}
  const rate = ((toNumber(current) - base) / base) * 100
  return (rate > 0 ? '+' : '') + rate.toFixed(1) + '%'
}

export const previousItem = (list, item, key) => {
  const index = list.findIndex(m => m[key] === item[key])
  return index > 0 ? list[index - 1] : null
}
