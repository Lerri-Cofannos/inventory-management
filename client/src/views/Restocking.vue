<template>
  <div class="restocking">
    <div class="page-header">
      <h2>Restocking</h2>
      <p>Choose a budget to get recommended purchases and place a restocking order</p>
    </div>

    <div class="card budget-card">
      <div class="budget-row">
        <label for="budget-slider" class="budget-label">Budget</label>
        <span class="budget-value">{{ formatCurrency(budget) }}</span>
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
        <span>$0</span>
        <span>$500,000</span>
      </div>
    </div>

    <div v-if="confirmation" class="confirmation">
      <strong>Order {{ confirmation.order_number }} placed.</strong>
      Expected delivery: {{ formatDate(confirmation.expected_delivery) }}.
      <router-link to="/orders">View submitted orders</router-link>
    </div>
    <div v-if="error" class="error">{{ error }}</div>

    <div class="stats-grid">
      <div class="stat-card info">
        <div class="stat-label">Budget</div>
        <div class="stat-value">{{ formatCurrency(recommendation.budget) }}</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-label">Total Cost</div>
        <div class="stat-value">{{ formatCurrency(recommendation.total_cost) }}</div>
      </div>
      <div class="stat-card success">
        <div class="stat-label">Remaining</div>
        <div class="stat-value">{{ formatCurrency(recommendation.remaining_budget) }}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3 class="card-title">Recommended Items ({{ recommendation.items.length }})</h3>
        <button class="place-order-btn" :disabled="!canSubmit" @click="placeOrder">
          {{ submitting ? 'Placing Order...' : 'Place Order' }}
        </button>
      </div>
      <div v-if="loading" class="loading">Loading recommendations...</div>
      <div v-else-if="recommendation.items.length === 0" class="loading">
        No items recommended for this budget.
      </div>
      <div v-else class="table-container">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Name</th>
              <th>Category</th>
              <th class="num">Quantity</th>
              <th class="num">Unit Cost</th>
              <th class="num">Line Total</th>
              <th class="num">Lead Time (days)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in recommendation.items" :key="item.item_sku">
              <td><strong>{{ item.item_sku }}</strong></td>
              <td>{{ item.item_name }}</td>
              <td>{{ item.category }}</td>
              <td class="num">{{ item.quantity.toLocaleString() }}</td>
              <td class="num">{{ formatCurrency(item.unit_cost) }}</td>
              <td class="num"><strong>{{ formatCurrency(item.total_cost) }}</strong></td>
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

const budget = ref(25000)
const recommendation = ref({ budget: 25000, total_cost: 0, remaining_budget: 25000, items: [] })
const loading = ref(false)
const submitting = ref(false)
const error = ref(null)
const confirmation = ref(null)

let debounceTimer = null
let requestId = 0

const canSubmit = computed(() => recommendation.value.items.length > 0 && !submitting.value && !loading.value)

const formatCurrency = (value) => {
  const num = Number(value)
  if (isNaN(num)) return '-'
  return num.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

const formatDate = (dateString) => {
  const date = new Date(`${dateString}T00:00:00`)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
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
    error.value = 'Failed to load recommendations: ' + (err.response?.data?.detail || err.message)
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
    error.value = 'Failed to place order: ' + (typeof detail === 'string' ? detail : err.message)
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
