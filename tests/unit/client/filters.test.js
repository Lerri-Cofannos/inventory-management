import { describe, it, expect } from 'vitest'
import { hasActiveFilters, buildCurrentFilters } from '../../../client/src/pure/filters'

const base = { period: 'all', location: 'all', category: 'all', status: 'all' }

describe('hasActiveFilters', () => {
  it('is false when everything is all', () => {
    expect(hasActiveFilters(base)).toBe(false)
  })
  it.each(['period', 'location', 'category', 'status'])('is true when %s is set', (key) => {
    expect(hasActiveFilters({ ...base, [key]: 'x' })).toBe(true)
  })
})

describe('buildCurrentFilters', () => {
  it('omits month when period is all', () => {
    expect(buildCurrentFilters(base)).toEqual({ warehouse: 'all', category: 'all', status: 'all' })
  })
  it('maps period to month', () => {
    expect(buildCurrentFilters({ period: '2025-03', location: 'Tokyo', category: 'Sensors', status: 'Shipped' }))
      .toEqual({ warehouse: 'Tokyo', category: 'Sensors', status: 'Shipped', month: '2025-03' })
  })
})
