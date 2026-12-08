import { describe, it, expect } from 'vitest'
import {
  monthNameFromPeriod, filterMonthlyByPeriod, matchesPeriod, filterByPeriod, getStackedTotal, summarizeSpending,
  computeRevenueMetrics, totalCostsOf, computeProfitMargin, buildMonthlyRevenue, maxRevenueValue, maxStackedTotal,
  findPeakMonth, findTopCategory, percentOfTotal, costTotal, formatCompactAmount, currencySymbol
} from '../../../client/src/pure/spending'

const month = (m, p = 1, o = 2, l = 3, h = 4) => ({ month: m, procurement: p, operational: o, labor: l, overhead: h })

describe('period helpers', () => {
  it('monthNameFromPeriod', () => {
    expect(monthNameFromPeriod('2025-03')).toBe('Mar')
    expect(monthNameFromPeriod('2025-13')).toBeUndefined()
  })
  it('filterMonthlyByPeriod', () => {
    const list = [month('Jan'), month('Feb')]
    expect(filterMonthlyByPeriod(list, 'all')).toBe(list)
    expect(filterMonthlyByPeriod(list, '2025-02')).toEqual([list[1]])
  })
  it('matchesPeriod', () => {
    expect(matchesPeriod(undefined, 'all')).toBe(true)
    expect(matchesPeriod('2025-02-03', '2025-02')).toBe(true)
    expect(matchesPeriod('2025-03-03', '2025-02')).toBe(false)
    expect(matchesPeriod(20250203, '2025-02')).toBe(false)
  })
  it('filterByPeriod', () => {
    const rows = [{ d: '2025-02-01' }, { d: '2025-03-01' }, {}]
    expect(filterByPeriod(rows, 'd', 'all')).toBe(rows)
    expect(filterByPeriod(rows, 'd', '2025-02')).toEqual([rows[0]])
  })
})

describe('summaries', () => {
  it('getStackedTotal', () => {
    expect(getStackedTotal(month('Jan'))).toBe(10)
  })
  it('summarizeSpending returns base when empty', () => {
    const base = { x: 1 }
    expect(summarizeSpending([], base)).toBe(base)
  })
  it('summarizeSpending totals and carries changes', () => {
    expect(summarizeSpending([month('Jan'), month('Feb')], { procurement_change: 5, labor_change: -1 })).toEqual({
      total_procurement_cost: 2, total_operational_cost: 4, total_labor_cost: 6, total_overhead: 8,
      procurement_change: 5, operational_change: 0, labor_change: -1, overhead_change: 0
    })
  })
  it('summarizeSpending uses all provided changes', () => {
    const base = { procurement_change: 1, operational_change: 2, labor_change: 3, overhead_change: 4 }
    expect(summarizeSpending([month('Jan')], base)).toMatchObject({ procurement_change: 1, operational_change: 2, labor_change: 3, overhead_change: 4 })
  })
  it('summarizeSpending defaults missing changes to zero', () => {
    expect(summarizeSpending([month('Jan')], {})).toMatchObject({ procurement_change: 0, operational_change: 0, labor_change: 0, overhead_change: 0 })
  })
  it('computeRevenueMetrics', () => {
    expect(computeRevenueMetrics([])).toEqual({ totalRevenue: 0, orderCount: 0, avgOrderValue: 0 })
    expect(computeRevenueMetrics([{ total_value: 10 }, { total_value: 20 }, {}])).toEqual({ totalRevenue: 30, orderCount: 3, avgOrderValue: 10 })
  })
  it('totalCostsOf', () => {
    expect(totalCostsOf({ total_procurement_cost: 1, total_operational_cost: 2, total_labor_cost: 3, total_overhead: 4 })).toBe(10)
  })
  it('computeProfitMargin', () => {
    expect(computeProfitMargin(0, 5)).toBe(0)
    expect(computeProfitMargin(200, 50)).toBe('25.0')
  })
  it('costTotal and percentOfTotal', () => {
    expect(costTotal(null)).toBe(0)
    expect(costTotal(month('Jan'))).toBe(10)
    expect(percentOfTotal(5, 0)).toBe('0.0')
    expect(percentOfTotal(1, 3)).toBe('33.3')
  })
})

describe('monthly revenue', () => {
  it('combines orders and costs', () => {
    const rows = buildMonthlyRevenue(
      [{ order_date: '2025-01-10', total_value: 100 }, { order_date: '2025-01-11' }, { order_date: 'bad', total_value: 9 }, { order_date: null, total_value: 9 }],
      [month('Jan'), month('Zzz')]
    )
    expect(rows).toHaveLength(12)
    expect(rows[0]).toEqual({ month: 'Jan', revenue: 100, costs: 10 })
    expect(rows[1]).toEqual({ month: 'Feb', revenue: 0, costs: 0 })
  })
  it('maxRevenueValue and maxStackedTotal', () => {
    expect(maxRevenueValue([])).toBe(0)
    expect(maxRevenueValue([{ revenue: 5, costs: 9 }, { revenue: 7, costs: 1 }])).toBe(9)
    expect(maxStackedTotal([])).toBe(0)
    expect(maxStackedTotal([month('A'), month('B', 10)])).toBe(19)
  })
  it('findPeakMonth', () => {
    expect(findPeakMonth([])).toBeNull()
    const list = [month('A'), month('B', 10), month('C')]
    expect(findPeakMonth(list)).toBe(list[1])
  })
  it('findTopCategory', () => {
    expect(findTopCategory([])).toBeNull()
    const list = [{ amount: 1 }, { amount: 5 }, { amount: 2 }]
    expect(findTopCategory(list)).toBe(list[1])
  })
})

describe('formatting', () => {
  it('formatCompactAmount', () => {
    expect(formatCompactAmount(2500000, '$')).toBe('$2.5M')
    expect(formatCompactAmount(-2500000, '$')).toBe('$-2.5M')
    expect(formatCompactAmount(12500, '$')).toBe('$13K')
    expect(formatCompactAmount(999.6, '¥')).toBe('¥1000')
  })
  it('currencySymbol', () => {
    expect(currencySymbol('JPY')).toBe('¥')
    expect(currencySymbol('USD')).toBe('$')
  })
})
