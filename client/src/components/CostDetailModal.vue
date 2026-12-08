<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen && costData" class="modal-overlay" @click="close">
        <div class="modal-container" role="dialog" aria-modal="true" aria-labelledby="cost-detail-title" @click.stop>
          <div class="modal-header">
            <h3 id="cost-detail-title" class="modal-title">{{ t('costDetail.title', { month: monthLabel }) }}</h3>
            <Tooltip :text="t('common.closeDialog')">
              <button class="close-button" :aria-label="t('common.closeDialog')" @click="close">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </Tooltip>
          </div>

          <div class="modal-body">
            <div class="cost-summary">
              <div class="summary-card total">
                <div class="summary-label">{{ t('finance.totalCosts') }}</div>
                <div class="summary-value">{{ formatAmount(totalCosts) }}</div>
              </div>
            </div>

            <div class="cost-breakdown">
              <div class="cost-item procurement">
                <div class="cost-header">
                  <div class="cost-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <rect x="4" y="6" width="16" height="14" rx="2" stroke="currentColor" stroke-width="2"/>
                      <path d="M8 6V4M16 6V4M4 10H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                  </div>
                  <div class="cost-info">
                    <div class="cost-name">{{ t('finance.monthlyCostFlow.procurement') }}</div>
                    <div class="cost-amount">{{ formatAmount(costData.procurement) }}</div>
                  </div>
                </div>
                <div class="cost-percentage">{{ t('costDetail.percentOfTotal', { percent: percentOfTotal(costData.procurement) }) }}</div>
              </div>

              <div class="cost-item operational">
                <div class="cost-header">
                  <div class="cost-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2"/>
                      <path d="M12 8V12L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                  </div>
                  <div class="cost-info">
                    <div class="cost-name">{{ t('finance.monthlyCostFlow.operational') }}</div>
                    <div class="cost-amount">{{ formatAmount(costData.operational) }}</div>
                  </div>
                </div>
                <div class="cost-percentage">{{ t('costDetail.percentOfTotal', { percent: percentOfTotal(costData.operational) }) }}</div>
              </div>

              <div class="cost-item labor">
                <div class="cost-header">
                  <div class="cost-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="2"/>
                      <path d="M6 20C6 16.6863 8.68629 14 12 14C15.3137 14 18 16.6863 18 20" stroke="currentColor" stroke-width="2"/>
                    </svg>
                  </div>
                  <div class="cost-info">
                    <div class="cost-name">{{ t('finance.monthlyCostFlow.labor') }}</div>
                    <div class="cost-amount">{{ formatAmount(costData.labor) }}</div>
                  </div>
                </div>
                <div class="cost-percentage">{{ t('costDetail.percentOfTotal', { percent: percentOfTotal(costData.labor) }) }}</div>
              </div>

              <div class="cost-item overhead">
                <div class="cost-header">
                  <div class="cost-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path d="M3 12L5 10M5 10L12 3L19 10M5 10V20C5 20.5523 5.44772 21 6 21H9M19 10L21 12M19 10V20C19 20.5523 18.5523 21 18 21H15M9 21C9 21 9 18 9 16C9 14 10 14 12 14C14 14 15 14 15 16C15 18 15 21 15 21M9 21H15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                  </div>
                  <div class="cost-info">
                    <div class="cost-name">{{ t('finance.monthlyCostFlow.overhead') }}</div>
                    <div class="cost-amount">{{ formatAmount(costData.overhead) }}</div>
                  </div>
                </div>
                <div class="cost-percentage">{{ t('costDetail.percentOfTotal', { percent: percentOfTotal(costData.overhead) }) }}</div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-secondary" @click="close">{{ t('costDetail.close') }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '../composables/useI18n'
import { formatCurrency } from '../pure/currency'
import { costTotal, percentOfTotal as percentOf } from '../pure/spending'
import Tooltip from './ui/Tooltip.vue'

const { t, currentCurrency } = useI18n()

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  costData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close'])

const totalCosts = computed(() => costTotal(props.costData))

const monthLabel = computed(() => {
  if (!props.costData) {return ''}
  return t(`months.${props.costData.month.toLowerCase()}`)
})

const formatAmount = (value) => formatCurrency(value, currentCurrency.value)

const percentOfTotal = (value) => {
  if (!props.costData) {return '0.0'}
  return percentOf(value, totalCosts.value)
}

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
  max-width: 600px;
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

.cost-summary {
  margin-bottom: var(--space-8);
}

.summary-card {
  padding: var(--space-6);
  border-radius: var(--radius);
  text-align: center;
}

.summary-card.total {
  background: linear-gradient(135deg, var(--accent) 0%, var(--accent) 100%);
  color: var(--surface);
}

.summary-label {
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  opacity: 0.9;
  margin-bottom: var(--space-2);
}

.summary-value {
  font-size: 2.25rem;
  font-weight: 700;
}

.cost-breakdown {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.cost-item {
  padding: var(--space-6);
  border-radius: var(--radius);
  border: 2px solid;
}

.cost-item.procurement {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--surface));
  background: color-mix(in srgb, var(--accent) 8%, var(--surface));
}

.cost-item.operational {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--surface));
  background: color-mix(in srgb, var(--accent) 8%, var(--surface));
}

.cost-item.labor {
  border-color: color-mix(in srgb, var(--success) 40%, var(--surface));
  background: color-mix(in srgb, var(--success) 8%, var(--surface));
}

.cost-item.overhead {
  border-color: color-mix(in srgb, var(--warning) 40%, var(--surface));
  background: color-mix(in srgb, var(--warning) 8%, var(--surface));
}

.cost-header {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-2);
}

.cost-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.cost-item.procurement .cost-icon {
  background: var(--accent);
  color: var(--surface);
}

.cost-item.operational .cost-icon {
  background: var(--accent);
  color: var(--surface);
}

.cost-item.labor .cost-icon {
  background: var(--success);
  color: var(--surface);
}

.cost-item.overhead .cost-icon {
  background: var(--warning);
  color: var(--surface);
}

.cost-info {
  flex: 1;
}

.cost-name {
  font-weight: 600;
  color: var(--text);
  font-size: 1rem;
  margin-bottom: var(--space-1);
}

.cost-amount {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text);
}

.cost-percentage {
  font-size: 0.875rem;
  color: var(--text-muted);
  font-weight: 500;
}

.modal-footer {
  padding: var(--space-6);
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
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
