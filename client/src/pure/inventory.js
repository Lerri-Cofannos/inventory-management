export const STATUS_ORDER = { lowStock: 0, adequate: 1, inStock: 2 }
export const STATUS_CLASS = { lowStock: 'danger', adequate: 'warning', inStock: 'success' }

export const getStockStatusKey = (item) => {
  if (item.quantity_on_hand <= item.reorder_point) {return 'lowStock'}
  if (item.quantity_on_hand <= item.reorder_point * 1.5) {return 'adequate'}
  return 'inStock'
}

export const sortByStatus = (list) => list.toSorted((a, b) =>
  STATUS_ORDER[getStockStatusKey(a)] - STATUS_ORDER[getStockStatusKey(b)]
)

export const searchInventory = (items, rawQuery, translateName) => {
  const query = rawQuery.toLowerCase().trim()
  return sortByStatus(items.filter(item =>
    item.name.toLowerCase().includes(query) ||
    translateName(item.name).toLowerCase().includes(query) ||
    item.sku.toLowerCase().includes(query)
  ))
}

export const countLowStock = (items) => items.filter(item => getStockStatusKey(item) === 'lowStock').length

export const categoryPillStyle = (color) => {
  if (!color) {return {}}
  return {
    color,
    background: `color-mix(in srgb, ${color} 12%, transparent)`,
    borderColor: `color-mix(in srgb, ${color} 35%, transparent)`
  }
}

export const inventoryValue = (item) => (item ? item.quantity_on_hand * item.unit_cost : 0)

export const stockPercentage = (item) => {
  if (!item || item.reorder_point === 0) {return 0}
  return Math.round((item.quantity_on_hand / item.reorder_point) * 100)
}

export const unitsVsReorder = (item) => (item ? item.quantity_on_hand - item.reorder_point : 0)

export const formatUnitsDelta = (delta, unitsLabel) => {
  const sign = delta > 0 ? '+' : ''
  return `${sign}${delta} ${unitsLabel}`
}

export const backlogShortage = (item) => (item ? item.quantity_needed - item.quantity_available : 0)

export const totalUnitsShort = (items) =>
  items.reduce((sum, i) => sum + Math.abs(i.quantity_needed - i.quantity_available), 0)

export const filterItemsByCategory = (items, category) => {
  if (category === 'all') {return items}
  const wanted = category.toLowerCase()
  return items.filter(f => (f.category || '').toLowerCase() === wanted)
}

export const filterByField = (list, field, value) => list.filter(item => item[field] === value)
