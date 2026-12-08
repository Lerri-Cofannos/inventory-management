<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen && product" class="modal-overlay" @click="close">
        <div class="modal-container" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">{{ t('productDetail.title') }}</h3>
            <Tooltip :text="t('common.close')">
              <button class="close-button" :aria-label="t('common.close')" @click="close">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </Tooltip>
          </div>

          <div class="modal-body">
            <div class="product-header">
              <div class="product-icon">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <rect x="8" y="12" width="32" height="28" rx="2" stroke="currentColor" stroke-width="2.5"/>
                  <path d="M16 8V16M32 8V16M8 20H40" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
                </svg>
              </div>
              <div class="product-title-section">
                <h4 class="product-name"><TruncatedText :text="translateProductName(product.name)" max-width="320px" /></h4>
                <div class="product-sku"><Tooltip :text="t('productDetail.skuTip')"><span class="has-tip">{{ t('productDetail.sku') }}</span></Tooltip>: {{ product.sku }}</div>
              </div>
              <span class="stock-badge" :class="getStockBadgeClass(product.stockLevel)">
                {{ translateStockLevel(product.stockLevel) }}
              </span>
            </div>

            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">{{ t('productDetail.category') }}</div>
                <div class="info-value">{{ translateCategory(product.category) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('productDetail.warehouse') }}</div>
                <div class="info-value">{{ translateWarehouseName(product.warehouse) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('productDetail.unitsOrdered') }}</div>
                <div class="info-value">{{ product.unitsOrdered }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('productDetail.totalRevenue') }}</div>
                <div class="info-value">{{ formatCurrency(product.revenue, currentCurrency) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('productDetail.currentStock') }}</div>
                <div class="info-value">{{ formatUnits(product.quantityOnHand) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label"><Tooltip :text="t('productDetail.reorderPointTip')"><span class="has-tip">{{ t('productDetail.reorderPoint') }}</span></Tooltip></div>
                <div class="info-value">{{ formatUnits(product.reorderPoint) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('productDetail.firstOrderDate') }}</div>
                <div class="info-value">{{ formatDate(product.firstOrderDate) }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('productDetail.stockStatus') }}</div>
                <div class="info-value">
                  <span :class="['badge', getStockBadgeClass(product.stockLevel)]">
                    {{ translateStockLevel(product.stockLevel) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-secondary" @click="close">{{ t('common.close') }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { useI18n } from '../composables/useI18n'
import Tooltip from './ui/Tooltip.vue'
import TruncatedText from './ui/TruncatedText.vue'
import { formatCurrency } from '../utils/currency'

const { t, currentLocale, currentCurrency, translateProductName, translateWarehouse } = useI18n()

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  product: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close'])

const close = () => {
  emit('close')
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return '-'
  const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const formatUnits = (value) => {
  if (value === null || value === undefined) return '-'
  return `${value} ${t('productDetail.units')}`
}

const translateCategory = (category) => {
  if (category === 'Unknown') return t('productDetail.unknown')
  const categoryMap = {
    'Circuit Boards': t('categories.circuitBoards'),
    'Sensors': t('categories.sensors'),
    'Actuators': t('categories.actuators'),
    'Controllers': t('categories.controllers'),
    'Power Supplies': t('categories.powerSupplies')
  }
  return categoryMap[category] || category
}

const translateWarehouseName = (warehouse) => {
  if (warehouse === 'Unknown') return t('productDetail.unknown')
  return translateWarehouse(warehouse)
}

const translateStockLevel = (stockLevel) => {
  const stockMap = {
    'In Stock': t('status.inStock'),
    'Low Stock': t('status.lowStock'),
    'Out of Stock': t('productDetail.outOfStock')
  }
  if (stockLevel === 'Unknown') return t('productDetail.unknown')
  return stockMap[stockLevel] || stockLevel
}

const getStockBadgeClass = (stockLevel) => {
  if (stockLevel === 'In Stock') return 'success'
  if (stockLevel === 'Low Stock') return 'warning'
  if (stockLevel === 'Out of Stock') return 'danger'
  return 'info'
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

.product-header {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--border);
  margin-bottom: var(--space-8);
}

.product-icon {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, var(--accent) 0%, var(--accent) 100%);
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--surface);
  flex-shrink: 0;
}

.product-title-section {
  flex: 1;
  min-width: 0;
}

.product-name {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 var(--space-2) 0;
}

.product-sku {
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
