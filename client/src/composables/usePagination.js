import { ref, reactive, watch } from 'vue'
import { PAGE_SIZE_OPTIONS, clampPage, paginateList, normalizeServerPage } from '../pure/pagination'

export { PAGE_SIZE_OPTIONS }

export function usePagination(fetcher, options = {}) {
  const { initialPageSize = 10, sources = [], pageSizeOptions = PAGE_SIZE_OPTIONS } = options

  const page = ref(1)
  const pageSize = ref(initialPageSize)
  const items = ref([])
  const total = ref(0)
  const totalPages = ref(1)
  const loading = ref(false)
  const error = ref(null)
  const response = ref(null)
  let requestId = 0

  const load = async () => {
    const id = ++requestId
    loading.value = true
    error.value = null
    try {
      const res = await fetcher({ page: page.value, pageSize: pageSize.value })
      if (id !== requestId) {return}
      if (Array.isArray(res)) {
        const result = paginateList(res, page.value, pageSize.value)
        page.value = result.page
        items.value = result.items
        total.value = result.total
        totalPages.value = result.totalPages
      } else {
        const normalized = normalizeServerPage(res)
        if (page.value > normalized.totalPages) {
          page.value = normalized.totalPages
          await load()
          return
        }
        items.value = normalized.items
        total.value = normalized.total
        totalPages.value = normalized.totalPages
      }
      response.value = res
    } catch (err) {
      if (id !== requestId) {return}
      error.value = err
      items.value = []
      total.value = 0
      totalPages.value = 1
      throw err
    } finally {
      if (id === requestId) {loading.value = false}
    }
  }

  const safeLoad = () => load().catch(() => {})

  const reset = () => {
    page.value = 1
    return safeLoad()
  }

  const setPage = (next) => {
    const target = clampPage(next, totalPages.value)
    if (target === page.value) {return}
    page.value = target
    return safeLoad()
  }

  const setPageSize = (size) => {
    pageSize.value = Number(size)
    return reset()
  }

  if (sources.length > 0) {watch(sources, reset)}

  const pager = reactive({
    page,
    pageSize,
    total,
    totalPages,
    loading,
    pageSizeOptions,
    setPage,
    setPageSize
  })

  return { page, pageSize, items, total, totalPages, loading, error, response, pager, load, reset, setPage, setPageSize }
}

export function useLocalPagination(source, options = {}) {
  const { initialPageSize = 10, pageSizeOptions = PAGE_SIZE_OPTIONS } = options
  const page = ref(1)
  const pageSize = ref(initialPageSize)
  const total = ref(0)
  const totalPages = ref(1)
  const pagedItems = ref([])

  const recompute = () => {
    const result = paginateList(source.value, page.value, pageSize.value)
    total.value = result.total
    totalPages.value = result.totalPages
    page.value = result.page
    pagedItems.value = result.items
  }

  watch([source, page, pageSize], recompute, { immediate: true })

  const setPage = (next) => {
    page.value = clampPage(next, totalPages.value)
  }

  const setPageSize = (size) => {
    pageSize.value = Number(size)
    page.value = 1
  }

  const reset = () => {
    page.value = 1
  }

  const pager = reactive({
    page,
    pageSize,
    total,
    totalPages,
    loading: false,
    pageSizeOptions,
    setPage,
    setPageSize
  })

  return { page, pageSize, total, totalPages, pagedItems, pager, setPage, setPageSize, reset }
}
