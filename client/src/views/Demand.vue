<template>
  <div class="demand">
    <div class="page-header">
      <div class="title-with-info">
        <h2>{{ t('demand.title') }}</h2>
        <InfoTip :text="t('demand.description')" />
      </div>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <CollapsibleCard id="demand.forecasts" :title="t('demand.demandForecasts')">
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th><Tooltip :text="t('demand.tips.sku')"><span class="has-tip" tabindex="0">{{ t('demand.table.sku') }}</span></Tooltip></th>
                <th>{{ t('demand.table.itemName') }}</th>
                <th><Tooltip :text="t('demand.tips.forecastedDemand')"><span class="has-tip" tabindex="0">{{ t('demand.table.forecastedDemand') }}</span></Tooltip></th>
                <th><Tooltip :text="t('demand.tips.change')"><span class="has-tip" tabindex="0">{{ t('demand.table.change') }}</span></Tooltip></th>
                <th>{{ t('demand.table.trend') }}</th>
                <th class="col-toggle"><span class="visually-hidden">{{ t('common.showDetails') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="forecast in forecasts" :key="forecast.id">
                <tr>
                  <td><strong>{{ forecast.item_sku }}</strong></td>
                  <td><TruncatedText :text="translateProductName(forecast.item_name)" max-width="280px" /></td>
                  <td><strong>{{ forecast.forecasted_demand }}</strong></td>
                  <td>
                    <span :style="{ color: getChangeColor(forecast) }">
                      {{ getChangePercent(forecast) }}%
                    </span>
                  </td>
                  <td>
                    <span :class="['badge', forecast.trend]">
                      {{ t(`trends.${forecast.trend}`) }}
                    </span>
                  </td>
                  <td class="col-toggle">
                    <ExpandToggle :expanded="isExpanded(forecast.id)" @toggle="toggleRow(forecast.id)" />
                  </td>
                </tr>
                <tr v-if="isExpanded(forecast.id)" class="row-detail">
                  <td colspan="6">
                    <dl class="detail-grid">
                      <div>
                        <dt>{{ t('demand.table.currentDemand') }}</dt>
                        <dd>{{ forecast.current_demand }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('demand.table.period') }}</dt>
                        <dd>{{ translatePeriod(forecast.period) }}</dd>
                      </div>
                    </dl>
                  </td>
                </tr>
              </template>
              <tr v-if="forecasts.length === 0">
                <td colspan="6" class="empty-state">{{ t('demand.noMatches') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </CollapsibleCard>

      <div class="demand-trend-cards">
        <CollapsibleCard
          v-for="group in trendGroups"
          :key="group.trend"
          :id="`demand.trend.${group.trend}`"
          :title="t(group.labelKey)"
          :default-open="false"
          :class="['trend-card', group.cardClass]"
        >
          <template #summary>{{ t('demand.itemsCount', { count: group.items.length }) }}</template>
          <div class="trend-header">
            <div class="trend-icon">{{ group.icon }}</div>
            <div class="trend-count">{{ t('demand.itemsCount', { count: group.items.length }) }}</div>
          </div>
          <div class="trend-items">
            <div v-for="item in group.items.slice(0, 5)" :key="item.id" class="trend-item">
              <span class="item-name"><TruncatedText :text="translateProductName(item.item_name)" max-width="200px" /></span>
              <span :class="['item-change', { neutral: group.trend === 'stable' }]">{{ getChangePercent(item) }}%</span>
            </div>
            <div v-if="group.items.length > 5" class="more-items">
              +{{ group.items.length - 5 }} {{ t('demand.more') }}
            </div>
          </div>
        </CollapsibleCard>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { useExpandableRows } from '../composables/useDisclosure'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import ExpandToggle from '../components/ui/ExpandToggle.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import Tooltip from '../components/ui/Tooltip.vue'
import TruncatedText from '../components/ui/TruncatedText.vue'

export default {
  name: 'Demand',
  components: { CollapsibleCard, ExpandToggle, InfoTip, Tooltip, TruncatedText },
  setup() {
    const { t, translateProductName } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const allForecasts = ref([])
    const { isExpanded, toggle: toggleRow } = useExpandableRows()

    // Use shared filters
    const { selectedCategory } = useFilters()

    // Forecasts carry their own category and have no warehouse dimension
    const forecasts = computed(() => {
      if (selectedCategory.value === 'all') {
        return allForecasts.value
      }

      const category = selectedCategory.value.toLowerCase()
      return allForecasts.value.filter(f => (f.category || '').toLowerCase() === category)
    })

    const loadForecasts = async () => {
      try {
        loading.value = true
        error.value = null
        allForecasts.value = await api.getDemandForecasts()
      } catch (err) {
        error.value = t('demand.loadError', { detail: err.message })
      } finally {
        loading.value = false
      }
    }

    const getForecastsByTrend = (trend) => {
      return forecasts.value.filter(f => f.trend === trend)
    }

    const trendGroups = computed(() => [
      { trend: 'increasing', icon: '↑', labelKey: 'demand.increasingDemand', cardClass: 'increasing-card', items: getForecastsByTrend('increasing') },
      { trend: 'stable', icon: '→', labelKey: 'demand.stableDemand', cardClass: 'stable-card', items: getForecastsByTrend('stable') },
      { trend: 'decreasing', icon: '↓', labelKey: 'demand.decreasingDemand', cardClass: 'decreasing-card', items: getForecastsByTrend('decreasing') }
    ])

    const getChangePercent = (forecast) => {
      const current = Number(forecast.current_demand)
      if (!current) return '0.0'
      const change = ((Number(forecast.forecasted_demand) - current) / current * 100).toFixed(1)
      return Number(change) > 0 ? `+${change}` : change
    }

    const getChangeColor = (forecast) => {
      if (!forecast.current_demand) return '#3b82f6'

      const change = forecast.forecasted_demand - forecast.current_demand
      const changePercent = Math.abs((change / forecast.current_demand) * 100)

      // If change is within ±2%, consider it stable and show blue
      if (changePercent <= 2) {
        return '#3b82f6' // Blue for stable
      }

      if (change > 0) return '#10b981' // Green for increasing
      if (change < 0) return '#ef4444' // Red for decreasing
      return '#3b82f6' // Blue for no change
    }

    const translatePeriod = (period) => {
      // Period values like "Next 3 months", "Q1 2025", "30 days", etc.
      const { currentLocale } = useI18n()
      if (currentLocale.value === 'ja') {
        return period
          .replace(/Next\s+/i, '次の')
          .replace(/\s+months/i, 'か月')
          .replace(/\s+month/i, 'か月')
          .replace(/\s+days/i, '日間')
          .replace(/\s+day/i, '日')
          .replace('Q1', '第1四半期')
          .replace('Q2', '第2四半期')
          .replace('Q3', '第3四半期')
          .replace('Q4', '第4四半期')
      }
      return period
    }

    onMounted(loadForecasts)

    return {
      t,
      loading,
      error,
      forecasts,
      getForecastsByTrend,
      trendGroups,
      isExpanded,
      toggleRow,
      getChangePercent,
      getChangeColor,
      translatePeriod,
      translateProductName
    }
  }
}
</script>

<style scoped>
.demand-trend-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: var(--space-6);
  margin-bottom: var(--space-8);
}

.trend-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: var(--space-6);
}

.increasing-card {
  border-left: 4px solid var(--success);
}

.stable-card {
  border-left: 4px solid var(--accent);
}

.decreasing-card {
  border-left: 4px solid var(--danger);
}

.trend-header {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--border);
}

