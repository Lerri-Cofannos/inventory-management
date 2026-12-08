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

export const DEFAULT_FILTERS = { period: 'all', location: 'all', category: 'all', status: 'all' }

export const PERIOD_VALUES = [
  '2025-01', '2025-02', '2025-03', '2025-04', '2025-05', '2025-06',
  '2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12'
]
export const LOCATION_VALUES = ['San Francisco', 'London', 'Tokyo']
export const CATEGORY_VALUES = ['Circuit Boards', 'Sensors', 'Actuators', 'Controllers', 'Power Supplies']
export const STATUS_VALUES = ['delivered', 'shipped', 'processing', 'backordered']

const QUERY_KEYS = { period: 'period', location: 'warehouse', category: 'category', status: 'status' }
const ALLOWED = {
  period: PERIOD_VALUES,
  location: LOCATION_VALUES,
  category: CATEGORY_VALUES,
  status: STATUS_VALUES
}

const readValue = (query, key) => {
  const raw = Array.isArray(query[QUERY_KEYS[key]]) ? query[QUERY_KEYS[key]][0] : query[QUERY_KEYS[key]]
  return ALLOWED[key].includes(raw) ? raw : DEFAULT_FILTERS[key]
}

export const parseFilters = (query) => {
  const source = query || {}
  return {
    period: readValue(source, 'period'),
    location: readValue(source, 'location'),
    category: readValue(source, 'category'),
    status: readValue(source, 'status')
  }
}

export const serializeFilters = (state) => {
  const query = {}
  for (const key of Object.keys(QUERY_KEYS)) {
    if (state[key] !== DEFAULT_FILTERS[key]) {query[QUERY_KEYS[key]] = state[key]}
  }
  return query
}

export const mergeFilterQuery = (existing, state) => {
  const merged = { ...existing }
  for (const name of Object.values(QUERY_KEYS)) {delete merged[name]}
  return { ...merged, ...serializeFilters(state) }
}

export const filtersQueryMatches = (query, state) => {
  const expected = serializeFilters(state)
  return Object.values(QUERY_KEYS).every(name => query[name] === expected[name])
}

const ALL_FILTERS = { period: true, location: true, category: true, status: true }

const ROUTE_FILTERS = {
  '/': ALL_FILTERS,
  '/orders': ALL_FILTERS,
  '/reports': ALL_FILTERS,
  '/inventory': { period: false, location: true, category: true, status: false },
  '/categories': { period: false, location: true, category: false, status: false },
  '/demand': { period: false, location: false, category: true, status: false },
  '/spending': { period: true, location: false, category: false, status: false },
  '/restocking': { period: false, location: false, category: false, status: false },
  '/backlog': { period: false, location: false, category: false, status: false }
}

export const applicableFilters = (path) => ROUTE_FILTERS[path] || ALL_FILTERS
