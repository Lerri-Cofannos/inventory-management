import { ref, computed, watch } from 'vue'
import {
  hasActiveFilters as checkActiveFilters,
  buildCurrentFilters,
  parseFilters,
  mergeFilterQuery,
  filtersQueryMatches,
  DEFAULT_FILTERS
} from '../pure/filters'

// Shared filter state (singleton pattern)
const initial = parseFilters(Object.fromEntries(new URLSearchParams(window.location.search)))
const selectedPeriod = ref(initial.period)
const selectedLocation = ref(initial.location)
const selectedCategory = ref(initial.category)
const selectedStatus = ref(initial.status)

const currentState = () => ({
  period: selectedPeriod.value,
  location: selectedLocation.value,
  category: selectedCategory.value,
  status: selectedStatus.value
})

// Get current filters as an object for API calls
const getCurrentFilters = () => {
  return buildCurrentFilters(currentState())
}

// Keeps the filter query params on every route so reloads and shared links preserve them
export function syncFiltersWithUrl(router) {
  router.beforeEach((to) => {
    if (filtersQueryMatches(to.query, currentState())) {return true}
    return { path: to.path, query: mergeFilterQuery(to.query, currentState()), hash: to.hash, replace: true }
  })
  watch(currentState, () => {
    const route = router.currentRoute.value
    if (filtersQueryMatches(route.query, currentState())) {return}
    router.replace({ path: route.path, query: mergeFilterQuery(route.query, currentState()), hash: route.hash })
  })
}

export function useFilters() {
  // Check if any filters are active
  const hasActiveFilters = computed(() => {
    return checkActiveFilters(currentState())
  })

  // Reset all filters to default
  const resetFilters = () => {
    selectedPeriod.value = DEFAULT_FILTERS.period
    selectedLocation.value = DEFAULT_FILTERS.location
    selectedCategory.value = DEFAULT_FILTERS.category
    selectedStatus.value = DEFAULT_FILTERS.status
  }

  return {
    // State
    selectedPeriod,
    selectedLocation,
    selectedCategory,
    selectedStatus,

    // Computed
    hasActiveFilters,

    // Methods
    resetFilters,
    getCurrentFilters
  }
}
