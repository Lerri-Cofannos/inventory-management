import { describe, it, expect } from 'vitest'
import {
  hasActiveFilters, buildCurrentFilters, parseFilters, serializeFilters, mergeFilterQuery, filtersQueryMatches,
  applicableFilters, DEFAULT_FILTERS
} from '../../../client/src/pure/filters'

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

describe('parseFilters', () => {
  it('falls back to defaults for missing query', () => {
    expect(parseFilters(undefined)).toEqual(DEFAULT_FILTERS)
    expect(parseFilters({})).toEqual(DEFAULT_FILTERS)
  })
  it('reads valid values', () => {
    expect(parseFilters({ period: '2025-03', warehouse: 'Tokyo', category: 'Sensors', status: 'shipped' }))
      .toEqual({ period: '2025-03', location: 'Tokyo', category: 'Sensors', status: 'shipped' })
  })
  it('falls back for invalid values', () => {
    expect(parseFilters({ period: '2024-01', warehouse: 'Paris', category: 'x', status: 'lost' })).toEqual(DEFAULT_FILTERS)
  })
  it('takes the first value of repeated params', () => {
    expect(parseFilters({ warehouse: ['London', 'Tokyo'] }).location).toBe('London')
  })
})

describe('serializeFilters', () => {
  it('omits defaults', () => {
    expect(serializeFilters(DEFAULT_FILTERS)).toEqual({})
  })
  it('round-trips through parseFilters', () => {
    const state = { period: '2025-12', location: 'London', category: 'Power Supplies', status: 'backordered' }
    expect(serializeFilters(state)).toEqual({ period: '2025-12', warehouse: 'London', category: 'Power Supplies', status: 'backordered' })
    expect(parseFilters(serializeFilters(state))).toEqual(state)
  })
})

describe('mergeFilterQuery / filtersQueryMatches', () => {
  const state = { ...DEFAULT_FILTERS, location: 'Tokyo' }
  it('replaces filter params and keeps others', () => {
    expect(mergeFilterQuery({ period: '2025-01', foo: 'bar' }, state)).toEqual({ foo: 'bar', warehouse: 'Tokyo' })
  })
  it('detects whether the query reflects the state', () => {
    expect(filtersQueryMatches({ warehouse: 'Tokyo' }, state)).toBe(true)
    expect(filtersQueryMatches({}, state)).toBe(false)
    expect(filtersQueryMatches({ warehouse: 'Tokyo', period: '2025-01' }, state)).toBe(false)
    expect(filtersQueryMatches({}, DEFAULT_FILTERS)).toBe(true)
  })
})

describe('applicableFilters', () => {
  it.each([['/'], ['/orders'], ['/reports'], ['/unknown']])('%s uses all filters', (path) => {
    expect(applicableFilters(path)).toEqual({ period: true, location: true, category: true, status: true })
  })
  it.each([
    ['/inventory', { period: false, location: true, category: true, status: false }],
    ['/categories', { period: false, location: true, category: false, status: false }],
    ['/demand', { period: false, location: false, category: true, status: false }],
    ['/spending', { period: true, location: false, category: false, status: false }],
    ['/restocking', { period: false, location: false, category: false, status: false }],
    ['/backlog', { period: false, location: false, category: false, status: false }]
  ])('%s', (path, expected) => {
    expect(applicableFilters(path)).toEqual(expected)
  })
})
