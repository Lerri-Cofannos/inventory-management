<template>
  <div class="reports">
    <div class="page-header">
      <h2>{{ t('reports.title') }}</h2>
      <p>{{ t('reports.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('reports.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div v-if="!hasData" class="empty-state">{{ t('reports.noData') }}</div>

      <template v-else>
        <!-- Quarterly Performance -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">{{ t('reports.quarterly.title') }}</h3>
          </div>
          <div class="table-container">
            <table class="reports-table">
              <thead>
                <tr>
                  <th>{{ t('reports.quarterly.quarter') }}</th>
                  <th>{{ t('reports.quarterly.totalOrders') }}</th>
                  <th>{{ t('reports.quarterly.totalRevenue') }}</th>
                  <th>{{ t('reports.quarterly.avgOrderValue') }}</th>
                  <th>{{ t('reports.quarterly.fulfillmentRate') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="q in quarterlyData" :key="q.quarter">
                  <td><strong>{{ formatQuarter(q.quarter) }}</strong></td>
                  <td>{{ toNumber(q.total_orders) }}</td>
                  <td>{{ formatAmount(q.total_revenue) }}</td>
                  <td>{{ formatAmount(q.avg_order_value) }}</td>
                  <td>
                    <span :class="getFulfillmentClass(q.fulfillment_rate)">
                      {{ formatFulfillment(q.fulfillment_rate) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Monthly Trends Chart -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">{{ t('reports.monthlyTrend.title') }}</h3>
          </div>
          <div class="chart-container">
            <div class="bar-chart">
              <div v-for="month in monthlyData" :key="month.month" class="bar-wrapper">
                <div class="bar-container">
                  <div
                    class="bar"
                    :style="{ height: getBarHeight(month.revenue) + 'px' }"
                    :title="formatAmountWhole(month.revenue)"
                  ></div>
                </div>
                <div class="bar-label">{{ formatMonth(month.month) }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Month-over-Month Comparison -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">{{ t('reports.monthOverMonth.title') }}</h3>
          </div>
          <div class="table-container">
            <table class="reports-table">
              <thead>
                <tr>
                  <th>{{ t('reports.monthOverMonth.month') }}</th>
                  <th>{{ t('reports.monthOverMonth.orders') }}</th>
                  <th>{{ t('reports.monthOverMonth.revenue') }}</th>
                  <th>{{ t('reports.monthOverMonth.change') }}</th>
                  <th>{{ t('reports.monthOverMonth.growthRate') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(month, index) in monthlyData" :key="month.month">
                  <td><strong>{{ formatMonth(month.month) }}</strong></td>
                  <td>{{ toNumber(month.order_count) }}</td>
                  <td>{{ formatAmount(month.revenue) }}</td>
                  <td>
                    <span v-if="index > 0" :class="getChangeClass(month.revenue, monthlyData[index - 1].revenue)">
                      {{ getChangeValue(month.revenue, monthlyData[index - 1].revenue) }}
                    </span>
                    <span v-else>-</span>
                  </td>
                  <td>
                    <span v-if="index > 0" :class="getChangeClass(month.revenue, monthlyData[index - 1].revenue)">
                      {{ getGrowthRate(month.revenue, monthlyData[index - 1].revenue) }}
                    </span>
                    <span v-else>-</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <!-- Summary Stats -->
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
    </div>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency, formatCurrencyWithDecimals } from '../utils/currency'

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

const toNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const toRate = (value) => {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

export default {
  name: 'Reports',
  setup() {
    const { t, currentCurrency } = useI18n()

    const { selectedPeriod, selectedLocation, selectedCategory, selectedStatus, getCurrentFilters } = useFilters()

    const loading = ref(true)
    const error = ref(null)
    const quarterlyData = ref([])
    const monthlyData = ref([])
    let latestRequestId = 0

    const loadData = async () => {
      const requestId = ++latestRequestId
      loading.value = true
      error.value = null
      try {
        const filters = getCurrentFilters()
        // Fetch quarterly and monthly data in parallel
        const [quarterly, monthly] = await Promise.all([
          api.getQuarterlyReports(filters),
          api.getMonthlyTrends(filters)
        ])
        if (requestId !== latestRequestId) return
        quarterlyData.value = Array.isArray(quarterly) ? quarterly : []
        monthlyData.value = Array.isArray(monthly) ? monthly : []
      } catch (err) {
        if (requestId !== latestRequestId) return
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
      return monthlyData.value.reduce((sum, month) => sum + toNumber(month.revenue), 0)
    })

    // Calculate average monthly revenue
    const avgMonthlyRevenue = computed(() => {
      if (monthlyData.value.length === 0) return 0
      return totalRevenue.value / monthlyData.value.length
    })

    // Calculate total orders
    const totalOrders = computed(() => {
      return monthlyData.value.reduce((sum, month) => sum + toNumber(month.order_count), 0)
    })

    // Find best quarter
    const bestQuarter = computed(() => {
      let best = null
      for (const quarter of quarterlyData.value) {
        if (best === null || toNumber(quarter.total_revenue) > toNumber(best.total_revenue)) {
          best = quarter
        }
      }
      return best ? formatQuarter(best.quarter) : '-'
    })

    const maxMonthlyRevenue = computed(() => {
      return monthlyData.value.reduce((max, month) => Math.max(max, toNumber(month.revenue)), 0)
    })

    // Amounts are stored in USD and converted to the active currency
    const formatAmount = (value) => {
      return formatCurrencyWithDecimals(toNumber(value), currentCurrency.value, 2)
    }

    const formatAmountWhole = (value) => {
      return formatCurrency(toNumber(value), currentCurrency.value)
    }

    // Convert "Q1-2025" to a localized label
    const formatQuarter = (quarter) => {
      const match = /^Q([1-4])-(\d{4})$/.exec(String(quarter ?? ''))
      if (!match) return '-'
      return t('reports.quarterLabel', { quarter: match[1], year: match[2] })
    }

    // Convert YYYY-MM to readable format
    const formatMonth = (monthStr) => {
      const match = /^(\d{4})-(\d{2})$/.exec(String(monthStr ?? ''))
      const monthIndex = match ? Number(match[2]) - 1 : -1
      if (!match || monthIndex < 0 || monthIndex > 11) return '-'
      return t('reports.monthLabel', { month: t(`months.${MONTH_KEYS[monthIndex]}`), year: match[1] })
    }

    // Calculate bar height (max height 200px)
    const getBarHeight = (revenue) => {
      if (maxMonthlyRevenue.value <= 0) {
        return 0
      }
      return (toNumber(revenue) / maxMonthlyRevenue.value) * 200
    }

    const formatFulfillment = (rate) => {
      const value = toRate(rate)
      return value === null ? '-' : `${value.toFixed(1)}%`
    }

    const getFulfillmentClass = (rate) => {
      const value = toRate(rate)
      if (value === null) {
        return 'badge'
      } else if (value >= 90) {
        return 'badge success'
      } else if (value >= 75) {
        return 'badge warning'
      } else {
        return 'badge danger'
      }
    }

    const getChangeValue = (current, previous) => {
      const change = toNumber(current) - toNumber(previous)
      if (change === 0) {
        return formatAmount(0)
      }
      const sign = change > 0 ? '+' : '-'
      return sign + formatAmount(Math.abs(change))
    }

    const getChangeClass = (current, previous) => {
      const change = toNumber(current) - toNumber(previous)
      if (change > 0) {
        return 'positive-change'
      } else if (change < 0) {
        return 'negative-change'
      } else {
        return ''
      }
    }

    const getGrowthRate = (current, previous) => {
      const base = toNumber(previous)
      if (base === 0) {
        return t('reports.notApplicable')
      }

      const rate = ((toNumber(current) - base) / base) * 100
      const sign = rate > 0 ? '+' : ''

      return sign + rate.toFixed(1) + '%'
    }

    onMounted(() => {
      loadData()
    })

    return {
      t,
      loading,
      error,
      quarterlyData,
      monthlyData,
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
  align-items: flex-end;
  justify-content: space-around;
  height: 250px;
  gap: var(--space-2);
}

.bar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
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
  background: linear-gradient(to top, var(--accent), var(--accent));
  border-radius: 4px 4px 0 0;
  transition: all 0.3s;
  cursor: pointer;
}

.bar:hover {
  background: linear-gradient(to top, var(--accent), var(--accent));
}

.bar-label {
  margin-top: var(--space-2);
  font-size: 0.75rem;
  color: var(--text-muted);
  text-align: center;
  transform: rotate(-45deg);
  white-space: nowrap;
  margin-top: var(--space-6);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: var(--space-4);
  margin-top: var(--space-6);
}

.stat-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: var(--space-6);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.stat-label {
  font-size: 0.875rem;
  color: var(--text-muted);
  margin-bottom: var(--space-2);
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: var(--text);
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
