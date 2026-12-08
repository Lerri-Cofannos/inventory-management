import { describe, it, expect } from 'vitest'
import {
  niceCeil, getAxisTicks, scaleToPercent, scaleToPixels, donutSegment, roundUpAxisMax, clampPercent, healthColor,
  growthClass, moneyBarWidth, coverageGaugeWidth, coverageColor, buildCategoryChartRows, averageHealth
} from '../../../client/src/pure/charts'

describe('niceCeil', () => {
  it('returns 0 for non-positive or NaN', () => {
    expect(niceCeil(0)).toBe(0)
    expect(niceCeil(-5)).toBe(0)
    expect(niceCeil(NaN)).toBe(0)
  })
  it('rounds up to nice steps', () => {
    expect(niceCeil(1)).toBe(1)
    expect(niceCeil(1.2)).toBe(1.5)
    expect(niceCeil(7)).toBe(8)
    expect(niceCeil(9)).toBe(10)
    expect(niceCeil(123456)).toBe(150000)
  })
})

describe('axis and scale', () => {
  it('getAxisTicks', () => {
    expect(getAxisTicks(100)).toEqual([
      { key: 4, value: 100 }, { key: 3, value: 75 }, { key: 2, value: 50 }, { key: 1, value: 25 }, { key: 0, value: 0 }
    ])
  })
  it('scaleToPercent', () => {
    expect(scaleToPercent(5, 0)).toBe(0)
    expect(scaleToPercent(5, 10)).toBe(50)
  })
  it('scaleToPixels', () => {
    expect(scaleToPixels(5, 0, 200)).toBe(0)
    expect(scaleToPixels(5, -1, 200)).toBe(0)
    expect(scaleToPixels(5, 10, 200)).toBe(100)
  })
  it('donutSegment', () => {
    expect(donutSegment(1, 0, 100)).toBe(0)
    expect(donutSegment(1, 4, 100)).toBe(25)
  })
  it('roundUpAxisMax', () => {
    expect(roundUpAxisMax(0)).toBe(10)
    expect(roundUpAxisMax(11)).toBe(20)
  })
})

describe('category visuals', () => {
  it('clampPercent', () => {
    expect(clampPercent(150)).toBe(100)
    expect(clampPercent(-5)).toBe(0)
    expect(clampPercent('abc')).toBe(0)
    expect(clampPercent('42')).toBe(42)
  })
  it('healthColor', () => {
    expect(healthColor('healthy')).toBe('#16a34a')
    expect(healthColor('watch')).toBe('#ca8a04')
    expect(healthColor('critical')).toBe('#dc2626')
    expect(healthColor('x')).toBe('#64748b')
  })
  it('growthClass', () => {
    expect(growthClass(1)).toBe('up')
    expect(growthClass(-1)).toBe('down')
    expect(growthClass(0)).toBe('flat')
  })
  it('moneyBarWidth', () => {
    expect(moneyBarWidth({ stock_value: 100, revenue: 50 }, 50)).toBe(50)
    expect(moneyBarWidth({ stock_value: 0, revenue: 0 }, 0)).toBe(2)
  })
  it('coverageGaugeWidth', () => {
    expect(coverageGaugeWidth({ stock_coverage_ratio: 1.5 })).toBe(50)
    expect(coverageGaugeWidth({ stock_coverage_ratio: 9 })).toBe(100)
    expect(coverageGaugeWidth({ stock_coverage_ratio: -1 })).toBe(0)
  })
  it('coverageColor', () => {
    expect(coverageColor(0.5)).toBe('var(--danger)')
    expect(coverageColor(1.2)).toBe('var(--warning)')
    expect(coverageColor(2)).toBe('var(--success)')
  })
  it('buildCategoryChartRows', () => {
    const rows = buildCategoryChartRows([
      { category: { id: 1, name: 'A', color: '#1' }, stock_value: 50, revenue: 100 },
      { category: { id: 2, name: 'B', color: '#2' }, stock_value: 200, revenue: 0 }
    ], 100)
    expect(rows[0]).toEqual({ id: 1, name: 'A', color: '#1', stock: 50, revenue: 100, stockW: 25, revenueW: 50 })
    expect(rows[1].stockW).toBe(100)
  })
  it('buildCategoryChartRows on empty', () => {
    expect(buildCategoryChartRows([], 100)).toEqual([])
  })
  it('averageHealth', () => {
    expect(averageHealth([])).toBe(0)
    expect(averageHealth([{ health_score: 80 }, { health_score: 71 }])).toBe(76)
  })
})
