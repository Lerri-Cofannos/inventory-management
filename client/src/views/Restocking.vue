<template>
  <div class="restocking">
    <div class="page-header">
      <h2>{{ t('restockingPage.title') }}</h2>
      <p>{{ t('restockingPage.description') }}</p>
    </div>

    <div class="card budget-card">
      <div class="budget-row">
        <label for="budget-slider" class="budget-label">{{ t('restockingPage.budget') }}</label>
        <span class="budget-value">{{ formatMoney(budget) }}</span>
      </div>
      <input
        id="budget-slider"
        v-model.number="budget"
        type="range"
        min="0"
        max="500000"
        step="5000"
        class="budget-slider"
      />
      <div class="budget-scale">
        <span>{{ formatMoney(0) }}</span>
        <span>{{ formatMoney(500000) }}</span>
      </div>
    </div>

    <div v-if="confirmation" class="confirmation">
      <strong>{{ t('restockingPage.confirmation.placed', { orderNumber: confirmation.order_number }) }}</strong>
      {{ t('restockingPage.confirmation.expectedDelivery', { date: formatDate(confirmation.expected_delivery) }) }}
      <router-link to="/orders">{{ t('restockingPage.confirmation.viewOrders') }}</router-link>
    </div>
    <div v-if="error" class="error">{{ error }}</div>

    <div class="stats-grid">
      <div class="stat-card info">
        <div class="stat-label">{{ t('restockingPage.stats.budget') }}</div>
        <div class="stat-value">{{ formatMoney(recommendation.budget) }}</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-label">{{ t('restockingPage.stats.totalCost') }}</div>
        <div class="stat-value">{{ formatMoney(recommendation.total_cost) }}</div>
      </div>
      <div class="stat-card success">
        <div class="stat-label">{{ t('restockingPage.stats.remaining') }}</div>
        <div class="stat-value">{{ formatMoney(recommendation.remaining_budget) }}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3 class="card-title">{{ t('restockingPage.recommendedItems', { count: recommendation.items.length }) }}</h3>
        <button class="place-order-btn" :disabled="!canSubmit" @click="placeOrder">
          {{ submitting ? t('restockingPage.placingOrder') : t('restockingPage.placeOrder') }}
        </button>
      </div>
      <div v-if="loading" class="loading">{{ t('restockingPage.loadingRecommendations') }}</div>
      <div v-else-if="recommendation.items.length === 0" class="loading">
        {{ t('restockingPage.noItems') }}
      </div>
      <div v-else class="table-container">
        <table>
          <thead>
            <tr>
              <th>{{ t('restockingPage.table.sku') }}</th>
              <th>{{ t('restockingPage.table.name') }}</th>
              <th>{{ t('restockingPage.table.category') }}</th>
              <th class="num">{{ t('restockingPage.table.quantity') }}</th>
              <th class="num">{{ t('restockingPage.table.unitCost') }}</th>
              <th class="num">{{ t('restockingPage.table.lineTotal') }}</th>
              <th class="num">{{ t('restockingPage.table.leadTime') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in recommendation.items" :key="item.item_sku">
              <td><strong>{{ item.item_sku }}</strong></td>
              <td>{{ translateProductName(item.item_name) }}</td>
              <td>{{ translateCategory(item.category) }}</td>
              <td class="num">{{ item.quantity.toLocaleString() }}</td>
              <td class="num">{{ formatMoney(item.unit_cost) }}</td>
              <td class="num"><strong>{{ formatMoney(item.total_cost) }}</strong></td>
              <td class="num">{{ item.lead_time_days }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { formatCurrency } from '../utils/currency'

const { t, currentCurrency, currentLocale, translateProductName } = useI18n()

const budget = ref(25000)
const recommendation = ref({ budget: 25000, total_cost: 0, remaining_budget: 25000, items: [] })
const loading = ref(false)
const submitting = ref(false)
const error = ref(null)
const confirmation = ref(null)

let debounceTimer = null
let requestId = 0

const canSubmit = computed(() => recommendation.value.items.length > 0 && !submitting.value && !loading.value && !confirmation.value)

const categoryKeys = {
  'Circuit Boards': 'circuitBoards',
  'Sensors': 'sensors',
  'Actuators': 'actuators',
  'Controllers': 'controllers',
  'Power Supplies': 'powerSupplies'
}

const translateCategory = (category) => {
  const key = categoryKeys[category]
  return key ? t(`categories.${key}`) : category
}

const formatMoney = (value) => {
  const num = Number(value)
  if (isNaN(num)) return '-'
  return formatCurrency(num, currentCurrency.value)
}

const formatDate = (dateString) => {
  const date = new Date(`${dateString}T00:00:00`)
  if (isNaN(date.getTime())) return '-'
  const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
  return date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })
}

const loadRecommendations = async () => {
  const current = ++requestId
  loading.value = true
  error.value = null
  try {
    const data = await api.getRestockRecommendations(budget.value)
    if (current !== requestId) return
    recommendation.value = data
  } catch (err) {
    if (current !== requestId) return
    error.value = t('restockingPage.errors.loadRecommendations', { detail: err.response?.data?.detail || err.message })
  } finally {
    if (current === requestId) loading.value = false
  }
}

const placeOrder = async () => {
  if (!canSubmit.value) return
  submitting.value = true
  error.value = null
  confirmation.value = null
  try {
    confirmation.value = await api.placeRestockOrder({
      budget: budget.value,
      items: recommendation.value.items.map(item => ({
        item_sku: item.item_sku,
        quantity: item.quantity
      }))
    })
  } catch (err) {
    const detail = err.response?.data?.detail
    error.value = t('restockingPage.errors.placeOrder', { detail: typeof detail === 'string' ? detail : err.message })
  } finally {
    submitting.value = false
  }
}

watch(budget, () => {
  confirmation.value = null
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(loadRecommendations, 250)
})

onMounted(loadRecommendations)
onBeforeUnmount(() => clearTimeout(debounceTimer))
</script>

<style scoped>
.budget-card {
  padding: var(--space-6);
  margin-bottom: var(--space-6);
}

.budget-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: var(--space-3);
}

