<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen && inventoryItem" class="modal-overlay" @click="close">
        <div class="modal-container" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">{{ t('inventoryDetail.title') }}</h3>
            <Tooltip :text="t('inventoryDetail.closeDialog')">
              <button class="close-button" :aria-label="t('inventoryDetail.closeDialog')" @click="close">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </Tooltip>
          </div>

          <div class="modal-body">
            <div class="item-header">
              <div class="item-icon" :class="iconClass">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <rect x="8" y="12" width="32" height="28" rx="2" stroke="currentColor" stroke-width="2.5"/>
                  <path d="M16 8V16M32 8V16M8 20H40" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
                  <path d="M16 28H32M16 34H24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
                </svg>
              </div>
              <div class="item-title-section">
                <h4 class="item-name">{{ translateProductName(inventoryItem.name) }}</h4>
                <div class="item-sku"><Tooltip :text="t('inventoryDetail.tipSku')"><span class="has-tip">{{ t('inventoryDetail.sku') }}</span></Tooltip>: {{ inventoryItem.sku }}</div>
              </div>
              <span class="stock-badge" :class="stockTone">
                {{ stockStatusLabel }}
              </span>
            </div>

            <div class="stock-summary">
              <div class="summary-card primary">
                <div class="summary-label">{{ t('inventoryDetail.quantityOnHand') }}</div>
                <div class="summary-value">{{ inventoryItem.quantity_on_hand }} {{ t('inventoryDetail.units') }}</div>
              </div>
              <div class="summary-card" :class="summaryCardClass">
                <div class="summary-label">{{ t('inventoryDetail.stockLevel') }}</div>
                <div class="summary-value">{{ stockPercentage }}%</div>
                <div class="summary-subtitle">{{ t('inventoryDetail.vsReorderPoint') }}</div>
              </div>
            </div>

            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">{{ t('inventoryDetail.category') }}</div>
                <div class="info-value">{{ translateCategory(inventoryItem.category) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('inventoryDetail.warehouse') }}</div>
                <div class="info-value">{{ translateWarehouse(inventoryItem.warehouse) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('inventoryDetail.location') }}</div>
                <div class="info-value">{{ translateWarehouse(inventoryItem.location) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label"><Tooltip :text="t('inventoryDetail.tipReorderPoint')"><span class="has-tip">{{ t('inventoryDetail.reorderPoint') }}</span></Tooltip></div>
                <div class="info-value">{{ inventoryItem.reorder_point }} {{ t('inventoryDetail.units') }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('inventoryDetail.unitsVsReorderPoint') }}</div>
                <div class="info-value">
                  <span :class="unitsVsReorderClass">{{ unitsVsReorderLabel }}</span>
                </div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('inventoryDetail.unitCost') }}</div>
                <div class="info-value">{{ formatMoney(inventoryItem.unit_cost) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('inventoryDetail.totalValue') }}</div>
                <div class="info-value total-value">
                  {{ formatMoney(totalValue) }}
                </div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('inventoryDetail.status') }}</div>
                <div class="info-value">
                  <span :class="['badge', stockTone]">
                    {{ stockStatusLabel }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-secondary" @click="close">{{ t('inventoryDetail.close') }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../composables/useI18n'
import Tooltip from './ui/Tooltip.vue'
import { formatCurrencyWithDecimals } from '../utils/currency'

const { t, currentCurrency, translateProductName, translateWarehouse } = useI18n()

const CATEGORY_KEYS = {
  'Circuit Boards': 'circuitBoards',
  'Sensors': 'sensors',
  'Actuators': 'actuators',
  'Controllers': 'controllers',
  'Power Supplies': 'powerSupplies'
}

const STATUS_TONE = { 'lowStock': 'danger', 'adequate': 'warning', 'inStock': 'success' }

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  inventoryItem: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close'])

const totalValue = computed(() => {
  if (!props.inventoryItem) return 0
  return props.inventoryItem.quantity_on_hand * props.inventoryItem.unit_cost
})

const stockPercentage = computed(() => {
  if (!props.inventoryItem || props.inventoryItem.reorder_point === 0) return 0
  return Math.round((props.inventoryItem.quantity_on_hand / props.inventoryItem.reorder_point) * 100)
})

const close = () => {
  emit('close')
}

const stockStatusKey = computed(() => {
  const item = props.inventoryItem
  if (!item) return null
  if (item.quantity_on_hand <= item.reorder_point) {
    return 'lowStock'
  } else if (item.quantity_on_hand <= item.reorder_point * 1.5) {
    return 'adequate'
  } else {
    return 'inStock'
  }
})

const stockStatusLabel = computed(() => {
  return stockStatusKey.value ? t(`status.${stockStatusKey.value}`) : t('inventoryDetail.unknown')
})

const stockTone = computed(() => STATUS_TONE[stockStatusKey.value] || 'success')

const iconClass = computed(() => `${stockTone.value}-icon`)

const summaryCardClass = computed(() => `${stockTone.value}-card`)

const unitsVsReorder = computed(() => {
  if (!props.inventoryItem) return 0
  return props.inventoryItem.quantity_on_hand - props.inventoryItem.reorder_point
})

const unitsVsReorderLabel = computed(() => {
  const delta = unitsVsReorder.value
  const sign = delta > 0 ? '+' : ''
  return `${sign}${delta} ${t('inventoryDetail.units')}`
})

const unitsVsReorderClass = computed(() => stockTone.value === 'danger' ? 'delta-negative' : 'delta-positive')

const formatMoney = (amount) => formatCurrencyWithDecimals(amount, currentCurrency.value, 2)

const translateCategory = (category) => {
  const key = CATEGORY_KEYS[category]
  return key ? t(`categories.${key}`) : category
}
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

.item-header {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--border);
  margin-bottom: var(--space-6);
}

