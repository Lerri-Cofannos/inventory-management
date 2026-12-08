<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen && backlogItem" class="modal-overlay" @click="close">
        <div class="modal-container" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">{{ mode === 'create' ? t('purchaseOrder.createTitle') : t('purchaseOrder.viewTitle') }}</h3>
            <button class="close-button" @click="close">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>

          <form v-if="mode === 'create'" id="po-form" class="modal-body" @submit.prevent="handleSubmit">
            <div class="shortage-header">
              <div class="shortage-title-section">
                <h4 class="item-name">{{ translateProductName(backlogItem.item_name) }}</h4>
                <div class="item-sku">{{ t('purchaseOrder.sku') }}: {{ backlogItem.item_sku }}</div>
              </div>
            </div>

            <div class="form-grid">
              <div class="form-group full">
                <label for="po-supplier-name">{{ t('purchaseOrder.supplierName') }}</label>
                <input
                  id="po-supplier-name"
                  v-model="form.supplierName"
                  type="text"
                  class="form-input"
                  :placeholder="t('purchaseOrder.supplierPlaceholder')"
                />
              </div>

              <div class="form-group">
                <label for="po-quantity">{{ t('purchaseOrder.quantity') }}</label>
                <input
                  id="po-quantity"
                  v-model.number="form.quantity"
                  type="number"
                  min="1"
                  step="1"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label for="po-unit-cost">{{ t('purchaseOrder.unitCost') }} (USD)</label>
                <input
                  id="po-unit-cost"
                  v-model.number="form.unitCost"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label for="po-expected-delivery">{{ t('purchaseOrder.expectedDelivery') }}</label>
                <input
                  id="po-expected-delivery"
                  v-model="form.expectedDeliveryDate"
                  type="date"
                  class="form-input"
                />
              </div>

              <div class="form-group full">
                <label for="po-notes">{{ t('purchaseOrder.notes') }}</label>
                <textarea
                  id="po-notes"
                  v-model="form.notes"
                  rows="3"
                  class="form-input"
                  :placeholder="t('purchaseOrder.notesPlaceholder')"
                ></textarea>
              </div>
            </div>

            <div v-if="submitError" class="form-error">{{ submitError }}</div>
          </form>

          <div v-else class="modal-body">
            <div class="shortage-header">
              <div class="shortage-title-section">
                <h4 class="item-name">{{ translateProductName(backlogItem.item_name) }}</h4>
                <div class="item-sku">{{ t('purchaseOrder.sku') }}: {{ backlogItem.item_sku }}</div>
              </div>
            </div>

            <div v-if="loading" class="state-text">{{ t('purchaseOrder.loading') }}</div>
            <div v-else-if="loadError" class="form-error">{{ loadError }}</div>
            <div v-else-if="purchaseOrder" class="info-grid">
              <div class="info-item">
                <div class="info-label">{{ t('purchaseOrder.supplierName') }}</div>
                <div class="info-value">{{ purchaseOrder.supplier_name }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('purchaseOrder.status') }}</div>
                <div class="info-value">
                  <span class="status-badge pending">{{ translateStatus(purchaseOrder.status) }}</span>
                </div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('purchaseOrder.quantity') }}</div>
                <div class="info-value">{{ purchaseOrder.quantity }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('purchaseOrder.unitCost') }}</div>
                <div class="info-value">{{ formatMoney(purchaseOrder.unit_cost) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('purchaseOrder.total') }}</div>
                <div class="info-value">{{ formatMoney(purchaseOrder.quantity * purchaseOrder.unit_cost) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('purchaseOrder.expectedDelivery') }}</div>
                <div class="info-value">{{ formatDateOnly(purchaseOrder.expected_delivery_date) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('purchaseOrder.createdDate') }}</div>
                <div class="info-value">{{ formatDateTime(purchaseOrder.created_date) }}</div>
              </div>

              <div class="info-item full">
                <div class="info-label">{{ t('purchaseOrder.notes') }}</div>
                <div class="info-value notes">{{ purchaseOrder.notes || t('purchaseOrder.noNotes') }}</div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <template v-if="mode === 'create'">
              <button type="button" class="btn-secondary" @click="close">{{ t('purchaseOrder.cancel') }}</button>
              <button
                type="submit"
                form="po-form"
                class="btn-primary"
                :disabled="!isFormValid || submitting"
              >
                {{ submitting ? t('purchaseOrder.submitting') : t('purchaseOrder.submit') }}
              </button>
            </template>
            <button v-else type="button" class="btn-secondary" @click="close">{{ t('purchaseOrder.close') }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { formatCurrencyWithDecimals } from '../utils/currency'

const { t, currentLocale, currentCurrency, translateProductName } = useI18n()

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  backlogItem: {
    type: Object,
    default: null
  },
  mode: {
    type: String,
    default: 'create'
  }
})

const emit = defineEmits(['close', 'po-created'])

