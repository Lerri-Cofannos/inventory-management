<template>
  <div class="categories">
    <div class="page-header">
      <h2>{{ t('categoriesPage.title') }}</h2>
      <p>{{ t('categoriesPage.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else-if="insights.length === 0" class="loading">{{ t('categoriesPage.noData') }}</div>
    <div v-else>
      <div class="summary-grid">
        <div class="card summary-card">
          <span class="summary-label">{{ t('categoriesPage.totalStockValue') }}</span>
          <span class="summary-value">{{ formatMoney(totalStockValue) }}</span>
        </div>
        <div class="card summary-card">
          <span class="summary-label">{{ t('categoriesPage.avgHealth') }}</span>
          <span class="summary-value">{{ avgHealth }}</span>
        </div>
        <div class="card summary-card">
          <span class="summary-label">{{ t('categoriesPage.criticalCategories') }}</span>
          <span class="summary-value" :class="{ danger: criticalCount > 0 }">{{ criticalCount }}</span>
        </div>
      </div>

      <div class="card chart-card">
        <h3 class="section-title">{{ t('categoriesPage.chartTitle') }}</h3>
        <svg :viewBox="`0 0 ${chartW} ${chartH}`" class="bar-chart" role="img" :aria-label="t('categoriesPage.chartTitle')">
          <g v-for="(row, i) in chartRows" :key="row.id">
            <text :x="labelW - 8" :y="rowY(i) + 18" text-anchor="end" class="chart-label">{{ translateCategory(row.name) }}</text>
            <rect :x="labelW" :y="rowY(i)" :width="row.stockW" height="14" rx="2" :fill="row.color" />
            <text :x="labelW + row.stockW + 6" :y="rowY(i) + 11" class="chart-value">{{ formatMoney(row.stock) }}</text>
            <rect :x="labelW" :y="rowY(i) + 18" :width="row.revenueW" height="14" rx="2" :fill="row.color" opacity="0.4" />
            <text :x="labelW + row.revenueW + 6" :y="rowY(i) + 29" class="chart-value">{{ formatMoney(row.revenue) }}</text>
          </g>
        </svg>
        <div class="legend">
          <span class="legend-item"><span class="swatch solid"></span>{{ t('categoriesPage.stockValue') }}</span>
          <span class="legend-item"><span class="swatch faded"></span>{{ t('categoriesPage.revenue') }}</span>
        </div>
      </div>

      <div class="category-grid">
        <div
          v-for="ins in insights"
          :key="ins.category.id"
          class="card category-card"
          :style="{ borderLeftColor: ins.category.color }"
          role="button"
          tabindex="0"
          :aria-expanded="expandedId === ins.category.id"
          @click="toggle(ins.category.id)"
          @keydown.enter="toggle(ins.category.id)"
        >
          <div class="card-top">
            <div class="card-heading">
              <h3>{{ translateCategory(ins.category.name) }}</h3>
              <p class="card-desc">{{ ins.category.description }}</p>
              <span class="abc-badge">{{ t('categoriesPage.abcClass', { cls: ins.category.abc_class }) }}</span>
            </div>
            <div class="ring-wrap">
              <svg viewBox="0 0 64 64" class="ring">
                <circle cx="32" cy="32" r="26" fill="none" stroke="var(--border)" stroke-width="6" />
                <circle
                  cx="32" cy="32" r="26" fill="none" stroke-width="6" stroke-linecap="round"
                  :stroke="healthColor(ins.health_status)"
                  :stroke-dasharray="ringCirc"
                  :stroke-dashoffset="ringCirc * (1 - clamp(ins.health_score) / 100)"
                  transform="rotate(-90 32 32)"
                />
                <text x="32" y="37" text-anchor="middle" class="ring-text">{{ ins.health_score }}</text>
              </svg>
              <span :class="['health-label', ins.health_status]">{{ t(`categoriesPage.healthStatus.${ins.health_status}`) }}</span>
            </div>
          </div>

          <div class="kpi-grid">
            <div class="kpi"><span class="kpi-label">{{ t('categoriesPage.items') }}</span><span class="kpi-value">{{ ins.item_count }}</span></div>
            <div class="kpi"><span class="kpi-label">{{ t('categoriesPage.units') }}</span><span class="kpi-value">{{ ins.total_units.toLocaleString() }}</span></div>
            <div class="kpi"><span class="kpi-label">{{ t('categoriesPage.stockValue') }}</span><span class="kpi-value">{{ formatMoney(ins.stock_value) }}</span></div>
            <div class="kpi"><span class="kpi-label">{{ t('categoriesPage.revenue') }}</span><span class="kpi-value">{{ formatMoney(ins.revenue) }}</span></div>
            <div class="kpi">
              <span class="kpi-label">{{ t('categoriesPage.forecastGrowth') }}</span>
              <span :class="['kpi-value', 'growth', growthClass(ins.forecast_growth_pct)]">
                <svg viewBox="0 0 12 12" class="arrow" aria-hidden="true">
                  <path v-if="ins.forecast_growth_pct >= 0" d="M6 2l4 6H2z" fill="currentColor" />
                  <path v-else d="M6 10L2 4h8z" fill="currentColor" />
                </svg>
                {{ Math.abs(ins.forecast_growth_pct).toFixed(1) }}%
              </span>
            </div>
            <div class="kpi"><span class="kpi-label">{{ t('categoriesPage.leadTime') }}</span><span class="kpi-value">{{ t('categoriesPage.days', { n: ins.category.lead_time_days }) }}</span></div>
          </div>

          <div class="tags">
            <span v-for="tag in ins.category.storage_requirements" :key="tag" class="tag">{{ tag }}</span>
            <span class="tag handling">{{ ins.category.handling_class }}</span>
          </div>

          <div class="recs">
            <h4>{{ t('categoriesPage.recommendations') }}</h4>
            <ul v-if="ins.recommendations.length">
              <li v-for="rec in ins.recommendations" :key="rec">{{ rec }}</li>
            </ul>
            <p v-else class="muted">{{ t('categoriesPage.noRecommendations') }}</p>
          </div>

          <div v-if="expandedId === ins.category.id" class="details" @click.stop>
            <dl>
              <dt>{{ t('categoriesPage.preferredSupplier') }}</dt>
              <dd>{{ ins.category.preferred_supplier }}</dd>
              <dt>{{ t('categoriesPage.safetyStock') }}</dt>
              <dd>{{ t('categoriesPage.days', { n: ins.category.safety_stock_days }) }}</dd>
              <dt>{{ t('categoriesPage.targetMargin') }}</dt>
              <dd>{{ ins.category.target_margin_pct }}%</dd>
              <dt>{{ t('categoriesPage.coverage') }}</dt>
              <dd>{{ ins.stock_coverage_ratio.toFixed(2) }}x</dd>
              <dt>{{ t('categoriesPage.lowStockSkus') }}</dt>
              <dd>
                <template v-if="ins.low_stock_skus.length">
                  <span v-for="sku in ins.low_stock_skus" :key="sku" class="tag sku">{{ sku }}</span>
                </template>
                <span v-else class="muted">{{ t('categoriesPage.noLowStock') }}</span>
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency } from '../utils/currency'

const { t, currentCurrency } = useI18n()
const { selectedLocation, getCurrentFilters } = useFilters()

const formatMoney = (amount) => formatCurrency(amount, currentCurrency.value)

const loading = ref(true)
const error = ref(null)
const insights = ref([])
const expandedId = ref(null)

const ringCirc = 2 * Math.PI * 26
const clamp = (n) => Math.max(0, Math.min(100, Number(n) || 0))

const translateCategory = (name) => {
  const map = {
    'Circuit Boards': t('categories.circuitBoards'),
    'Sensors': t('categories.sensors'),
    'Actuators': t('categories.actuators'),
    'Controllers': t('categories.controllers'),
    'Power Supplies': t('categories.powerSupplies')
  }
  return map[name] || name
}

const healthColor = (status) => ({ healthy: '#16a34a', watch: '#ca8a04', critical: '#dc2626' }[status] || '#64748b')
const growthClass = (pct) => (pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat')
const toggle = (id) => { expandedId.value = expandedId.value === id ? null : id }

const totalStockValue = computed(() => insights.value.reduce((s, i) => s + i.stock_value, 0))
const avgHealth = computed(() => {
  if (!insights.value.length) return 0
  return Math.round(insights.value.reduce((s, i) => s + i.health_score, 0) / insights.value.length)
})
const criticalCount = computed(() => insights.value.filter(i => i.health_status === 'critical').length)

const labelW = 130
const barMax = 520
const chartW = labelW + barMax + 120
const rowH = 44
const chartH = computed(() => Math.max(1, insights.value.length) * rowH + 8)
const rowY = (i) => i * rowH + 4

const chartRows = computed(() => {
  const max = Math.max(1, ...insights.value.map(i => Math.max(i.stock_value, i.revenue)))
  return insights.value.map(i => ({
    id: i.category.id,
    name: i.category.name,
    color: i.category.color,
    stock: i.stock_value,
    revenue: i.revenue,
    stockW: (i.stock_value / max) * barMax,
    revenueW: (i.revenue / max) * barMax
  }))
})

const loadData = async () => {
  try {
    loading.value = true
    error.value = null
    const { warehouse } = getCurrentFilters()
    insights.value = await api.getCategoryInsights({ warehouse })
  } catch (err) {
    error.value = t('categoriesPage.loadError', { detail: err.message })
  } finally {
    loading.value = false
  }
}

watch(selectedLocation, loadData)
onMounted(loadData)
</script>

<style scoped>
.page-header { margin-bottom: var(--space-6); }
.page-header h2 { margin-bottom: var(--space-1); }
.page-header p { color: var(--text-muted); font-size: 0.875rem; }

.loading, .error { padding: var(--space-8); text-align: center; color: var(--text-muted); }
.error { color: var(--danger); }

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}
.summary-card { display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-4) var(--space-6); }
.summary-label { font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
.summary-value { font-size: 1.75rem; font-weight: 700; color: var(--text); }
.summary-value.danger { color: var(--danger); }

.chart-card { padding: var(--space-6); margin-bottom: var(--space-6); }
.section-title { font-size: 16px; font-weight: 600; margin: 0 0 var(--space-4); color: var(--text); }
.bar-chart { width: 100%; height: auto; }
.chart-label { font-size: 12px; fill: var(--text); font-weight: 500; }
.chart-value { font-size: 11px; fill: var(--text-muted); }
.legend { display: flex; gap: var(--space-4); margin-top: var(--space-2); font-size: 0.75rem; color: var(--text-muted); }
.legend-item { display: flex; align-items: center; gap: var(--space-1); }
.swatch.solid { background: var(--text); }
.swatch { width: 12px; height: 12px; border-radius: 2px; background: var(--text-muted); }
.swatch.faded { opacity: 0.4; }

.category-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: var(--space-4);
}
.category-card {
  border-left: 4px solid var(--border);
  padding: var(--space-4) var(--space-6);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.category-card:focus-visible { outline: 2px solid var(--accent); }
.card-top { display: flex; justify-content: space-between; gap: var(--space-4); }
.card-heading h3 { margin: 0 0 var(--space-1); font-size: 1rem; }
.card-desc { margin: 0 0 var(--space-2); font-size: 0.813rem; color: var(--text-muted); }
.abc-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.688rem;
  font-weight: 600;
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--text);
}
.ring-wrap { display: flex; flex-direction: column; align-items: center; gap: var(--space-1); flex-shrink: 0; }
.ring { width: 64px; height: 64px; }
.ring-text { font-size: 18px; font-weight: 700; fill: var(--text); }
.health-label { font-size: 0.688rem; font-weight: 600; }
.health-label.healthy { color: var(--success); }
.health-label.watch { color: var(--warning); }
.health-label.critical { color: var(--danger); }

.kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-3); }
.kpi { display: flex; flex-direction: column; gap: 2px; }
.kpi-label { font-size: 0.688rem; color: var(--text-muted); font-weight: 600; }
.kpi-value { font-size: 0.938rem; font-weight: 600; color: var(--text); }
.growth { display: flex; align-items: center; gap: var(--space-1); }
.growth.up { color: var(--success); }
.growth.down { color: var(--danger); }
.arrow { width: 10px; height: 10px; }

.tags { display: flex; flex-wrap: wrap; gap: var(--space-1); }
.tag {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.688rem;
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--text-muted);
}
.tag.handling { color: var(--info); border-color: color-mix(in srgb, var(--info) 35%, var(--surface)); }
.tag.sku { margin-right: var(--space-1); color: var(--danger); }

.recs h4 { margin: 0 0 var(--space-1); font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.03em; }
.recs ul { margin: 0; padding-left: 1.1rem; font-size: 0.813rem; color: var(--text); }
.recs li { margin-bottom: 2px; }
.muted { color: var(--text-muted); font-size: 0.813rem; margin: 0; }

.details { border-top: 1px solid var(--border); padding-top: var(--space-3); cursor: default; }
.details dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: var(--space-2) var(--space-4); font-size: 0.813rem; }
.details dt { color: var(--text-muted); font-weight: 600; }
.details dd { margin: 0; color: var(--text); }

@media (max-width: 900px) {
  .summary-grid { grid-template-columns: 1fr; }
}
</style>
