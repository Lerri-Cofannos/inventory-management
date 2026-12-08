<template>
  <div class="reports">
    <div class="page-header">
      <div class="title-with-info">
        <h2>{{ t('reports.title') }}</h2>
        <InfoTip :text="t('reports.description')" />
      </div>
    </div>

    <div v-if="loading" class="loading">{{ t('reports.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div v-if="!hasData" class="empty-state">{{ t('reports.noData') }}</div>

      <template v-else>
        <!-- Quarterly Performance -->
        <CollapsibleCard id="reports.quarterly" :title="t('reports.quarterly.title')">
          <div :class="['table-container', { 'is-loading': quarterlyPager.loading }]">
            <table class="reports-table">
              <thead>
                <tr>
                  <th>{{ t('reports.quarterly.quarter') }}</th>
                  <th class="num">{{ t('reports.quarterly.totalOrders') }}</th>
                  <th class="num">{{ t('reports.quarterly.totalRevenue') }}</th>
                  <th class="num"><Tooltip :text="t('reports.tips.avgOrderValue')"><span class="has-tip" tabindex="0">{{ t('reports.quarterly.avgOrderValue') }}</span></Tooltip></th>
                  <th class="num"><Tooltip :text="t('reports.tips.fulfillmentRate')"><span class="has-tip" tabindex="0">{{ t('reports.quarterly.fulfillmentRate') }}</span></Tooltip></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="q in quarterlyRows" :key="q.quarter">
                  <td class="nowrap"><strong>{{ formatQuarter(q.quarter) }}</strong></td>
                  <td class="num">{{ toNumber(q.total_orders) }}</td>
                  <td class="num">{{ formatAmount(q.total_revenue) }}</td>
                  <td class="num">{{ formatAmount(q.avg_order_value) }}</td>
                  <td class="num">
                    <span :class="getFulfillmentClass(q.fulfillment_rate)">
                      {{ formatFulfillment(q.fulfillment_rate) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <Pagination :pager="quarterlyPager" />
        </CollapsibleCard>

        <!-- Monthly Trends Chart -->
        <CollapsibleCard id="reports.monthlyTrend" :title="t('reports.monthlyTrend.title')" :default-open="false">
          <template #summary>{{ peakMonthSummary }}</template>
          <div class="chart-container">
            <div class="bar-chart">
              <div class="y-axis">
                <span v-for="tick in revenueTicks" :key="tick.key">{{ formatCompact(tick.value) }}</span>
              </div>
              <div class="chart-area">
                <div v-for="month in monthlyData" :key="month.month" class="bar-wrapper">
                  <div class="bar-container">
                    <div
                      class="bar"
                      :style="{ height: getBarHeight(month.revenue) + 'px' }"
                      @mouseenter="showBarTip($event, month)"
                      @mousemove="moveBarTip($event)"
                      @mouseleave="hideBarTip"
                    ></div>
                  </div>
                  <div class="bar-label">
                    <span>{{ shortMonth(month.month) }}</span>
                    <span class="bar-year">{{ monthYear(month.month) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <FloatingTip :visible="barTip.visible" :x="barTip.x" :y="barTip.y">
            <strong>{{ barTip.label }}</strong>
            <div>{{ t('reports.monthOverMonth.revenue') }}: {{ barTip.revenue }}</div>
            <div>{{ t('reports.monthOverMonth.orders') }}: {{ barTip.orders }}</div>
          </FloatingTip>
        </CollapsibleCard>

        <!-- Month-over-Month Comparison -->
        <CollapsibleCard id="reports.monthOverMonth" :title="t('reports.monthOverMonth.title')" :default-open="false">
          <template #summary>{{ t('reports.summary.monthsCount', { count: monthlyData.length }) }}</template>
          <div :class="['table-container', { 'is-loading': monthlyPager.loading }]">
            <table class="reports-table">
              <thead>
                <tr>
                  <th>{{ t('reports.monthOverMonth.month') }}</th>
                  <th class="num">{{ t('reports.monthOverMonth.orders') }}</th>
                  <th class="num">{{ t('reports.monthOverMonth.revenue') }}</th>
                  <th class="num">{{ t('reports.monthOverMonth.change') }}</th>
                  <th class="num"><Tooltip :text="t('reports.tips.growthRate')"><span class="has-tip" tabindex="0">{{ t('reports.monthOverMonth.growthRate') }}</span></Tooltip></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="month in monthlyRows" :key="month.month">
                  <td class="nowrap"><strong>{{ formatMonth(month.month) }}</strong></td>
                  <td class="num">{{ toNumber(month.order_count) }}</td>
                  <td class="num">{{ formatAmount(month.revenue) }}</td>
                  <td class="num">
                    <span v-if="previousMonth(month)" :class="getChangeClass(month.revenue, previousMonth(month).revenue)">
                      {{ getChangeValue(month.revenue, previousMonth(month).revenue) }}
                    </span>
                    <span v-else>-</span>
                  </td>
                  <td class="num">
                    <span v-if="previousMonth(month)" :class="getChangeClass(month.revenue, previousMonth(month).revenue)">
                      {{ getGrowthRate(month.revenue, previousMonth(month).revenue) }}
                    </span>
                    <span v-else>-</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <Pagination :pager="monthlyPager" />
        </CollapsibleCard>
      </template>

      <!-- Summary Stats -->
      <CollapsibleCard id="reports.stats" :title="t('reports.stats.title')">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">{{ t('reports.stats.totalRevenueYTD') }}</div>
            <div class="stat-value">{{ formatAmountWhole(totalRevenue) }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">{{ t('reports.stats.avgMonthlyRevenue') }}</div>
            <div class="stat-value">{{ formatAmountWhole(avgMonthlyRevenue) }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">{{ t('reports.stats.totalOrdersYTD') }}</div>
            <div class="stat-value">{{ totalOrders }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">{{ t('reports.stats.bestQuarter') }}</div>
            <div class="stat-value">{{ bestQuarter }}</div>
          </div>
        </div>
      </CollapsibleCard>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency, convertAmount } from '../pure/currency'
import {
  changeClass,
  findMaxBy,
  formatChange,
  formatFulfillment as formatFulfillmentRate,
  formatGrowthRate,
  formatMonthLabel,
  formatQuarterLabel,
  fulfillmentClass,
  maxField,
  parseMonthString,
  previousItem,
  sumField,
  toNumber
} from '../pure/reports'
import { scaleToPixels, niceCeil, getAxisTicks } from '../pure/charts'
import { formatCompactAmount, currencySymbol as symbolFor } from '../pure/spending'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import FloatingTip from '../components/ui/FloatingTip.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import Tooltip from '../components/ui/Tooltip.vue'
import Pagination from '../components/ui/Pagination.vue'
import { usePagination } from '../composables/usePagination'

const monthYear = (monthStr) => {
  const parsed = parseMonthString(monthStr)
  return parsed ? parsed.year : ''
}

export default {
  name: 'Reports',
  components: { CollapsibleCard, FloatingTip, InfoTip, Tooltip, Pagination },
  setup() {
    const { t, currentCurrency } = useI18n()

    const { selectedPeriod, selectedLocation, selectedCategory, selectedStatus, getCurrentFilters } = useFilters()

    const loading = ref(true)
    const error = ref(null)
    const quarterlyData = ref([])
    const monthlyData = ref([])
    let latestRequestId = 0

    const quarterlyPage = usePagination(({ page, pageSize }) => api.getQuarterlyReports(getCurrentFilters(), { page, pageSize }))
    const monthlyPage = usePagination(({ page, pageSize }) => api.getMonthlyTrends(getCurrentFilters(), { page, pageSize }))
    const quarterlyRows = quarterlyPage.items
    const monthlyRows = monthlyPage.items
    const quarterlyPager = quarterlyPage.pager
    const monthlyPager = monthlyPage.pager

    const previousMonth = (month) => previousItem(monthlyData.value, month, 'month')

    const loadData = async () => {
      const requestId = ++latestRequestId
      loading.value = true
      error.value = null
      try {
        const filters = getCurrentFilters()
        // Fetch quarterly and monthly data in parallel
        quarterlyPage.page.value = 1
        monthlyPage.page.value = 1
        const [quarterly, monthly] = await Promise.all([
          api.getQuarterlyReports(filters),
          api.getMonthlyTrends(filters),
          quarterlyPage.load(),
          monthlyPage.load()
        ])
        if (requestId !== latestRequestId) {return}
        quarterlyData.value = Array.isArray(quarterly) ? quarterly : []
        monthlyData.value = Array.isArray(monthly) ? monthly : []
      } catch (err) {
        if (requestId !== latestRequestId) {return}
        error.value = t('reports.loadError', { message: err.message })
      } finally {
        if (requestId === latestRequestId) {
          loading.value = false
        }
      }
    }

    watch([selectedPeriod, selectedLocation, selectedCategory, selectedStatus], () => {
      loadData()
    })

    const hasData = computed(() => quarterlyData.value.length > 0 || monthlyData.value.length > 0)

    // Calculate total revenue
    const totalRevenue = computed(() => {
      return sumField(monthlyData.value, 'revenue')
    })

    // Calculate average monthly revenue
    const avgMonthlyRevenue = computed(() => {
      if (monthlyData.value.length === 0) {return 0}
      return totalRevenue.value / monthlyData.value.length
    })

    // Calculate total orders
    const totalOrders = computed(() => {
      return sumField(monthlyData.value, 'order_count')
    })

    // Find best quarter
    const bestQuarter = computed(() => {
      const best = findMaxBy(quarterlyData.value, 'total_revenue')
      return best ? formatQuarter(best.quarter) : '-'
    })

    const maxMonthlyRevenue = computed(() => {
      return maxField(monthlyData.value, 'revenue')
    })

    // Amounts are stored in USD and converted to the active currency
    const formatAmount = (value) => {
      return formatCurrency(toNumber(value), currentCurrency.value)
    }

    const formatAmountWhole = (value) => {
      return formatCurrency(toNumber(value), currentCurrency.value)
    }

    // Convert "Q1-2025" to a localized label
    const formatQuarter = (quarter) => formatQuarterLabel(quarter, t)

    // Convert YYYY-MM to readable format
    const formatMonth = (monthStr) => formatMonthLabel(monthStr, t)

    const revenueScale = computed(() => niceCeil(maxMonthlyRevenue.value))
    const revenueTicks = computed(() => getAxisTicks(revenueScale.value))

    const getBarHeight = (revenue) => scaleToPixels(toNumber(revenue), revenueScale.value, 200)

    const formatCompact = (usdAmount) => {
      return formatCompactAmount(convertAmount(usdAmount, currentCurrency.value), symbolFor(currentCurrency.value))
    }

    const shortMonth = (monthStr) => {
      const parsed = parseMonthString(monthStr)
      return parsed ? t(`months.${parsed.monthKey}`) : '-'
    }


    const formatFulfillment = formatFulfillmentRate

    const getFulfillmentClass = fulfillmentClass

    const getChangeValue = (current, previous) => formatChange(current, previous, formatAmount)

    const getChangeClass = changeClass

    const getGrowthRate = (current, previous) => formatGrowthRate(current, previous, t('reports.notApplicable'))

    const barTip = ref({ visible: false, x: 0, y: 0, label: '', revenue: '', orders: 0 })

    const showBarTip = (event, month) => {
      barTip.value = {
        visible: true,
        x: event.clientX,
        y: event.clientY,
        label: formatMonth(month.month),
        revenue: formatAmount(month.revenue),
        orders: toNumber(month.order_count)
      }
    }

    const moveBarTip = (event) => {
      barTip.value = { ...barTip.value, x: event.clientX, y: event.clientY }
    }

    const hideBarTip = () => {
      barTip.value = { ...barTip.value, visible: false }
    }

    const peakMonthSummary = computed(() => {
      const peak = findMaxBy(monthlyData.value, 'revenue')
      if (!peak) {return ''}
      return t('reports.summary.peakMonth', { month: formatMonth(peak.month), amount: formatAmountWhole(peak.revenue) })
    })

    onMounted(() => {
      loadData()
    })

    return {
      t,
      loading,
      error,
      quarterlyData,
      monthlyData,
      quarterlyRows,
      monthlyRows,
      quarterlyPager,
      monthlyPager,
      previousMonth,
      hasData,
      totalRevenue,
      avgMonthlyRevenue,
      totalOrders,
      bestQuarter,
      toNumber,
      formatAmount,
      formatAmountWhole,
      formatQuarter,
      formatMonth,
      getBarHeight,
      revenueTicks,
      formatCompact,
      shortMonth,
      monthYear,
      barTip,
      showBarTip,
      moveBarTip,
      hideBarTip,
      peakMonthSummary,
      formatFulfillment,
      getFulfillmentClass,
      getChangeValue,
      getChangeClass,
      getGrowthRate
    }
  }
}
</script>

<style scoped>
.reports {
  padding: 0;
}

.card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: var(--space-6);
  margin-bottom: var(--space-6);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.card-header {
  margin-bottom: var(--space-6);
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
  margin: 0;
}

.reports-table {
  width: 100%;
  border-collapse: collapse;
}

.reports-table th {
  height: 44px;
  padding: 0 var(--space-3);
  text-align: left;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border);
}

.reports-table td {
  height: 44px;
  padding: 0 var(--space-3);
  border-bottom: 1px solid var(--border);
}

.reports-table tr:hover {
  background: var(--bg);
}

.chart-container {
  padding: var(--space-8) var(--space-4);
  min-height: 300px;
}

.bar-chart {
  display: flex;
  gap: var(--space-4);
}

.y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 200px;
  padding-right: var(--space-3);
  font-size: 0.75rem;
  line-height: 1;
  color: var(--text-muted);
  border-right: 1px solid var(--border);
  white-space: nowrap;
}

.chart-area {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-around;
  gap: var(--space-2);
}

.bar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  min-width: 0;
  max-width: 80px;
}

.bar-container {
  height: 200px;
  display: flex;
  align-items: flex-end;
  width: 100%;
}

.bar {
  width: 100%;
  background: var(--accent);
  border-radius: 4px 4px 0 0;
  transition: opacity 0.2s;
  cursor: pointer;
}

.bar:hover {
  opacity: 0.8;
}

.bar-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: var(--space-2);
  height: 2.25rem;
  font-size: 0.75rem;
  line-height: 1.125rem;
  color: var(--text-muted);
  white-space: nowrap;
}

.bar-year {
  font-size: 0.6875rem;
}

.num {
  text-align: right !important;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.nowrap {
  white-space: nowrap;
}

.badge {
  padding: var(--space-1) var(--space-3);
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
}

.badge.success {
  background: color-mix(in srgb, var(--success) 14%, var(--surface));
  color: var(--success);
}

.badge.warning {
  background: color-mix(in srgb, var(--warning) 14%, var(--surface));
  color: var(--warning);
}

.badge.danger {
  background: color-mix(in srgb, var(--danger) 14%, var(--surface));
  color: var(--danger);
}

.positive-change {
  color: var(--success);
  font-weight: 600;
}

.negative-change {
  color: var(--danger);
  font-weight: 600;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
}

.empty-state {
  background: var(--surface);
  border-radius: var(--radius);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  text-align: center;
  padding: 3rem;
  margin-bottom: var(--space-6);
  color: var(--text-muted);
}

.error {
  background: color-mix(in srgb, var(--danger) 14%, var(--surface));
  color: var(--danger);
  padding: var(--space-4);
  border-radius: var(--radius);
  margin: var(--space-4) 0;
}
</style>