const dateLocale = computed(() => (currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'))

const form = reactive({
  supplierName: '',
  quantity: 0,
  unitCost: '',
  expectedDeliveryDate: '',
  notes: ''
})

const submitting = ref(false)
const submitError = ref(null)

const purchaseOrder = ref(null)
const loading = ref(false)
const loadError = ref(null)

let requestId = 0

const shortage = computed(() => {
  if (!props.backlogItem) return 0
  return props.backlogItem.quantity_needed - props.backlogItem.quantity_available
})

const isFormValid = computed(() => {
  const quantityValid = Number.isInteger(form.quantity) && form.quantity > 0
  const unitCostValid = typeof form.unitCost === 'number' && Number.isFinite(form.unitCost) && form.unitCost >= 0
  return form.supplierName.trim() !== '' &&
         quantityValid &&
         unitCostValid &&
         form.expectedDeliveryDate !== ''
})

const close = () => {
  emit('close')
}

const formatMoney = (amount) => {
  return formatCurrencyWithDecimals(amount, currentCurrency.value, 2)
}

const formatDateOnly = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(`${dateString}T00:00:00`)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleDateString(dateLocale.value, { year: 'numeric', month: 'short', day: 'numeric' })
}

const formatDateTime = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleString(dateLocale.value, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const translateStatus = (status) => {
  const statusMap = {
    pending: t('purchaseOrder.statuses.pending')
  }
  return statusMap[status?.toLowerCase()] || status
}

const loadPurchaseOrder = async () => {
  const currentRequest = requestId
  loading.value = true
  loadError.value = null
  try {
    const data = await api.getPurchaseOrderByBacklogItem(props.backlogItem.id)
    if (currentRequest === requestId) purchaseOrder.value = data
  } catch (err) {
    if (currentRequest === requestId) loadError.value = t('purchaseOrder.loadError')
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

const initialize = () => {
  requestId++
  submitting.value = false
  submitError.value = null
  purchaseOrder.value = null
  loadError.value = null
  loading.value = false

  form.supplierName = ''
  form.quantity = shortage.value
  form.unitCost = ''
  form.expectedDeliveryDate = ''
  form.notes = ''

  if (props.mode === 'view') {
    loadPurchaseOrder()
  }
}

const handleSubmit = async () => {
  if (!isFormValid.value || submitting.value) return

  submitting.value = true
  submitError.value = null
  try {
    const created = await api.createPurchaseOrder({
      backlog_item_id: props.backlogItem.id,
      supplier_name: form.supplierName.trim(),
      quantity: form.quantity,
      unit_cost: form.unitCost,
      expected_delivery_date: form.expectedDeliveryDate,
      notes: form.notes.trim() || null
    })
    emit('po-created', created)
  } catch (err) {
    const detail = err.response?.data?.detail
    submitError.value = typeof detail === 'string' ? detail : t('purchaseOrder.submitError')
  } finally {
    submitting.value = false
  }
}

watch(
  [() => props.isOpen, () => props.mode, () => props.backlogItem],
  ([open]) => {
    if (open) initialize()
  }
)
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: var(--space-4);
}

.modal-container {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.15);
  max-width: 700px;
  width: 100%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-6);
  border-bottom: 1px solid var(--border);
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.025em;
}

.close-button {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: var(--space-2);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius);
  transition: all 0.15s ease;
}

.close-button:hover {
  background: var(--border);
  color: var(--text);
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-8);
}

.shortage-header {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--border);
  margin-bottom: var(--space-6);
}

.shortage-title-section {
  flex: 1;
  min-width: 0;
}

.item-name {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 var(--space-2) 0;
}

.item-sku {
  font-size: 0.875rem;
  color: var(--text-muted);
  font-family: 'Monaco', 'Courier New', monospace;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-6);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.form-group.full {
  grid-column: 1 / -1;
}

.form-group label {
  font-size: 0.813rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.form-input {
  padding: var(--space-3);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  font-size: 0.95rem;
  font-family: inherit;
  color: var(--text);
  background: var(--surface);
  transition: border-color 0.2s ease;
}

.form-input:focus {
  outline: none;
  border-color: var(--accent);
}

.form-group textarea.form-input {
  resize: vertical;
}

.form-error {
  margin-top: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius);
  border: 2px solid color-mix(in srgb, var(--danger) 25%, var(--surface));
  background: color-mix(in srgb, var(--danger) 8%, var(--surface));
  color: var(--danger);
  font-size: 0.875rem;
  font-weight: 500;
}

.state-text {
  padding: var(--space-6) 0;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.938rem;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--space-6);
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.info-item.full {
  grid-column: 1 / -1;
}

.info-label {
  font-size: 0.813rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.info-value {
  font-size: 0.938rem;
  color: var(--text);
  font-weight: 500;
}

.info-value.notes {
  white-space: pre-wrap;
  font-weight: 400;
}

.status-badge {
  display: inline-block;
  padding: var(--space-1) 0.625rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
}

.status-badge.pending {
  background: color-mix(in srgb, var(--warning) 20%, var(--surface));
  color: var(--warning);
}

.modal-footer {
  padding: var(--space-6);
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
}

.btn-secondary {
  padding: 0.625rem var(--space-6);
  background: var(--border);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-weight: 500;
  font-size: 0.875rem;
  color: var(--text);
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.btn-secondary:hover {
  background: var(--border);
  border-color: var(--border);
}

.btn-primary {
  padding: 0.625rem var(--space-6);
  background: var(--accent);
  border: 1px solid var(--accent);
  border-radius: var(--radius);
  font-weight: 600;
  font-size: 0.875rem;
  color: var(--surface);
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Modal transition animations */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-container,
.modal-leave-active .modal-container {
  transition: transform 0.2s ease;
}

.modal-enter-from .modal-container,
.modal-leave-to .modal-container {
  transform: scale(0.95);
}
</style>