.item-icon {
  width: 64px;
  height: 64px;
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--surface);
  flex-shrink: 0;
}

.item-icon.success-icon {
  background: linear-gradient(135deg, var(--success) 0%, var(--success) 100%);
}

.item-icon.warning-icon {
  background: linear-gradient(135deg, var(--warning) 0%, var(--warning) 100%);
}

.item-icon.danger-icon {
  background: linear-gradient(135deg, var(--danger) 0%, var(--danger) 100%);
}

.item-title-section {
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

.stock-badge {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius);
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
  flex-shrink: 0;
}

.stock-badge.success {
  background: color-mix(in srgb, var(--success) 14%, var(--surface));
  color: var(--success);
}

.stock-badge.warning {
  background: color-mix(in srgb, var(--warning) 20%, var(--surface));
  color: var(--warning);
}

.stock-badge.danger {
  background: color-mix(in srgb, var(--danger) 25%, var(--surface));
  color: var(--danger);
}

.stock-summary {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-4);
  margin-bottom: var(--space-8);
}

.summary-card {
  padding: var(--space-6);
  border-radius: var(--radius);
  border: 2px solid;
}

.summary-card.primary {
  border-color: color-mix(in srgb, var(--accent) 30%, var(--surface));
  background: color-mix(in srgb, var(--accent) 8%, var(--surface));
}

.summary-card.success-card {
  border-color: color-mix(in srgb, var(--success) 30%, var(--surface));
  background: color-mix(in srgb, var(--success) 14%, var(--surface));
}

.summary-card.warning-card {
  border-color: color-mix(in srgb, var(--warning) 20%, var(--surface));
  background: color-mix(in srgb, var(--warning) 8%, var(--surface));
}

.summary-card.danger-card {
  border-color: color-mix(in srgb, var(--danger) 25%, var(--surface));
  background: color-mix(in srgb, var(--danger) 8%, var(--surface));
}

.summary-label {
  font-size: 0.813rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin-bottom: var(--space-2);
}

.summary-value {
  font-size: 1.875rem;
  font-weight: 700;
  color: var(--text);
}

.summary-subtitle {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-top: var(--space-1);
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

.info-value.total-value {
  font-size: 1.125rem;
  color: var(--accent);
  font-weight: 700;
}

.delta-positive {
  color: var(--success);
}

.delta-negative {
  color: var(--danger);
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