.budget-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
}

.budget-value {
  font-size: 24px;
  font-weight: 600;
  color: var(--text);
}

.budget-slider {
  width: 100%;
  accent-color: var(--accent);
}

.budget-scale {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-muted);
  margin-top: var(--space-1);
}

.confirmation {
  background: color-mix(in srgb, var(--success) 8%, var(--surface));
  border: 1px solid color-mix(in srgb, var(--success) 30%, var(--surface));
  color: var(--success);
  border-radius: var(--radius);
  padding: var(--space-3) var(--space-4);
  margin-bottom: var(--space-6);
  font-size: 14px;
}

.confirmation a {
  margin-left: var(--space-2);
  color: var(--accent);
  font-weight: 500;
}

.loading,
.error {
  font-size: 14px;
}

.loading {
  text-align: center;
  padding: var(--space-8);
  color: var(--text-muted);
}

.error {
  background: color-mix(in srgb, var(--danger) 8%, var(--surface));
  border: 1px solid color-mix(in srgb, var(--danger) 30%, var(--surface));
  color: var(--danger);
  padding: var(--space-4);
  border-radius: var(--radius);
  margin: 0 0 var(--space-6);
}

.num {
  text-align: right;
}

.place-order-btn {
  background: var(--text);
  color: var(--surface);
  border: none;
  border-radius: var(--radius);
  padding: var(--space-2) var(--space-4);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}

.place-order-btn:hover:not(:disabled) {
  background: var(--sidebar-active);
}

.place-order-btn:disabled {
  background: var(--border);
  color: var(--text-muted);
  cursor: not-allowed;
}
</style>
