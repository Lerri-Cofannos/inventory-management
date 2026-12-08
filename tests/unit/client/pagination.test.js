import { describe, it, expect } from 'vitest'
import { PAGE_SIZE_OPTIONS, clampPage, countPages, paginateList, normalizeServerPage } from '../../../client/src/pure/pagination'

describe('pagination', () => {
  it('exposes page size options', () => {
    expect(PAGE_SIZE_OPTIONS).toEqual([10, 25, 50])
  })
  it('clampPage bounds the page', () => {
    expect(clampPage(0, 5)).toBe(1)
    expect(clampPage(9, 5)).toBe(5)
    expect(clampPage(3, 5)).toBe(3)
    expect(clampPage(3, 0)).toBe(1)
  })
  it('countPages is at least 1', () => {
    expect(countPages(0, 10)).toBe(1)
    expect(countPages(25, 10)).toBe(3)
  })
  it('paginateList slices and clamps', () => {
    const list = Array.from({ length: 25 }, (_, i) => i)
    expect(paginateList(list, 3, 10)).toEqual({ page: 3, total: 25, totalPages: 3, items: [20, 21, 22, 23, 24] })
    expect(paginateList(list, 99, 10).page).toBe(3)
  })
  it('paginateList handles null/empty', () => {
    expect(paginateList(null, 1, 10)).toEqual({ page: 1, total: 0, totalPages: 1, items: [] })
    expect(paginateList([], 5, 10).page).toBe(1)
  })
  it('normalizeServerPage fills defaults', () => {
    expect(normalizeServerPage({})).toEqual({ totalPages: 1, items: [], total: 0 })
    expect(normalizeServerPage({ total_pages: 4, items: [1], total: 31 })).toEqual({ totalPages: 4, items: [1], total: 31 })
  })
})
