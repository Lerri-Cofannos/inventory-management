const isActive = (value) => value && value !== 'all'

export const paginationParams = (pagination) => {
  if (!pagination || !pagination.page) {return {}}
  const params = { page: pagination.page }
  if (pagination.pageSize) {params.page_size = pagination.pageSize}
  return params
}

export const addPagination = (params, pagination) => {
  if (pagination && pagination.page) {
    params.append('page', pagination.page)
    if (pagination.pageSize) {params.append('page_size', pagination.pageSize)}
  }
  return params
}

export const buildQueryString = (filters, keys, pagination = null) => {
  const params = new URLSearchParams()
  const source = filters || {}
  for (const key of keys) {
    if (isActive(source[key])) {params.append(key, source[key])}
  }
  addPagination(params, pagination)
  return params.toString()
}
