export const hasActiveFilters = ({ period, location, category, status }) =>
  period !== 'all' || location !== 'all' || category !== 'all' || status !== 'all'

export const buildCurrentFilters = ({ period, location, category, status }) => {
  const filters = {
    warehouse: location,
    category,
    status
  }
  if (period !== 'all') {
    filters.month = period
  }
  return filters
}
