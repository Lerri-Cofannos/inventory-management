<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen && backlogItem" class="modal-overlay" @click="close">
        <div class="modal-container" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">{{ t('backlogDetail.title') }}</h3>
            <Tooltip :text="t('common.close')">
              <button class="close-button" :aria-label="t('common.close')" @click="close">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </Tooltip>
          </div>

          <div class="modal-body">
            <div class="shortage-header">
              <div class="shortage-icon">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <path d="M24 8L24 28M24 34L24 36" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
                  <circle cx="24" cy="24" r="18" stroke="currentColor" stroke-width="3"/>
                </svg>
              </div>
              <div class="shortage-title-section">
                <h4 class="item-name"><TruncatedText :text="translateProductName(backlogItem.item_name)" max-width="320px" /></h4>
                <div class="item-sku"><Tooltip :text="t('backlogDetail.skuTip')"><span class="has-tip">{{ t('backlogDetail.sku') }}</span></Tooltip>: {{ backlogItem.item_sku }}</div>
              </div>
              <span class="priority-badge" :class="backlogItem.priority">
                {{ t('backlogDetail.priorityLabel', { priority: translatePriority(backlogItem.priority) }) }}
              </span>
            </div>

            <div class="shortage-summary">
              <div class="summary-card danger">
                <div class="summary-label">{{ t('backlogDetail.shortageAmount') }}</div>
                <div class="summary-value">{{ shortage }} {{ t('backlogDetail.units') }}</div>
              </div>
              <div class="summary-card warning">
                <div class="summary-label">{{ t('backlogDetail.daysDelayed') }}</div>
                <div class="summary-value">{{ backlogItem.days_delayed }} {{ t('backlogDetail.days') }}</div>
              </div>
            </div>

            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">{{ t('backlogDetail.orderId') }}</div>
                <div class="info-value order-id">{{ backlogItem.order_id }}</div>
              </div>

              <div class="info-item">
                <div class="info-label"><Tooltip :text="t('backlogDetail.skuTip')"><span class="has-tip">{{ t('backlogDetail.itemSku') }}</span></Tooltip></div>
                <div class="info-value sku">{{ backlogItem.item_sku }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('backlogDetail.quantityNeeded') }}</div>
                <div class="info-value">{{ backlogItem.quantity_needed }} {{ t('backlogDetail.units') }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('backlogDetail.quantityAvailable') }}</div>
                <div class="info-value">{{ backlogItem.quantity_available }} {{ t('backlogDetail.units') }}</div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('backlogDetail.purchaseOrder') }}</div>
                <div class="info-value">
                  {{ backlogItem.has_purchase_order ? t('backlogDetail.created') : t('backlogDetail.notCreated') }}
                </div>
              </div>

              <div class="info-item">
                <div class="info-label">{{ t('backlogDetail.status') }}</div>
                <div class="info-value">
                  <span class="badge danger">{{ t('status.backordered') }}</span>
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
import { computed } from 'vue'
import { useI18n } from '../composables/useI18n'
import Tooltip from './ui/Tooltip.vue'
import TruncatedText from './ui/TruncatedText.vue'

const { t, translateProductName } = useI18n()

const translatePriority = (priority) => {
  const priorityMap = {
    'high': t('priority.high'),
    'medium': t('priority.medium'),
    'low': t('priority.low'),
    'High': t('priority.high'),
    'Medium': t('priority.medium'),
    'Low': t('priority.low')
  }
  return priorityMap[priority] || priority
}

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  backlogItem: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close'])

const shortage = computed(() => {
  if (!props.backlogItem) return 0
  return props.backlogItem.quantity_needed - props.backlogItem.quantity_available
})

const close = () => {
  emit('close')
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

.shortage-header {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--border);
  margin-bottom: var(--space-6);
}

.shortage-icon {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, var(--danger) 0%, var(--danger) 100%);
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--surface);
  flex-shrink: 0;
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

.priority-badge {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius);
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
  flex-shrink: 0;
}

.priority-badge.high {
  background: color-mix(in srgb, var(--danger) 25%, var(--surface));
  color: var(--danger);
}

.priority-badge.medium {
  background: color-mix(in srgb, var(--warning) 20%, var(--surface));
  color: var(--warning);
}

.priority-badge.low {
  background: color-mix(in srgb, var(--accent) 14%, var(--surface));
  color: var(--accent);
}

.shortage-summary {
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

.summary-card.danger {
  border-color: color-mix(in srgb, var(--danger) 25%, var(--surface));
  background: color-mix(in srgb, var(--danger) 8%, var(--surface));
}

.summary-card.warning {
  border-color: color-mix(in srgb, var(--warning) 20%, var(--surface));
  background: color-mix(in srgb, var(--warning) 8%, var(--surface));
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

.summary-card.danger .summary-value {
  color: var(--danger);
}

.summary-card.warning .summary-value {
  color: var(--warning);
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

.info-value.order-id,
.info-value.sku {
  font-family: 'Monaco', 'Courier New', monospace;
  color: var(--accent);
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
