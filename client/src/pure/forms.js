export const isPurchaseOrderFormValid = (form) => {
  const quantityValid = Number.isInteger(form.quantity) && form.quantity > 0
  const unitCostValid = typeof form.unitCost === 'number' && Number.isFinite(form.unitCost) && form.unitCost >= 0
  return form.supplierName.trim() !== '' &&
         quantityValid &&
         unitCostValid &&
         form.expectedDeliveryDate !== ''
}

export const buildPurchaseOrderPayload = (backlogItemId, form) => ({
  backlog_item_id: backlogItemId,
  supplier_name: form.supplierName.trim(),
  quantity: form.quantity,
  unit_cost: form.unitCost,
  expected_delivery_date: form.expectedDeliveryDate,
  notes: form.notes.trim() || null
})

export const errorDetail = (err, fallback) => {
  const detail = err?.response?.data?.detail
  return typeof detail === 'string' ? detail : fallback
}

export const buildRestockPayload = (budget, items) => ({
  budget,
  items: items.map(item => ({
    item_sku: item.item_sku,
    quantity: item.quantity
  }))
})

export const canSubmitRestock = ({ itemCount, submitting, loading, confirmation }) =>
  itemCount > 0 && !submitting && !loading && !confirmation

export const normalizeNewTask = (task) => {
  const title = task.title.trim()
  if (!title || !task.dueDate) {return null}
  return { title, priority: task.priority, dueDate: task.dueDate }
}

export const parseMoneyNumber = (value) => {
  const num = Number(value)
  return isNaN(num) ? null : num
}
