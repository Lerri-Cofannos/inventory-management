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
      <div class="stats-grid-finance">
        <div class="stat-card revenue-card">
          <div class="stat-label">{{ t('finance.totalRevenue') }}</div>
          <div class="stat-value">{{ formatCurrency(revenueMetrics.totalRevenue) }}</div>
          <div class="stat-change positive">
            <span class="change-icon">↑</span>
            {{ t('finance.fromOrders', { count: revenueMetrics.orderCount }) }}
          </div>
        </div>
        <div class="stat-card cost-card">
          <div class="stat-label title-with-info">
            {{ t('finance.totalCosts') }}
            <InfoTip :text="t('finance.costBreakdown')" />
          </div>
          <div class="stat-value">{{ formatCurrency(totalCosts) }}</div>
        </div>
        <div class="stat-card profit-card">
          <div class="stat-label">{{ t('finance.netProfit') }}</div>
          <div class="stat-value">{{ formatCurrency(netProfit) }}</div>
          <div class="stat-meta">{{ profitMargin }}% {{ t('finance.margin') }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label title-with-info">
            {{ t('finance.avgOrderValue') }}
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

      <div class="two-column-grid">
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
          <template #summary>{{ t('finance.transactions.summary', { count: recentTransactions.length }) }}</template>
          <div class="transactions-table-container">
            <table class="transactions-table">
              <thead>
                <tr>
                  <th>{{ t('finance.transactions.id') }}</th>
                  <th>{{ t('finance.transactions.description') }}</th>
                  <th>{{ t('finance.transactions.vendor') }}</th>
                  <th>{{ t('finance.transactions.date') }}</th>
                  <th class="text-right">{{ t('finance.transactions.amount') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="recentTransactions.length === 0" class="empty-row">
                  <td colspan="5">{{ t('finance.transactions.empty') }}</td>
                </tr>
                <tr
                  v-for="transaction in recentTransactions"
                  :key="transaction.id"
                  class="clickable-row"
                  @click="handleTransactionClick(transaction)"
                >
                  <td class="transaction-id">{{ transaction.id.toString().padStart(3, '0') }}</td>
                  <td class="transaction-description"><TruncatedText :text="transaction.description" max-width="180px" /></td>
                  <td class="transaction-vendor"><TruncatedText :text="transaction.vendor" max-width="140px" /></td>
                  <td class="transaction-date">{{ formatDateShort(transaction.date) }}</td>
                  <td class="transaction-amount text-right">{{ formatCurrency(transaction.amount) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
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
import { ref, onMounted, computed } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency as formatCurrencyUtil, formatCurrencyWithDecimals, convertAmount } from '../utils/currency'
import CostDetailModal from '../components/CostDetailModal.vue'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import Tooltip from '../components/ui/Tooltip.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import TruncatedText from '../components/ui/TruncatedText.vue'
import FloatingTip from '../components/ui/FloatingTip.vue'

export default {
  name: 'Spending',
  components: {
    CostDetailModal,
    CollapsibleCard,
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
      if (selectedPeriod.value === 'all') {
        return allMonthlySpending.value
      }

      // Extract month name from YYYY-MM format
      const monthMap = {
        '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
        '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug',
        '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec'
      }
      const selectedMonth = monthMap[selectedPeriod.value.split('-')[1]]
      return allMonthlySpending.value.filter(m => m.month === selectedMonth)
    })

    const categorySpending = computed(() => {
      return allCategorySpending.value
    })

    const matchesSelectedPeriod = (dateString) => {
      if (selectedPeriod.value === 'all') return true
      return typeof dateString === 'string' && dateString.slice(0, 7) === selectedPeriod.value
    }

    const recentTransactions = computed(() => {
      if (selectedPeriod.value === 'all') {
        return allTransactions.value
      }
      // Filter transactions by selected month
      return allTransactions.value.filter(t => matchesSelectedPeriod(t.date))
    })

    const summary = computed(() => {
      // Recalculate summary based on filteredMonthlySpending (not the chart data)
      if (filteredMonthlySpending.value.length === 0) {
        return summaryData.value
      }

      const totals = filteredMonthlySpending.value.reduce((acc, month) => ({
        procurement: acc.procurement + month.procurement,
        operational: acc.operational + month.operational,
        labor: acc.labor + month.labor,
        overhead: acc.overhead + month.overhead
      }), { procurement: 0, operational: 0, labor: 0, overhead: 0 })

      return {
        total_procurement_cost: totals.procurement,
        total_operational_cost: totals.operational,
        total_labor_cost: totals.labor,
        total_overhead: totals.overhead,
        procurement_change: summaryData.value.procurement_change || 0,
        operational_change: summaryData.value.operational_change || 0,
        labor_change: summaryData.value.labor_change || 0,
        overhead_change: summaryData.value.overhead_change || 0
      }
    })

    // Filtered orders based on selected period
    const filteredOrders = computed(() => {
      if (selectedPeriod.value === 'all') {
        return allOrders.value
      }

      // Filter orders by selected month
      return allOrders.value.filter(order => matchesSelectedPeriod(order.order_date))
    })

    // Revenue metrics from filtered orders
    const revenueMetrics = computed(() => {
      const totalRevenue = filteredOrders.value.reduce((sum, order) => sum + (order.total_value || 0), 0)
      const orderCount = filteredOrders.value.length
      const avgOrderValue = orderCount > 0 ? totalRevenue / orderCount : 0

      return {
        totalRevenue,
        orderCount,
        avgOrderValue
      }
    })

    // Total costs from summary
    const totalCosts = computed(() => {
      return summary.value.total_procurement_cost +
             summary.value.total_operational_cost +
             summary.value.total_labor_cost +
             summary.value.total_overhead
    })

    // Net profit
    const netProfit = computed(() => {
      return revenueMetrics.value.totalRevenue - totalCosts.value
    })

    // Profit margin percentage
    const profitMargin = computed(() => {
      if (revenueMetrics.value.totalRevenue === 0) return 0
      return ((netProfit.value / revenueMetrics.value.totalRevenue) * 100).toFixed(1)
    })

    // Monthly revenue data for chart
    const monthlyRevenue = computed(() => {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

      // Initialize all months
      const revenueByMonth = monthNames.map(month => ({
        month,
        revenue: 0,
        costs: 0
      }))

      // Calculate revenue from orders
      allOrders.value.forEach(order => {
        const orderDate = parseLocalDate(order.order_date)
        if (!orderDate) return
        const monthIndex = orderDate.getMonth()
        if (monthIndex >= 0 && monthIndex < 12) {
          revenueByMonth[monthIndex].revenue += order.total_value || 0
        }
      })

      // Add costs from spending data
      allMonthlySpending.value.forEach(spending => {
        const monthIndex = monthNames.indexOf(spending.month)
        if (monthIndex >= 0) {
          revenueByMonth[monthIndex].costs = spending.procurement + spending.operational + spending.labor + spending.overhead
        }
      })

      return revenueByMonth
    })

    // Max value for chart scaling
    const revenueScale = computed(() => {
      const values = monthlyRevenue.value.flatMap(m => [m.revenue, m.costs])
      return niceCeil(Math.max(0, ...values))
    })

    const costFlowScale = computed(() => {
      return niceCeil(Math.max(0, ...monthlySpending.value.map(getStackedTotal)))
    })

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
          api.getOrders()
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
      return currentCurrency.value === 'JPY' ? '¥' : '$'
    })

    const tooltip = (label, value) => {
      return t('finance.tooltip', { label, amount: formatCurrency(value) })
    }

    const formatCompact = (usdAmount) => {
      const amount = convertAmount(usdAmount, currentCurrency.value)
      if (Math.abs(amount) >= 1000000) return `${currencySymbol.value}${(amount / 1000000).toFixed(1)}M`
      if (Math.abs(amount) >= 1000) return `${currencySymbol.value}${Math.round(amount / 1000)}K`
      return `${currencySymbol.value}${Math.round(amount)}`
    }

    function niceCeil(value) {
      if (!(value > 0)) return 0
      const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
      const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      const step = steps.find(s => s * magnitude >= value)
      return step * magnitude
    }

    function getAxisTicks(scale) {
      return [4, 3, 2, 1, 0].map(step => ({ key: step, value: (scale * step) / 4 }))
    }

    function getStackedTotal(month) {
      return month.procurement + month.operational + month.labor + month.overhead
    }

    const getBarHeight = (value) => {
      if (costFlowScale.value === 0) return 0
      return (value / costFlowScale.value) * 100
    }

    const getRevenueBarHeight = (value) => {
      if (revenueScale.value === 0) return 0
      return (value / revenueScale.value) * 100
    }

    // Parses YYYY-MM-DD as a local date and datetimes without offset as local time
    function parseLocalDate(dateString) {
      if (typeof dateString !== 'string') return null
      const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString)
      const date = dateOnly
        ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
        : new Date(dateString)
      return isNaN(date.getTime()) ? null : date
    }

    const formatDateShort = (dateString) => {
      const date = parseLocalDate(dateString)
      if (!date) return '-'
      const month = (date.getMonth() + 1).toString().padStart(2, '0')
      const day = date.getDate().toString().padStart(2, '0')
      const year = date.getFullYear().toString().slice(-2)
      return `${month}/${day}/${year}`
    }

    const translateMonth = (month) => {
      const monthMap = {
        'Jan': t('months.jan'),
        'Feb': t('months.feb'),
        'Mar': t('months.mar'),
        'Apr': t('months.apr'),
        'May': t('months.may'),
        'Jun': t('months.jun'),
        'Jul': t('months.jul'),
        'Aug': t('months.aug'),
        'Sep': t('months.sep'),
        'Oct': t('months.oct'),
        'Nov': t('months.nov'),
        'Dec': t('months.dec')
      }
      return monthMap[month] || month
    }

    const translateCategory = (category) => {
      // First try spending categories
      const spendingCategoryMap = {
        'Raw Materials': t('spendingCategories.rawMaterials'),
        'Components': t('spendingCategories.components'),
        'Equipment': t('spendingCategories.equipment'),
        'Consumables': t('spendingCategories.consumables')
      }

      // Then try product categories
      const productCategoryMap = {
        'Circuit Boards': t('categories.circuitBoards'),
        'Sensors': t('categories.sensors'),
        'Actuators': t('categories.actuators'),
        'Controllers': t('categories.controllers'),
        'Power Supplies': t('categories.powerSupplies')
      }

      return spendingCategoryMap[category] || productCategoryMap[category] || category
    }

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
      if (!tip.value.visible) return
      tip.value = { ...tip.value, x: event.clientX, y: event.clientY }
    }

    const hideTip = () => {
      tip.value = { ...tip.value, visible: false }
    }

    const costFlowSummary = computed(() => {
      if (monthlySpending.value.length === 0) return ''
      const peak = monthlySpending.value.reduce((best, m) => getStackedTotal(m) > getStackedTotal(best) ? m : best)
      return t('finance.monthlyCostFlow.summary', { month: translateMonth(peak.month), amount: formatCurrency(getStackedTotal(peak)) })
    })

    const categorySummary = computed(() => {
      if (categorySpending.value.length === 0) return ''
      const top = categorySpending.value.reduce((best, c) => c.amount > best.amount ? c : best)
      return t('finance.categorySpending.summary', { category: translateCategory(top.category), amount: formatCurrency(top.amount) })
    })

    onMounted(loadData)

    return {
      t,
      loading,
      error,
      monthlySpending,
      categorySpending,
      recentTransactions,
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
.stat-change {
  margin-top: var(--space-3);
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.stat-change.positive {
  color: var(--success);
}

.stat-change.negative {
  color: var(--danger);
}

.change-icon {
  font-weight: 700;
  font-size: 1rem;
}

.chart-card {
  margin-bottom: 1.75rem;
}

.chart-legend {
  display: flex;
  gap: var(--space-6);
  font-size: 0.875rem;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-muted);
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}

.legend-dot.procurement { background: var(--accent); }
.legend-dot.operational { background: var(--accent); }
.legend-dot.labor { background: var(--success); }
.legend-dot.overhead { background: var(--warning); }
.legend-dot.revenue-color { background: var(--text); }
.legend-dot.cost-color { background: var(--danger); }

.stats-grid-finance {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--space-6);
  margin-bottom: var(--space-8);
}

.revenue-card {
  border-left: 4px solid var(--text);
}

.cost-card {
  border-left: 4px solid var(--danger);
}

.profit-card {
  border-left: 4px solid var(--accent);
}

.stat-meta {
  margin-top: var(--space-2);
  font-size: 0.813rem;
  color: var(--text-muted);
}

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
.bar-segment.operational { background: var(--accent); }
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

.two-column-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
  gap: 1.75rem;
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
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

.transactions-table th.text-right {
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

.text-right {
  text-align: right;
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
