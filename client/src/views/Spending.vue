<template>
  <div class="spending">
    <div class="page-header">
      <div class="title-with-info">
        <h2>{{ t('finance.title') }}</h2>
        <InfoTip :text="t('finance.description')" />
      </div>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <!-- Revenue & Financial KPIs -->
      <div class="stats-grid finance-stats">
        <div class="stat-card">
          <div class="stat-label-row">
            <span class="stat-label">{{ t('finance.totalRevenue') }}</span>
            <InfoTip :text="t('finance.fromOrders', { count: revenueMetrics.orderCount })" />
          </div>
          <div class="stat-value">{{ formatCurrency(revenueMetrics.totalRevenue) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label-row">
            <span class="stat-label">{{ t('finance.totalCosts') }}</span>
            <InfoTip :text="t('finance.costBreakdown')" />
          </div>
          <div class="stat-value">{{ formatCurrency(totalCosts) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label-row">
            <span class="stat-label">{{ t('finance.netProfit') }}</span>
            <InfoTip :text="`${profitMargin}% ${t('finance.margin')}`" />
          </div>
          <div class="stat-value">{{ formatCurrency(netProfit) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label-row">
            <span class="stat-label">{{ t('finance.avgOrderValue') }}</span>
            <InfoTip :text="t('finance.perOrderRevenue')" />
          </div>
          <div class="stat-value">{{ formatCurrency(revenueMetrics.avgOrderValue) }}</div>
        </div>
      </div>

      <!-- Monthly Revenue vs Cost Chart -->
      <CollapsibleCard id="finance.revenueVsCosts" class="chart-card" :title="t('finance.revenueVsCosts.title')">
        <template #actions>
          <div class="chart-legend">
            <span class="legend-item"><span class="legend-dot revenue-color"></span>{{ t('finance.revenueVsCosts.revenue') }}</span>
            <span class="legend-item"><span class="legend-dot cost-color"></span>{{ t('finance.revenueVsCosts.costs') }}</span>
          </div>
        </template>
        <div class="chart-container">
          <div class="bar-chart">
            <div class="y-axis">
              <span v-for="tick in revenueTicks" :key="tick.key">{{ formatCompact(tick.value) }}</span>
            </div>
            <div class="chart-area">
              <div v-for="month in monthlyRevenue" :key="month.month" class="bar-group-revenue">
                <div class="bar-plot">
                  <div class="revenue-bars">
                    <div class="revenue-bar" :style="{ height: getRevenueBarHeight(month.revenue) + '%' }" @mouseenter="showTip($event, tooltip(t('finance.revenueVsCosts.revenue'), month.revenue))" @mousemove="moveTip" @mouseleave="hideTip"></div>
                    <div class="cost-bar" :style="{ height: getRevenueBarHeight(month.costs) + '%' }" @mouseenter="showTip($event, tooltip(t('finance.revenueVsCosts.costs'), month.costs))" @mousemove="moveTip" @mouseleave="hideTip"></div>
                  </div>
                </div>
                <span class="bar-label">{{ translateMonth(month.month) }}</span>
              </div>
            </div>
          </div>
        </div>
      </CollapsibleCard>

      <!-- Monthly Cost Flow Chart -->
      <CollapsibleCard id="finance.monthlyCostFlow" class="chart-card" :title="t('finance.monthlyCostFlow.title')" :default-open="false">
        <template #summary>{{ costFlowSummary }}</template>
        <template #actions>
          <div class="chart-legend">
            <span class="legend-item"><span class="legend-dot procurement"></span>{{ t('finance.monthlyCostFlow.procurement') }}</span>
            <span class="legend-item"><span class="legend-dot operational"></span>{{ t('finance.monthlyCostFlow.operational') }}</span>
            <span class="legend-item"><span class="legend-dot labor"></span>{{ t('finance.monthlyCostFlow.labor') }}</span>
            <span class="legend-item"><span class="legend-dot overhead"></span>{{ t('finance.monthlyCostFlow.overhead') }}</span>
          </div>
        </template>
        <div class="chart-container">
          <div class="bar-chart">
            <div class="y-axis">
              <span v-for="tick in costFlowTicks" :key="tick.key">{{ formatCompact(tick.value) }}</span>
            </div>
            <div class="chart-area">
              <div v-for="month in monthlySpending" :key="month.month" class="bar-group">
                <div class="bar-plot">
                  <div class="stacked-bar" @click="showCostDetail(month)">
                    <div class="bar-segment procurement" :style="{ height: getBarHeight(month.procurement) + '%' }" @mouseenter="showTip($event, tooltip(t('finance.monthlyCostFlow.procurement'), month.procurement))" @mousemove="moveTip" @mouseleave="hideTip"></div>
                    <div class="bar-segment operational" :style="{ height: getBarHeight(month.operational) + '%' }" @mouseenter="showTip($event, tooltip(t('finance.monthlyCostFlow.operational'), month.operational))" @mousemove="moveTip" @mouseleave="hideTip"></div>
                    <div class="bar-segment labor" :style="{ height: getBarHeight(month.labor) + '%' }" @mouseenter="showTip($event, tooltip(t('finance.monthlyCostFlow.labor'), month.labor))" @mousemove="moveTip" @mouseleave="hideTip"></div>
                    <div class="bar-segment overhead" :style="{ height: getBarHeight(month.overhead) + '%' }" @mouseenter="showTip($event, tooltip(t('finance.monthlyCostFlow.overhead'), month.overhead))" @mousemove="moveTip" @mouseleave="hideTip"></div>
                  </div>
                </div>
                <span class="bar-label">{{ translateMonth(month.month) }}</span>
              </div>
            </div>
          </div>
        </div>
      </CollapsibleCard>

      <div class="lower-cards">
        <!-- Category Spending Breakdown -->
        <CollapsibleCard id="finance.categorySpending" :title="t('finance.categorySpending.title')" :default-open="false">
          <template #summary>{{ categorySummary }}</template>
          <div class="category-list">
            <div v-for="category in categorySpending" :key="category.category" class="category-item">
              <div class="category-info">
                <div class="category-name">{{ translateCategory(category.category) }}</div>
                <div class="category-amount">{{ formatCurrency(category.amount) }}</div>
              </div>
              <div class="category-bar-container">
                <div class="category-bar" :style="{ width: category.percentage + '%' }"></div>
              </div>
              <div class="category-meta">
                <span class="percentage">{{ category.percentage }}% {{ t('finance.categorySpending.ofTotal') }}</span>
                <span class="change" :class="{ positive: category.change > 0, negative: category.change < 0 }">
                  {{ category.change > 0 ? '+' : '' }}{{ category.change }}%
                </span>
              </div>
            </div>
          </div>
        </CollapsibleCard>

        <!-- Recent Transactions -->
        <CollapsibleCard id="finance.transactions" class="transactions-card" :title="t('finance.transactions.title')" :default-open="false">
          <template #summary>{{ t('finance.transactions.summary', { count: transactionsPager.total }) }}</template>
          <div :class="['transactions-table-container', { 'is-loading': transactionsPager.loading }]">
            <table class="transactions-table">
              <thead>
                <tr>
                  <th>{{ t('finance.transactions.id') }}</th>
                  <th>{{ t('finance.transactions.description') }}</th>
                  <th class="col-vendor">{{ t('finance.transactions.vendor') }}</th>
                  <th>{{ t('finance.transactions.date') }}</th>
                  <th class="num">{{ t('finance.transactions.amount') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="transactionsPager.total === 0 && !transactionsPager.loading" class="empty-row">
                  <td colspan="5">{{ t('finance.transactions.empty') }}</td>
                </tr>
                <tr
                  v-for="transaction in transactionRows"
                  :key="transaction.id"
                  class="clickable-row"
                  @click="handleTransactionClick(transaction)"
                >
                  <td class="transaction-id nowrap">{{ transaction.id.toString().padStart(3, '0') }}</td>
                  <td class="transaction-description"><TruncatedText :text="transaction.description" max-width="260px" /></td>
                  <td class="transaction-vendor col-vendor"><TruncatedText :text="transaction.vendor" max-width="180px" /></td>
                  <td class="transaction-date nowrap">{{ formatDateShort(transaction.date) }}</td>
                  <td class="transaction-amount num">{{ formatCurrency(transaction.amount) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <Pagination :pager="transactionsPager" />
        </CollapsibleCard>
      </div>
    </div>

    <FloatingTip :visible="tip.visible" :x="tip.x" :y="tip.y">{{ tip.text }}</FloatingTip>

    <CostDetailModal
      :is-open="showCostModal"
      :cost-data="selectedCostData"
      @close="showCostModal = false"
    />

    <Teleport to="body">
      <Transition name="modal">
        <div v-if="selectedTransaction" class="modal-overlay" @click="closeTransactionDetail">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3 class="modal-title">{{ t('finance.transactions.detailTitle') }}</h3>
              <Tooltip :text="t('costDetail.close')">
                <button class="close-button" :aria-label="t('costDetail.close')" @click="closeTransactionDetail">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                  </svg>
                </button>
              </Tooltip>
            </div>

            <div class="modal-body">
              <dl class="detail-list">
                <div class="detail-row">
                  <dt>{{ t('finance.transactions.id') }}</dt>
                  <dd class="transaction-id">{{ selectedTransaction.id }}</dd>
                </div>
                <div class="detail-row">
                  <dt>{{ t('finance.transactions.description') }}</dt>
                  <dd>{{ selectedTransaction.description }}</dd>
                </div>
                <div class="detail-row">
                  <dt>{{ t('finance.transactions.vendor') }}</dt>
                  <dd>{{ selectedTransaction.vendor }}</dd>
                </div>
                <div class="detail-row">
                  <dt>{{ t('finance.transactions.date') }}</dt>
                  <dd>{{ formatDateShort(selectedTransaction.date) }}</dd>
                </div>
                <div class="detail-row">
                  <dt>{{ t('finance.transactions.amount') }}</dt>
                  <dd class="detail-amount">{{ formatCurrencyDetail(selectedTransaction.amount) }}</dd>
                </div>
              </dl>
            </div>

            <div class="modal-footer">
              <button class="btn-secondary" @click="closeTransactionDetail">{{ t('costDetail.close') }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script>
import { ref, onMounted, computed, watch } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency as formatCurrencyUtil, formatCurrencyWithDecimals, convertAmount } from '../pure/currency'
import {
  buildMonthlyRevenue,
  computeProfitMargin,
  computeRevenueMetrics,
  currencySymbol as symbolFor,
  filterByPeriod,
  filterMonthlyByPeriod,
  findPeakMonth,
  findTopCategory,
  formatCompactAmount,
  getStackedTotal,
  maxRevenueValue,
  maxStackedTotal,
  summarizeSpending,
  totalCostsOf
} from '../pure/spending'
import { getAxisTicks, niceCeil, scaleToPercent } from '../pure/charts'
import { formatDateShort as formatShortDate } from '../pure/dates'
import { translateMonthName, translateSpendingCategory } from '../pure/labels'
import CostDetailModal from '../components/CostDetailModal.vue'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import Pagination from '../components/ui/Pagination.vue'
import { usePagination, useLocalPagination } from '../composables/usePagination'
import Tooltip from '../components/ui/Tooltip.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import TruncatedText from '../components/ui/TruncatedText.vue'
import FloatingTip from '../components/ui/FloatingTip.vue'

export default {
  name: 'Spending',
  components: {
    CostDetailModal,
    CollapsibleCard,
    Pagination,
    Tooltip,
    InfoTip,
    TruncatedText,
    FloatingTip
  },
  setup() {
    const { t, currentCurrency } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const allMonthlySpending = ref([])
    const allCategorySpending = ref([])
    const allTransactions = ref([])
    const summaryData = ref({})
    const allOrders = ref([])

    // Modal state
    const showCostModal = ref(false)
    const selectedCostData = ref(null)
    const selectedTransaction = ref(null)

    // Use shared filters
    const { selectedPeriod, getCurrentFilters } = useFilters()

    // Monthly spending chart always shows all months (not filtered)
    const monthlySpending = computed(() => {
      return allMonthlySpending.value
    })

    // Filtered monthly spending for summary calculations only
    const filteredMonthlySpending = computed(() => {
      return filterMonthlyByPeriod(allMonthlySpending.value, selectedPeriod.value)
    })

    const categorySpending = computed(() => {
      return allCategorySpending.value
    })

    const recentTransactions = computed(() => {
      return filterByPeriod(allTransactions.value, 'date', selectedPeriod.value)
    })

    const summary = computed(() => {
      // Recalculate summary based on filteredMonthlySpending (not the chart data)
      return summarizeSpending(filteredMonthlySpending.value, summaryData.value)
    })

    // Filtered orders based on selected period
    const filteredOrders = computed(() => {
      return filterByPeriod(allOrders.value, 'order_date', selectedPeriod.value)
    })

    // Revenue metrics from filtered orders
    const revenueMetrics = computed(() => {
      return computeRevenueMetrics(filteredOrders.value)
    })

    // Total costs from summary
    const totalCosts = computed(() => {
      return totalCostsOf(summary.value)
    })

    // Net profit
    const netProfit = computed(() => {
      return revenueMetrics.value.totalRevenue - totalCosts.value
    })

    // Profit margin percentage
    const profitMargin = computed(() => {
      return computeProfitMargin(revenueMetrics.value.totalRevenue, netProfit.value)
    })

    // Monthly revenue data for chart
    const monthlyRevenue = computed(() => {
      return buildMonthlyRevenue(allOrders.value, allMonthlySpending.value)
    })

    // Max value for chart scaling
    const revenueScale = computed(() => {
      return niceCeil(maxRevenueValue(monthlyRevenue.value))
    })

    const costFlowScale = computed(() => {
      return niceCeil(maxStackedTotal(monthlySpending.value))
    })

    const periodActive = computed(() => selectedPeriod.value !== 'all')
    const serverTransactions = usePagination(({ page, pageSize }) => api.getTransactions({ page, pageSize }))
    const localTransactions = useLocalPagination(recentTransactions)
    watch(selectedPeriod, () => localTransactions.reset())
    const transactionRows = computed(() => (periodActive.value ? localTransactions.pagedItems.value : serverTransactions.items.value))
    const transactionsPager = computed(() => (periodActive.value ? localTransactions.pager : serverTransactions.pager))

    const revenueTicks = computed(() => getAxisTicks(revenueScale.value))

    const costFlowTicks = computed(() => getAxisTicks(costFlowScale.value))

    const loadData = async () => {
      try {
        loading.value = true
        error.value = null
        const [summaryRes, monthlyRes, categoryRes, transactionsRes, ordersRes] = await Promise.all([
          api.getSpendingSummary(),
          api.getMonthlySpending(),
          api.getCategorySpending(),
          api.getTransactions(),
          api.getOrders(),
          serverTransactions.load()
        ])

        summaryData.value = summaryRes
        allMonthlySpending.value = monthlyRes
        allCategorySpending.value = categoryRes
        allTransactions.value = transactionsRes
        allOrders.value = ordersRes
      } catch (err) {
        error.value = t('finance.loadError', { detail: err.message })
      } finally {
        loading.value = false
      }
    }

    const formatCurrency = (value) => {
      return formatCurrencyUtil(value, currentCurrency.value)
    }

    const formatCurrencyDetail = (value) => {
      return formatCurrencyWithDecimals(value, currentCurrency.value, 2)
    }

    const currencySymbol = computed(() => {
      return symbolFor(currentCurrency.value)
    })

    const tooltip = (label, value) => {
      return t('finance.tooltip', { label, amount: formatCurrency(value) })
    }

    const formatCompact = (usdAmount) => {
      return formatCompactAmount(convertAmount(usdAmount, currentCurrency.value), currencySymbol.value)
    }

    const getBarHeight = (value) => scaleToPercent(value, costFlowScale.value)

    const getRevenueBarHeight = (value) => scaleToPercent(value, revenueScale.value)

    const formatDateShort = formatShortDate

    const translateMonth = (month) => translateMonthName(month, t)

    const translateCategory = (category) => translateSpendingCategory(category, t)

    const handleTransactionClick = (transaction) => {
      selectedTransaction.value = transaction
    }

    const closeTransactionDetail = () => {
      selectedTransaction.value = null
    }

    const showCostDetail = (monthData) => {
      selectedCostData.value = monthData
      showCostModal.value = true
    }

    const tip = ref({ visible: false, x: 0, y: 0, text: '' })

    const showTip = (event, text) => {
      tip.value = { visible: true, x: event.clientX, y: event.clientY, text }
    }

    const moveTip = (event) => {
      if (!tip.value.visible) {return}
      tip.value = { ...tip.value, x: event.clientX, y: event.clientY }
    }

    const hideTip = () => {
      tip.value = { ...tip.value, visible: false }
    }

    const costFlowSummary = computed(() => {
      const peak = findPeakMonth(monthlySpending.value)
      if (!peak) {return ''}
      return t('finance.monthlyCostFlow.summary', { month: translateMonth(peak.month), amount: formatCurrency(getStackedTotal(peak)) })
    })

    const categorySummary = computed(() => {
      const top = findTopCategory(categorySpending.value)
      if (!top) {return ''}
      return t('finance.categorySpending.summary', { category: translateCategory(top.category), amount: formatCurrency(top.amount) })
    })

    onMounted(loadData)

    return {
      t,
      loading,
      error,
      monthlySpending,
      categorySpending,
      transactionRows,
      transactionsPager,
      revenueMetrics,
      totalCosts,
      netProfit,
      profitMargin,
      monthlyRevenue,
      revenueTicks,
      costFlowTicks,
      formatCurrency,
      formatCurrencyDetail,
      formatCompact,
      tooltip,
      tip,
      showTip,
      moveTip,
      hideTip,
      costFlowSummary,
      categorySummary,
      getBarHeight,
      getRevenueBarHeight,
      formatDateShort,
      translateMonth,
      translateCategory,
      handleTransactionClick,
      closeTransactionDetail,
      selectedTransaction,
      showCostModal,
      selectedCostData,
      showCostDetail
    }
  }
}
</script>

<style scoped>
.finance-stats {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

@media (max-width: 1100px) {
  .finance-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.stat-label-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 20px;
  min-width: 0;
}

.stat-label-row :deep(.info-tip),
.stat-label-row :deep(button) {
  flex: none;
  line-height: 1;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.nowrap {
  white-space: nowrap;
}

.chart-card {
  margin-bottom: 1.75rem;
}

.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-6);
  font-size: 0.875rem;
}

.legend-item {
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-muted);
}

.legend-dot {
  flex: none;
  width: 12px;
  height: 12px;
  border-radius: 3px;
}

.legend-dot.procurement { background: var(--accent); }
.legend-dot.operational { background: var(--text); }
.legend-dot.labor { background: var(--success); }
.legend-dot.overhead { background: var(--warning); }
.legend-dot.revenue-color { background: var(--text); }
.legend-dot.cost-color { background: var(--danger); }

.bar-group-revenue {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  height: 100%;
}

.revenue-bars {
  width: 100%;
  max-width: 80px;
  display: flex;
  gap: 6px;
  justify-content: center;
  align-items: flex-end;
  height: 100%;
}

.revenue-bar, .cost-bar {
  width: 50%;
  max-width: 30px;
  border-radius: var(--radius) 6px 0 0;
  transition: all 0.3s ease;
  cursor: pointer;
  min-height: 4px;
}

.revenue-bar {
  background: var(--text);
}

.cost-bar {
  background: var(--danger);
}

.revenue-bar:hover, .cost-bar:hover {
  opacity: 0.8;
  transform: scaleY(1.05);
}

.chart-container {
  padding: var(--space-6) 0;
}

.bar-chart {
  display: flex;
  gap: var(--space-6);
  height: 350px;
}

.y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-right: 1rem;
  padding-bottom: calc(var(--space-2) + 1.25rem);
  font-size: 0.75rem;
  color: var(--text-muted);
  border-right: 1px solid var(--border);
  white-space: nowrap;
}

.chart-area {
  flex: 1;
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  gap: var(--space-2);
}

.bar-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  height: 100%;
}

.bar-plot {
  display: flex;
  justify-content: center;
  width: 100%;
  flex: 1;
  min-height: 0;
}

.stacked-bar {
  width: 100%;
  max-width: 60px;
  display: flex;
  flex-direction: column-reverse;
  align-items: stretch;
  height: 100%;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.stacked-bar:hover {
  opacity: 0.85;
}

.bar-segment {
  width: 100%;
  transition: all 0.3s ease;
  cursor: pointer;
  display: block;
}

.bar-segment:first-child {
  border-radius: 0 0 6px 6px;
}

.bar-segment:last-child {
  border-radius: var(--radius) 6px 0 0;
}

.bar-segment.procurement { background: var(--accent); }
.bar-segment.operational { background: var(--text); }
.bar-segment.labor { background: var(--success); }
.bar-segment.overhead { background: var(--warning); }

.bar-segment:hover {
  opacity: 0.8;
}

.bar-label {
  margin-top: var(--space-2);
  height: 1.25rem;
  line-height: 1.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
}

.lower-cards {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.category-list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-6);
}

@media (max-width: 1279px) {
  .category-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 699px) {
  .category-list {
    grid-template-columns: minmax(0, 1fr);
  }
}

.category-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.category-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-name {
  font-weight: 600;
  color: var(--text);
}

.category-amount {
  font-weight: 700;
  color: var(--accent);
  font-size: 1.125rem;
}

.category-bar-container {
  width: 100%;
  height: 8px;
  background: var(--border);
  border-radius: 4px;
  overflow: hidden;
}

.category-bar {
  height: 100%;
  background: linear-gradient(90deg, var(--accent) 0%, var(--accent) 100%);
  border-radius: 4px;
  transition: width 0.6s ease;
}

.category-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.813rem;
}

.percentage {
  color: var(--text-muted);
}

.change {
  font-weight: 600;
}

.change.positive {
  color: var(--success);
}

.change.negative {
  color: var(--danger);
}

.transactions-card {
  display: flex;
  flex-direction: column;
}

.transactions-table-container {
  overflow-y: auto;
  max-height: 400px;
}

.transactions-table {
  width: 100%;
  border-collapse: collapse;
}

.transactions-table thead {
  position: sticky;
  top: 0;
  background: var(--surface);
  z-index: 1;
}

.transactions-table th {
  text-align: left;
  height: 44px;
  padding: 0 var(--space-3);
  font-weight: 600;
  color: var(--text-muted);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 1px solid var(--border);
}

.transactions-table th.num {
  text-align: right;
}

.transactions-table td {
  height: 44px;
  padding: 0 var(--space-3);
  border-bottom: 1px solid var(--border);
  font-size: 0.875rem;
}

.transactions-table tbody tr {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.transactions-table tbody tr:hover {
  background: var(--bg);
}

.transactions-table tbody tr.clickable-row:hover {
  background: color-mix(in srgb, var(--accent) 8%, var(--surface));
}

.transactions-table tbody tr.empty-row {
  cursor: default;
}

.transactions-table tbody tr.empty-row:hover {
  background: none;
}

.transactions-table tbody tr.empty-row td {
  text-align: center;
  color: var(--text-muted);
  font-size: 0.875rem;
}

.transaction-id {
  color: var(--text-muted);
  font-weight: 500;
  font-family: 'Monaco', 'Courier New', monospace;
  font-size: 0.813rem;
}

.transaction-description {
  color: var(--text);
  font-weight: 500;
}

@media (max-width: 900px) {
  .col-vendor {
    display: none;
  }
}

.transaction-vendor {
  color: var(--text-muted);
}

.transaction-date {
  color: var(--text-muted);
  font-size: 0.813rem;
}

.transaction-amount {
  font-weight: 700;
  color: var(--text);
}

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

.detail-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--border);
}

.detail-row dt {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-muted);
}

.detail-row dd {
  margin: 0;
  font-size: 0.875rem;
  color: var(--text);
  text-align: right;
}

.detail-row dd.detail-amount {
  font-size: 1.125rem;
  font-weight: 700;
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
