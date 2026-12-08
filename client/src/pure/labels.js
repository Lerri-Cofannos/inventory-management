const CATEGORY_KEYS = {
  'Circuit Boards': 'circuitBoards',
  'Sensors': 'sensors',
  'Actuators': 'actuators',
  'Controllers': 'controllers',
  'Power Supplies': 'powerSupplies'
}

const SPENDING_CATEGORY_KEYS = {
  'Raw Materials': 'rawMaterials',
  'Components': 'components',
  'Equipment': 'equipment',
  'Consumables': 'consumables'
}

export const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const translateCategoryName = (category, t) => {
  const key = CATEGORY_KEYS[category]
  return key ? t(`categories.${key}`) : category
}

export const translateSpendingCategory = (category, t) => {
  const spendingKey = SPENDING_CATEGORY_KEYS[category]
  if (spendingKey) {return t(`spendingCategories.${spendingKey}`)}
  return translateCategoryName(category, t)
}

const PRIORITY_KEYS = {
  high: 'high',
  medium: 'medium',
  low: 'low',
  High: 'high',
  Medium: 'medium',
  Low: 'low'
}

export const translatePriorityLabel = (priority, t) => {
  const key = Object.hasOwn(PRIORITY_KEYS, priority) ? PRIORITY_KEYS[priority] : null
  return key ? t(`priority.${key}`) : priority
}

export const translateMonthName = (month, t) => {
  const index = MONTH_NAMES.indexOf(month)
  return index >= 0 ? t(`months.${MONTH_KEYS[index]}`) : month
}

export const translateStockLevelLabel = (stockLevel, t) => {
  if (stockLevel === 'In Stock') {return t('status.inStock')}
  if (stockLevel === 'Low Stock') {return t('status.lowStock')}
  return stockLevel
}

export const translatePeriodLabel = (period, locale) => {
  if (locale !== 'ja') {return period}
  return period
    .replace(/Next\s+/ui, '次の')
    .replace(/\s+months/ui, 'か月')
    .replace(/\s+month/ui, 'か月')
    .replace(/\s+days/ui, '日間')
    .replace(/\s+day/ui, '日')
    .replace('Q1', '第1四半期')
    .replace('Q2', '第2四半期')
    .replace('Q3', '第3四半期')
    .replace('Q4', '第4四半期')
}

export const orderStatusLabel = (status, t) => {
  const key = `status.${status.toLowerCase()}`
  const label = t(key)
  return label === key ? status : label
}

export const orderStatusClass = (status) => {
  const statusMap = {
    'Delivered': 'success',
    'Shipped': 'info',
    'Processing': 'warning',
    'Backordered': 'danger'
  }
  return statusMap[status] || 'info'
}

export const stockBadgeClass = (level) => {
  if (level === 'In Stock') {return 'success'}
  if (level === 'Low Stock') {return 'warning'}
  return 'danger'
}

export const productStockBadgeClass = (stockLevel) => {
  if (stockLevel === 'In Stock') {return 'success'}
  if (stockLevel === 'Low Stock') {return 'warning'}
  if (stockLevel === 'Out of Stock') {return 'danger'}
  return 'info'
}

export const translatePurchaseOrderStatus = (status, t) => {
  const key = status?.toLowerCase()
  return key === 'pending' ? t('purchaseOrder.statuses.pending') : status
}
