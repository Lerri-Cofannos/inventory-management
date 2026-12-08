import { describe, it, expect } from 'vitest'
import { getChangePercent, getChangeColor } from '../../../client/src/pure/demand'

describe('getChangePercent', () => {
  it('returns 0.0 for missing or zero current demand', () => {
    expect(getChangePercent({ current_demand: 0, forecasted_demand: 5 })).toBe('0.0')
    expect(getChangePercent({ forecasted_demand: 5 })).toBe('0.0')
  })
  it('prefixes plus for positive', () => {
    expect(getChangePercent({ current_demand: 100, forecasted_demand: 110 })).toBe('+10.0')
  })
  it('keeps minus and zero', () => {
    expect(getChangePercent({ current_demand: 100, forecasted_demand: 90 })).toBe('-10.0')
    expect(getChangePercent({ current_demand: 100, forecasted_demand: 100 })).toBe('0.0')
  })
})

describe('getChangeColor', () => {
  it('blue without current demand', () => {
    expect(getChangeColor({ current_demand: 0, forecasted_demand: 5 })).toBe('#3b82f6')
  })
  it('blue within 2 percent', () => {
    expect(getChangeColor({ current_demand: 100, forecasted_demand: 102 })).toBe('#3b82f6')
    expect(getChangeColor({ current_demand: 100, forecasted_demand: 100 })).toBe('#3b82f6')
  })
  it('green for increase, red for decrease', () => {
    expect(getChangeColor({ current_demand: 100, forecasted_demand: 120 })).toBe('#10b981')
    expect(getChangeColor({ current_demand: 100, forecasted_demand: 80 })).toBe('#ef4444')
  })
  it('blue for NaN change', () => {
    expect(getChangeColor({ current_demand: 100, forecasted_demand: undefined })).toBe('#3b82f6')
  })
})
