<template>
  <div class="restocking">
    <div class="page-header">
      <div class="title-with-info">
        <h2>{{ t('restockingPage.title') }}</h2>
        <InfoTip :text="t('restockingPage.description')" />
      </div>
    </div>

    <CollapsibleCard id="restocking.budget" :title="t('restockingPage.budget')" class="budget-card">
      <template #summary>{{ t('restockingPage.budgetSummary', { amount: formatMoney(budget) }) }}</template>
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
    </CollapsibleCard>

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

    <CollapsibleCard id="restocking.recommended" :title="t('restockingPage.recommendedItems', { count: recommendation.items.length })">
      <template #summary>{{ t(recommendation.items.length === 1 ? 'restockingPage.itemsSummaryOne' : 'restockingPage.itemsSummary', { count: recommendation.items.length, cost: formatMoney(recommendation.total_cost) }) }}</template>
      <template #actions>
        <button class="place-order-btn" :disabled="!canSubmit" @click="placeOrder">
          {{ submitting ? t('restockingPage.placingOrder') : t('restockingPage.placeOrder') }}
        </button>
      </template>
      <div v-if="loading" class="loading">{{ t('restockingPage.loadingRecommendations') }}</div>
      <div v-else-if="recommendation.items.length === 0" class="loading">
        {{ t('restockingPage.noItems') }}
      </div>
      <div v-else :class="['table-container', { 'is-loading': rowsPager.loading }]">
        <table>
          <thead>
            <tr>
              <th class="nowrap"><Tooltip :text="t('restockingPage.tips.sku')"><span class="has-tip">{{ t('restockingPage.table.sku') }}</span></Tooltip></th>
              <th>{{ t('restockingPage.table.name') }}</th>
              <th class="num">{{ t('restockingPage.table.quantity') }}</th>
              <th class="num">{{ t('restockingPage.table.lineTotal') }}</th>
              <th><span class="visually-hidden">{{ t('common.details') }}</span></th>
            </tr>
          </thead>
          <tbody>
            <template v-for="item in rowsPage.items.value" :key="item.item_sku">
              <tr>
                <td class="nowrap"><strong>{{ item.item_sku }}</strong></td>
                <td><TruncatedText :text="translateProductName(item.item_name)" max-width="320px" /></td>
                <td class="num">{{ item.quantity.toLocaleString() }}</td>
                <td class="num"><strong>{{ formatMoney(item.total_cost) }}</strong></td>
                <td class="toggle-cell">
                  <ExpandToggle :expanded="isExpanded(item.item_sku)" @toggle="toggleRow(item.item_sku)" />
                </td>
              </tr>
              <tr v-if="isExpanded(item.item_sku)" class="row-detail">
                <td colspan="5">
                  <dl class="detail-grid">
                    <div>
                      <dt>{{ t('restockingPage.table.category') }}</dt>
                      <dd>{{ translateCategory(item.category) }}</dd>
                    </div>
                    <div>
                      <dt>{{ t('restockingPage.table.unitCost') }}</dt>
                      <dd>{{ formatMoney(item.unit_cost) }}</dd>
                    </div>
                    <div>
                      <dt><Tooltip :text="t('restockingPage.tips.leadTime')"><span class="has-tip">{{ t('restockingPage.table.leadTime') }}</span></Tooltip></dt>
                      <dd>{{ item.lead_time_days }}</dd>
                    </div>
                  </dl>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <Pagination v-if="!loading && recommendation.items.length > 0" :pager="rowsPager" />
    </CollapsibleCard>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { formatCurrency } from '../pure/currency'
import { translateCategoryName } from '../pure/labels'
import { formatLocaleDate } from '../pure/dates'
import { buildRestockPayload, canSubmitRestock, errorDetail, parseMoneyNumber } from '../pure/forms'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import Tooltip from '../components/ui/Tooltip.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import TruncatedText from '../components/ui/TruncatedText.vue'
import ExpandToggle from '../components/ui/ExpandToggle.vue'
import Pagination from '../components/ui/Pagination.vue'
import { usePagination } from '../composables/usePagination'
import { useExpandableRows } from '../composables/useDisclosure'

const { t, currentCurrency, currentLocale, translateProductName } = useI18n()

const { isExpanded, toggle: toggleRow } = useExpandableRows()

const budget = ref(25000)
const recommendation = ref({ budget: 25000, total_cost: 0, remaining_budget: 25000, items: [] })
const loading = ref(false)
const submitting = ref(false)
const error = ref(null)
const confirmation = ref(null)

const rowsPage = usePagination(({ page, pageSize }) => api.getRestockRecommendations(budget.value, { page, pageSize }))
const rowsPager = rowsPage.pager

let debounceTimer = null
let requestId = 0

const canSubmit = computed(() => canSubmitRestock({ itemCount: recommendation.value.items.length, submitting: submitting.value, loading: loading.value, confirmation: confirmation.value }))

const translateCategory = (category) => translateCategoryName(category, t)

const formatMoney = (value) => {
  const num = parseMoneyNumber(value)
  if (num === null) {return '-'}
  return formatCurrency(num, currentCurrency.value)
}

const formatDate = (dateString) =>
  formatLocaleDate(dateString, currentLocale.value, { year: 'numeric', month: 'short', day: 'numeric' }, true)

const loadRecommendations = async () => {
  const current = ++requestId
  loading.value = true
  error.value = null
  try {
    rowsPage.page.value = 1
    const [data] = await Promise.all([api.getRestockRecommendations(budget.value), rowsPage.load()])
    if (current !== requestId) {return}
    recommendation.value = data
  } catch (err) {
    if (current !== requestId) {return}
    error.value = t('restockingPage.errors.loadRecommendations', { detail: err.response?.data?.detail || err.message })
  } finally {
    if (current === requestId) {loading.value = false}
  }
}

const placeOrder = async () => {
  if (!canSubmit.value) {return}
  submitting.value = true
  error.value = null
  confirmation.value = null
  try {
    confirmation.value = await api.placeRestockOrder(buildRestockPayload(budget.value, recommendation.value.items))
  } catch (err) {
    error.value = t('restockingPage.errors.placeOrder', { detail: errorDetail(err, err.message) })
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

.toggle-cell {
  width: 1%;
  white-space: nowrap;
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
