import { ref, computed } from 'vue'
import { hasActiveFilters as checkActiveFilters, buildCurrentFilters } from '../pure/filters'

// Shared filter state (singleton pattern)
const selectedPeriod = ref('all')
const selectedLocation = ref('all')
const selectedCategory = ref('all')
const selectedStatus = ref('all')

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

export function useFilters() {
  // Check if any filters are active
  const hasActiveFilters = computed(() => {
    return checkActiveFilters(currentState())
  })

  // Reset all filters to default
  const resetFilters = () => {
    selectedPeriod.value = 'all'
    selectedLocation.value = 'all'
    selectedCategory.value = 'all'
    selectedStatus.value = 'all'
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
