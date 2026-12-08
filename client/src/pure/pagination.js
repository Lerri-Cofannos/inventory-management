export const PAGE_SIZE_OPTIONS = [10, 25, 50]

export const clampPage = (page, totalPages) => Math.min(Math.max(1, page), Math.max(1, totalPages))

export const countPages = (count, pageSize) => Math.max(1, Math.ceil(count / pageSize))

export const paginateList = (list, page, pageSize) => {
  const source = list || []
  const totalPages = countPages(source.length, pageSize)
  const current = clampPage(page, totalPages)
  const start = (current - 1) * pageSize
  return {
    page: current,
    total: source.length,
    totalPages,
    items: source.slice(start, start + pageSize)
  }
}

export const normalizeServerPage = (res) => ({
  totalPages: Math.max(1, res.total_pages || 1),
  items: res.items || [],
  total: res.total || 0
})