.trend-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius);
  font-size: 1.75rem;
  font-weight: 700;
  flex-shrink: 0;
}

.increasing-card .trend-icon {
  background: color-mix(in srgb, var(--success) 14%, var(--surface));
  color: var(--success);
}

.stable-card .trend-icon {
  background: color-mix(in srgb, var(--accent) 14%, var(--surface));
  color: var(--accent);
}

.decreasing-card .trend-icon {
  background: color-mix(in srgb, var(--danger) 14%, var(--surface));
  color: var(--danger);
}

.trend-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.trend-count {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text);
  margin-top: var(--space-1);
}

.trend-items {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.trend-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-2) var(--space-3);
  background: var(--bg);
  border-radius: var(--radius);
  transition: background 0.2s;
}

.trend-item:hover {
  background: var(--border);
}

.item-name {
  font-size: 0.875rem;
  color: var(--text);
  font-weight: 500;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-right: var(--space-4);
}

.item-change {
  font-size: 0.813rem;
  font-weight: 700;
  flex-shrink: 0;
}

.increasing-card .item-change {
  color: var(--success);
}

.stable-card .item-change {
  color: var(--accent);
}

.decreasing-card .item-change {
  color: var(--danger);
}

.item-change.neutral {
  color: var(--text-muted);
}

.more-items {
  font-size: 0.813rem;
  color: var(--text-muted);
  font-style: italic;
  text-align: center;
  padding: var(--space-2);
}

.col-toggle {
  width: 44px;
  text-align: right;
}

.empty-state {
  text-align: center;
  padding: var(--space-8);
  color: var(--text-muted);
}
</style>
