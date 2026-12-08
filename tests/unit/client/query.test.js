import { describe, it, expect } from 'vitest'
import { paginationParams, addPagination, buildQueryString } from '../../../client/src/pure/query'

describe('paginationParams', () => {
  it('returns empty for null / missing page', () => {
    expect(paginationParams(null)).toEqual({})
    expect(paginationParams(undefined)).toEqual({})
    expect(paginationParams({ pageSize: 10 })).toEqual({})
  })
  it('includes page only when no size', () => {
    expect(paginationParams({ page: 2 })).toEqual({ page: 2 })
  })
  it('includes page_size', () => {
    expect(paginationParams({ page: 2, pageSize: 25 })).toEqual({ page: 2, page_size: 25 })
  })
})

describe('addPagination', () => {
  it('leaves params untouched without page', () => {
    expect(addPagination(new URLSearchParams(), null).toString()).toBe('')
    expect(addPagination(new URLSearchParams(), {}).toString()).toBe('')
  })
  it('appends page and page_size', () => {
    expect(addPagination(new URLSearchParams(), { page: 1, pageSize: 10 }).toString()).toBe('page=1&page_size=10')
  })
  it('appends page only', () => {
    expect(addPagination(new URLSearchParams(), { page: 3 }).toString()).toBe('page=3')
  })
})

describe('buildQueryString', () => {
  it('skips all, empty and missing values', () => {
    const q = buildQueryString({ warehouse: 'all', category: '', status: undefined }, ['warehouse', 'category', 'status'])
    expect(q).toBe('')
  })
  it('includes active filters in key order and pagination', () => {
    const q = buildQueryString({ warehouse: 'Tokyo', month: '2025-01' }, ['warehouse', 'category', 'month'], { page: 2, pageSize: 10 })
    expect(q).toBe('warehouse=Tokyo&month=2025-01&page=2&page_size=10')
  })
  it('tolerates null filters', () => {
    expect(buildQueryString(null, ['warehouse'])).toBe('')
  })
})
