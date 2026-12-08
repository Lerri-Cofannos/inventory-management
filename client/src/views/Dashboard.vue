<template>
  <div class="dashboard">
    <div class="page-header">
      <h2>{{ t('dashboard.title') }}</h2>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <!-- Key Performance Indicators -->
      <div class="kpi-section">
        <h3 class="section-title">
          <button
            type="button"
            class="kpi-toggle"
            :aria-expanded="kpiOpen"
            aria-controls="dashboard-kpi-body"
            @click="toggleKpi"
          >
            <svg class="kpi-chevron" :class="{ open: kpiOpen }" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            {{ t('dashboard.kpi.title') }}
          </button>
        </h3>
        <div v-show="kpiOpen" id="dashboard-kpi-body" class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t('dashboard.kpi.inventoryTurnover') }}</span>
              <InfoTip :text="`${t('dashboard.kpi.goal')}: 4.5 (-6.67%)`" />
            </div>
            <div class="kpi-value">4.2</div>
            <div class="kpi-progress-bar">
              <div class="kpi-progress" style="width: 93.33%"></div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t('dashboard.kpi.ordersFulfilled') }}</span>
              <InfoTip :text="`${t('dashboard.kpi.goal')}: ${ordersData.goal} (${calculatePercentage(ordersData.fulfilled, ordersData.goal)}%)`" />
            </div>
            <div class="kpi-value">{{ ordersData.fulfilled }}</div>
            <div class="kpi-progress-bar">
              <div class="kpi-progress" :style="{ width: calculatePercentage(ordersData.fulfilled, ordersData.goal) + '%' }"></div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t('dashboard.kpi.orderFillRate') }}</span>
              <InfoTip :text="`${t('dashboard.kpi.goal')}: 95% (${fillRate - 95 > 0 ? '+' : ''}${(fillRate - 95).toFixed(2)}%)`" />
            </div>
            <div class="kpi-value">{{ fillRate }}%</div>
            <div class="kpi-progress-bar">
              <div class="kpi-progress success" :style="{ width: (fillRate / 95 * 100) + '%' }"></div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t(selectedPeriod === 'all' ? 'dashboard.kpi.revenueYTD' : 'dashboard.kpi.revenueMTD') }}</span>
              <InfoTip :text="`${t('dashboard.kpi.goal')}: ${formatCurrency(revenueGoal, selectedCurrency)} (${summary.total_orders_value > revenueGoal ? '+' : ''}${((summary.total_orders_value / revenueGoal - 1) * 100).toFixed(1)}%)`" />
            </div>
            <div class="kpi-value">{{ formatCurrency(Math.round(summary.total_orders_value), selectedCurrency) }}</div>
            <div class="kpi-progress-bar">
              <div class="kpi-progress" :style="{ width: Math.min((summary.total_orders_value / revenueGoal * 100), 100) + '%' }"></div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t('dashboard.kpi.avgProcessingTime') }}</span>
              <InfoTip :text="`${t('dashboard.kpi.goal')}: 3.0 (-6.67%)`" />
            </div>
            <div class="kpi-value">2.8</div>
            <div class="kpi-progress-bar">
              <div class="kpi-progress success" style="width: 93.33%"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Summary Section -->
      <div class="summary-section">
        <h3 class="section-title">{{ t('dashboard.summary.title') }}</h3>
      </div>

      <!-- Charts Grid -->
      <div class="charts-grid">
        <!-- Order Health Dashboard -->
        <CollapsibleCard id="dashboard.orderHealth" class="chart-card" :title="t('dashboard.orderHealth.title')">
          <div class="chart-content">
            <div class="order-health-container">
              <!-- Left: Donut Chart -->
              <div class="order-health-chart">
                <svg viewBox="0 0 200 200" class="donut-svg-compact">
                  <circle cx="100" cy="100" r="65" fill="none" stroke="#e2e8f0" stroke-width="25"/>
                  <circle cx="100" cy="100" r="65" fill="none" stroke="#10b981" stroke-width="25"
                    :stroke-dasharray="`${getCircleSegment(statusData.delivered)} ${donutCircumference}`"
                    stroke-dashoffset="0" transform="rotate(-90 100 100)"
                    @mouseenter="showTip($event, `${t('status.delivered')}: ${statusData.delivered}`)"
                    @mousemove="moveTip" @mouseleave="hideTip"/>
                  <circle cx="100" cy="100" r="65" fill="none" stroke="#3b82f6" stroke-width="25"
                    :stroke-dasharray="`${getCircleSegment(statusData.shipped)} ${donutCircumference}`"
                    :stroke-dashoffset="`-${getCircleSegment(statusData.delivered)}`"
                    transform="rotate(-90 100 100)"
                    @mouseenter="showTip($event, `${t('status.shipped')}: ${statusData.shipped}`)"
                    @mousemove="moveTip" @mouseleave="hideTip"/>
                  <circle cx="100" cy="100" r="65" fill="none" stroke="#f59e0b" stroke-width="25"
                    :stroke-dasharray="`${getCircleSegment(statusData.processing)} ${donutCircumference}`"
                    :stroke-dashoffset="`-${getCircleSegment(statusData.delivered) + getCircleSegment(statusData.shipped)}`"
                    transform="rotate(-90 100 100)"
                    @mouseenter="showTip($event, `${t('status.processing')}: ${statusData.processing}`)"
                    @mousemove="moveTip" @mouseleave="hideTip"/>
                  <circle cx="100" cy="100" r="65" fill="none" stroke="#ef4444" stroke-width="25"
                    :stroke-dasharray="`${getCircleSegment(statusData.backordered)} ${donutCircumference}`"
                    :stroke-dashoffset="`-${getCircleSegment(statusData.delivered) + getCircleSegment(statusData.shipped) + getCircleSegment(statusData.processing)}`"
                    transform="rotate(-90 100 100)"
                    @mouseenter="showTip($event, `${t('status.backordered')}: ${statusData.backordered}`)"
                    @mousemove="moveTip" @mouseleave="hideTip"/>
                  <text x="100" y="90" text-anchor="middle" class="donut-center-label">{{ t('dashboard.orderHealth.total') }}</text>
                  <text x="100" y="120" text-anchor="middle" class="donut-center-value">{{ orderHealthMetrics.totalOrders }}</text>
                </svg>
                <div class="donut-legend-compact">
                  <div class="legend-item-compact"><span class="legend-dot" style="background: #10b981"></span>{{ t('status.delivered') }}</div>
                  <div class="legend-item-compact"><span class="legend-dot" style="background: #3b82f6"></span>{{ t('status.shipped') }}</div>
                  <div class="legend-item-compact"><span class="legend-dot" style="background: #f59e0b"></span>{{ t('status.processing') }}</div>
                  <div class="legend-item-compact"><span class="legend-dot" style="background: #ef4444"></span>{{ t('status.backordered') }}</div>
                </div>
              </div>

              <!-- Right: Health Metrics -->
              <div class="order-health-metrics">
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.revenue') }}</div>
                  <div class="health-metric-value">{{ formatCurrency(orderHealthMetrics.totalValue, selectedCurrency) }}</div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.avgOrderValue') }}</div>
                  <div class="health-metric-value">{{ formatCurrency(orderHealthMetrics.avgOrderValue, selectedCurrency) }}</div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">
                    <Tooltip :text="t('dashboard.tips.onTimeRate')"><span class="has-tip">{{ t('dashboard.orderHealth.onTimeRate') }}</span></Tooltip>
                  </div>
                  <div class="health-metric-value" :class="{ 'metric-good': orderHealthMetrics.onTimeRate >= 90, 'metric-warning': orderHealthMetrics.onTimeRate < 90 && orderHealthMetrics.onTimeRate >= 75, 'metric-bad': orderHealthMetrics.onTimeRate < 75 }">
                    {{ orderHealthMetrics.onTimeRate.toFixed(1) }}%
                  </div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">
                    <Tooltip :text="t('dashboard.tips.avgFulfillmentDays')"><span class="has-tip">{{ t('dashboard.orderHealth.avgFulfillmentDays') }}</span></Tooltip>
                  </div>
                  <div class="health-metric-value">{{ orderHealthMetrics.avgFulfillmentDays.toFixed(1) }}</div>
                </div>
              </div>
            </div>
          </div>
        </CollapsibleCard>

        <!-- Inventory by Category -->
        <CollapsibleCard id="dashboard.inventoryValue" class="chart-card" :title="t('dashboard.inventoryValue.title')" :default-open="false">
          <template v-if="topCategory" #summary>
            {{ translateCategory(topCategory.name) }}: {{ formatCurrency(Math.round(topCategory.value), selectedCurrency) }}
          </template>
          <div class="chart-content">
            <div class="horizontal-bar-chart" v-if="categoryData.length > 0">
              <div v-for="cat in categoryData" :key="cat.name" class="h-bar-item">
                <div class="h-bar-label">{{ translateCategory(cat.name) }}</div>
                <div class="h-bar-container">
                  <div
                    class="h-bar"
                    :style="{ width: (cat.value / maxCategoryValue * 100) + '%', background: cat.color }"
                    @mouseenter="showTip($event, `${translateCategory(cat.name)}: ${formatCurrency(Math.round(cat.value), selectedCurrency)}`)"
                    @mousemove="moveTip"
                    @mouseleave="hideTip"
                  >
                    <span class="h-bar-value">{{ selectedCurrency === 'JPY' ? formatCurrency(cat.value, selectedCurrency) : `$${(cat.value / 1000).toFixed(1)}K` }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="no-data">{{ t('dashboard.inventoryShortages.noData') }}</div>
          </div>
        </CollapsibleCard>

        <!-- Inventory Shortages -->
        <CollapsibleCard
          id="dashboard.inventoryShortages"
          class="chart-card full-width"
          :title="`${t('dashboard.inventoryShortages.title')} (${backlogItems.length})`"
          :default-open="false"
        >
          <template v-if="backlogItems.length > 0" #summary>
            {{ t('dashboard.inventoryShortages.summary', { count: backlogItems.length, units: totalUnitsShort }) }}
          </template>
          <div v-if="backlogItems.length === 0" class="no-backlog">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="success-icon">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <p class="no-backlog-text">{{ t('dashboard.inventoryShortages.noShortages') }}</p>
          </div>
          <div v-else class="table-container">
            <table>
              <thead>
                <tr>
                  <th>{{ t('dashboard.inventoryShortages.orderId') }}</th>
                  <th><Tooltip :text="t('dashboard.tips.sku')"><span class="has-tip">{{ t('dashboard.inventoryShortages.sku') }}</span></Tooltip></th>
                  <th>{{ t('dashboard.inventoryShortages.itemName') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.shortage') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.actions') }}</th>
                  <th><span class="visually-hidden">{{ t('common.details') }}</span></th>
                </tr>
              </thead>
              <tbody>
                <template v-for="item in backlogItems" :key="item.id">
                  <tr class="clickable-row" @click="showBacklogDetail(item)">
                    <td><strong>{{ item.order_id }}</strong></td>
                    <td><strong>{{ item.item_sku }}</strong></td>
                    <td><TruncatedText :text="translateProductName(item.item_name)" max-width="240px" /></td>
                    <td>
                      <span class="badge danger">
                        {{ Math.abs(item.quantity_needed - item.quantity_available) }} {{ t('dashboard.inventoryShortages.unitsShort') }}
                      </span>
                    </td>
                    <td>
                      <button
                        v-if="!item.has_purchase_order"
                        @click.stop="openPOModal(item)"
                        class="po-button create"
                      >
                        {{ t('dashboard.inventoryShortages.createPO') }}
                      </button>
                      <button
                        v-else
                        @click.stop="viewPO(item)"
                        class="po-button view"
                      >
                        {{ t('dashboard.inventoryShortages.viewPO') }}
                      </button>
                    </td>
                    <td class="col-toggle">
                      <ExpandToggle :expanded="backlogRows.isExpanded(item.id)" @toggle="backlogRows.toggle(item.id)" />
                    </td>
                  </tr>
                  <tr v-if="backlogRows.isExpanded(item.id)" class="row-detail">
                    <td colspan="6">
                      <dl class="detail-grid">
                        <div>
                          <dt>{{ t('dashboard.inventoryShortages.quantityNeeded') }}</dt>
                          <dd>{{ item.quantity_needed }}</dd>
                        </div>
                        <div>
                          <dt>{{ t('dashboard.inventoryShortages.quantityAvailable') }}</dt>
                          <dd>{{ item.quantity_available }}</dd>
                        </div>
                        <div>
                          <dt>{{ t('dashboard.inventoryShortages.daysDelayed') }}</dt>
                          <dd>
                            <span :style="{ color: item.days_delayed > 7 ? '#ef4444' : '#f59e0b', fontWeight: 600 }">
                              {{ item.days_delayed }} {{ t('dashboard.inventoryShortages.days') }}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt>{{ t('dashboard.inventoryShortages.priority') }}</dt>
                          <dd>
                            <span :class="['badge', item.priority]">
                              {{ translatePriority(item.priority) }}
                            </span>
                          </dd>
                        </div>
                      </dl>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </CollapsibleCard>

        <!-- Top Products Table -->
        <CollapsibleCard id="dashboard.topProducts" class="chart-card full-width" :title="t('dashboard.topProducts.title')" :default-open="false">
          <template v-if="topProducts.length > 0" #summary>
            {{ t('dashboard.topProducts.summary', { count: topProducts.length, name: translateProductName(topProducts[0].name) }) }}
          </template>
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>{{ t('dashboard.topProducts.product') }}</th>
                  <th><Tooltip :text="t('dashboard.tips.sku')"><span class="has-tip">{{ t('dashboard.topProducts.sku') }}</span></Tooltip></th>
                  <th>{{ t('dashboard.topProducts.revenue') }}</th>
                  <th>{{ t('dashboard.topProducts.stockStatus') }}</th>
                  <th><span class="visually-hidden">{{ t('common.details') }}</span></th>
                </tr>
              </thead>
              <tbody>
                <template v-for="item in topProducts" :key="item.sku">
                  <tr class="clickable-row" @click="showProductDetail(item)">
                    <td><strong><TruncatedText :text="translateProductName(item.name)" max-width="260px" /></strong></td>
                    <td>{{ item.sku }}</td>
                    <td><strong>{{ formatCurrency(item.revenue, selectedCurrency) }}</strong></td>
                    <td>
                      <span :class="['badge', getStockBadge(item.stockLevel)]">
                        {{ translateStockLevel(item.stockLevel) }}
                      </span>
                    </td>
                    <td class="col-toggle">
                      <ExpandToggle :expanded="productRows.isExpanded(item.sku)" @toggle="productRows.toggle(item.sku)" />
                    </td>
                  </tr>
                  <tr v-if="productRows.isExpanded(item.sku)" class="row-detail">
                    <td colspan="5">
                      <dl class="detail-grid">
                        <div>
                          <dt>{{ t('dashboard.topProducts.category') }}</dt>
                          <dd>{{ translateCategory(item.category) }}</dd>
                        </div>
                        <div>
                          <dt>{{ t('dashboard.topProducts.unitsOrdered') }}</dt>
                          <dd>{{ item.unitsOrdered }}</dd>
                        </div>
                        <div>
                          <dt>{{ t('dashboard.topProducts.firstOrder') }}</dt>
                          <dd>{{ formatDate(item.firstOrderDate) }}</dd>
                        </div>
                      </dl>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </CollapsibleCard>
      </div>
    </div>

    <FloatingTip :visible="tip.visible" :x="tip.x" :y="tip.y">{{ tip.text }}</FloatingTip>

    <ProductDetailModal
      :is-open="showProductModal"
      :product="selectedProduct"
      @close="showProductModal = false"
    />

    <BacklogDetailModal
      :is-open="showBacklogModal"
      :backlog-item="selectedBacklogItem"
      @close="showBacklogModal = false"
    />

    <PurchaseOrderModal
      :is-open="showPOModal"
      :backlog-item="selectedBacklogForPO"
      :mode="poModalMode"
      @close="showPOModal = false"
      @po-created="handlePOCreated"
    />
  </div>
</template>

<script>
import { ref, onMounted, computed, watch } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency } from '../utils/currency'
import ProductDetailModal from '../components/ProductDetailModal.vue'
import BacklogDetailModal from '../components/BacklogDetailModal.vue'
import PurchaseOrderModal from '../components/PurchaseOrderModal.vue'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import Tooltip from '../components/ui/Tooltip.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import TruncatedText from '../components/ui/TruncatedText.vue'
import FloatingTip from '../components/ui/FloatingTip.vue'
import ExpandToggle from '../components/ui/ExpandToggle.vue'
import { usePersistentToggle, useExpandableRows } from '../composables/useDisclosure'

export default {
  name: 'Dashboard',
  components: {
    ProductDetailModal,
    BacklogDetailModal,
    PurchaseOrderModal,
    CollapsibleCard,
    Tooltip,
    InfoTip,
    TruncatedText,
    FloatingTip,
    ExpandToggle,
  },
  setup() {
    const { t, currentCurrency, translateProductName, translateWarehouse } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const summary = ref({})
    const allOrders = ref([])
    const inventoryItems = ref([])

    // Modal state
    const showProductModal = ref(false)
    const selectedProduct = ref(null)
    const showBacklogModal = ref(false)
    const selectedBacklogItem = ref(null)
    const showPOModal = ref(false)
    const selectedBacklogForPO = ref(null)
    const poModalMode = ref('create')

    // Use shared filters
    const {
      selectedPeriod,
      selectedLocation,
      selectedCategory,
      selectedStatus,
      getCurrentFilters
    } = useFilters()

    const ordersData = ref({ fulfilled: 187, goal: 200 })
    const fillRate = ref(96.8)

    const revenueGoal = computed(() => {
      // $800K per month, so if looking at all months (12 months), goal is 12 * 800K = 9.6M
      const monthlyGoal = 800000
      if (selectedPeriod.value === 'all') {
        return monthlyGoal * 12 // $9,600,000 for the full year
      }
      return monthlyGoal // $800,000 for a single month
    })

    const revenueGoalDisplay = computed(() => {
      if (revenueGoal.value >= 1000000) {
        return `$${(revenueGoal.value / 1000000).toFixed(1)}M`
      }
      return `$${(revenueGoal.value / 1000).toFixed(0)}K`
    })

    const statusData = computed(() => {
      const counts = { delivered: 0, shipped: 0, processing: 0, backordered: 0 }
      allOrders.value.forEach(order => {
        const status = order.status.toLowerCase()
        if (counts[status] !== undefined) counts[status]++
      })
      return counts
    })

    const orderHealthMetrics = computed(() => {
      const totalOrders = allOrders.value.length
      const totalValue = allOrders.value.reduce((sum, order) => sum + (order.total_value || 0), 0)
      const avgOrderValue = totalOrders > 0 ? totalValue / totalOrders : 0

      // Calculate on-time delivery rate (delivered orders that arrived on or before expected date)
      const deliveredOrders = allOrders.value.filter(o => o.status.toLowerCase() === 'delivered')
      const onTimeDeliveries = deliveredOrders.filter(o => {
        if (o.actual_delivery && o.expected_delivery) {
          return new Date(o.actual_delivery) <= new Date(o.expected_delivery)
        }
        return false
      }).length
      const onTimeRate = deliveredOrders.length > 0 ? (onTimeDeliveries / deliveredOrders.length) * 100 : 0

      // Calculate average fulfillment speed (days from order to delivery for delivered orders)
      let totalDays = 0
      let countWithDates = 0
      deliveredOrders.forEach(o => {
        if (o.order_date && o.actual_delivery) {
          const orderDate = new Date(o.order_date)
          const deliveryDate = new Date(o.actual_delivery)
          const days = Math.round((deliveryDate - orderDate) / (1000 * 60 * 60 * 24))
          totalDays += days
          countWithDates++
        }
      })
      const avgFulfillmentDays = countWithDates > 0 ? totalDays / countWithDates : 0

      return {
        totalOrders,
        totalValue,
        avgOrderValue,
        onTimeRate,
        avgFulfillmentDays
      }
    })

    const categoryData = computed(() => {
      // Group inventory by category and calculate values
      // Filter inventory items to only include those with orders in the selected period
      const categoryMap = {}

      // Use a single neutral slate/gray color for all categories
      const singleColor = '#64748b' // Neutral slate gray color

      // Get SKUs from orders in the filtered time period
      const orderedSkus = new Set()
      allOrders.value.forEach(order => {
        if (order.items) {
          order.items.forEach(item => {
            orderedSkus.add(item.sku)
          })
        }
      })

      // Only include inventory items that have orders in the selected period
      // If no period is selected (all), include all inventory items
      const itemsToInclude = selectedPeriod.value === 'all'
        ? inventoryItems.value
        : inventoryItems.value.filter(item => orderedSkus.has(item.sku))

      itemsToInclude.forEach(item => {
        const cat = item.category.toLowerCase()
        if (!categoryMap[cat]) {
          categoryMap[cat] = {
            name: item.category,
            value: 0,
            color: singleColor,
            category: cat,
            count: 0
          }
        }
        categoryMap[cat].value += item.quantity_on_hand * item.unit_cost
        categoryMap[cat].count += 1
      })

      return Object.values(categoryMap)
    })

    const topCategory = computed(() => {
      if (categoryData.value.length === 0) return null
      return categoryData.value.reduce((best, c) => (c.value > best.value ? c : best))
    })

    const maxCategoryValue = computed(() => {
      if (categoryData.value.length === 0) return 1
      return Math.max(...categoryData.value.map(c => c.value))
    })

    const orderTrendData = computed(() => {
      // Group orders by month from the actual data
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

      // Initialize all months with 0 orders
      const monthMap = {}
      monthNames.forEach(month => {
        monthMap[month] = { month, orders: 0 }
      })

      // Count orders for each month
      if (Array.isArray(allOrders.value)) {
        allOrders.value.forEach(order => {
          if (order && order.order_date) {
            const date = new Date(order.order_date)
            const monthIndex = date.getMonth()
            // Check if monthIndex is valid (0-11)
            if (!isNaN(monthIndex) && monthIndex >= 0 && monthIndex <= 11) {
              const monthName = monthNames[monthIndex]
              monthMap[monthName].orders++
            }
          }
        })
      }

      // Return all months in order
      return monthNames.map(month => monthMap[month])
    })

    const maxOrderCount = computed(() => {
      if (orderTrendData.value.length === 0) return 10
      const max = Math.max(...orderTrendData.value.map(d => d.orders))
      // Round up to nearest 10 for cleaner axis, minimum 10
      return Math.max(10, Math.ceil(max / 10) * 10)
    })

    const topProducts = computed(() => {
      // Calculate top products from filtered order data
      const productMap = {}

      // allOrders is already filtered by API based on: month, warehouse, category, status
      allOrders.value.forEach(order => {
        if (order.items) {
          order.items.forEach(item => {
            const sku = item.sku

            // Find matching inventory item to get full product details
            // Note: inventoryItems is also filtered by API based on: warehouse, category
            const invItem = inventoryItems.value.find(i => i.sku === sku)

            // Skip products that don't match current inventory filters
            // (e.g., if filtering by warehouse A, don't show products from warehouse B)
            if (!invItem && (selectedLocation.value !== 'all' || selectedCategory.value !== 'all')) {
              return // Skip this product as it doesn't match inventory filters
            }

            if (!productMap[sku]) {
              productMap[sku] = {
                name: item.name,
                sku: sku,
                category: invItem?.category || 'Unknown',
                warehouse: invItem?.warehouse || 'Unknown',
                unitsOrdered: 0,
                revenue: 0,
                quantityOnHand: invItem ? invItem.quantity_on_hand : null,
                reorderPoint: invItem ? invItem.reorder_point : null,
                stockLevel: invItem ? (invItem.quantity_on_hand > invItem.reorder_point ? 'In Stock' : 'Low Stock') : 'Unknown',
                firstOrderDate: order.order_date
              }
            } else {
              // Update to EARLIEST order date (to show January at top when selecting All Months)
              if (order.order_date && (!productMap[sku].firstOrderDate || order.order_date < productMap[sku].firstOrderDate)) {
                productMap[sku].firstOrderDate = order.order_date
              }
            }
            productMap[sku].unitsOrdered += item.quantity
            productMap[sku].revenue += item.quantity * item.unit_price
          })
        }
      })

      // Convert to array, sort by first order date (earliest first = January at top), then by revenue, and take top 12
      return Object.values(productMap)
        .sort((a, b) => {
          // Sort by first order date (earliest first)
          // This ensures products first ordered in January appear before those first ordered in December
          const dateA = new Date(a.firstOrderDate || '9999-12-31')
          const dateB = new Date(b.firstOrderDate || '9999-12-31')
          if (dateA.getTime() !== dateB.getTime()) {
            return dateA.getTime() - dateB.getTime() // Earlier dates come first
          }
          // If dates are equal, sort by revenue (highest first)
          return b.revenue - a.revenue
        })
        .slice(0, 12)
    })

    const backlogItems = ref([])

    const totalUnitsShort = computed(() =>
      backlogItems.value.reduce((sum, i) => sum + Math.abs(i.quantity_needed - i.quantity_available), 0)
    )

    const { isOpen: kpiOpen, toggle: toggleKpi } = usePersistentToggle('dashboard.kpi', true)
    const backlogRows = useExpandableRows()
    const productRows = useExpandableRows()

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

    const loadData = async () => {
      try {
        loading.value = true
        error.value = null
        const filters = getCurrentFilters()

        const [summaryData, ordersData, inventoryData, backlogData] = await Promise.all([
          api.getDashboardSummary(filters),
          api.getOrders(filters),
          api.getInventory(filters),
          api.getBacklog()
        ])

        summary.value = summaryData
        allOrders.value = ordersData
        inventoryItems.value = inventoryData
        backlogItems.value = backlogData
      } catch (err) {
        error.value = t('dashboard.loadError', { detail: err.message })
      } finally {
        loading.value = false
      }
    }

    const calculatePercentage = (value, goal) => {
      return ((value / goal) * 100).toFixed(2)
    }

    // Compute total orders once for efficiency
    const totalOrders = computed(() => {
      return statusData.value.delivered + statusData.value.shipped +
             statusData.value.processing + statusData.value.backordered
    })

    const donutCircumference = 2 * Math.PI * 65

    const getCircleSegment = (value) => {
      return totalOrders.value > 0 ? (value / totalOrders.value) * donutCircumference : 0
    }

    const getStockBadge = (level) => {
      if (level === 'In Stock') return 'success'
      if (level === 'Low Stock') return 'warning'
      return 'danger'
    }

    const translateCategory = (category) => {
      const categoryMap = {
        'Circuit Boards': t('categories.circuitBoards'),
        'Sensors': t('categories.sensors'),
        'Actuators': t('categories.actuators'),
        'Controllers': t('categories.controllers'),
        'Power Supplies': t('categories.powerSupplies')
      }
      return categoryMap[category] || category
    }

    const translateStockLevel = (stockLevel) => {
      const stockMap = {
        'In Stock': t('status.inStock'),
        'Low Stock': t('status.lowStock')
      }
      return stockMap[stockLevel] || stockLevel
    }

    const translatePriority = (priority) => {
      const priorityMap = {
        'high': t('priority.high'),
        'medium': t('priority.medium'),
        'low': t('priority.low'),
        'High': t('priority.high'),
        'Medium': t('priority.medium'),
        'Low': t('priority.low')
      }
      return priorityMap[priority] || priority
    }

    const formatDate = (dateString) => {
      if (!dateString) return '-'
      const { currentLocale } = useI18n()
      const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
      const date = new Date(dateString)
      return date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })
    }

    const showProductDetail = (product) => {
      selectedProduct.value = product
      showProductModal.value = true
    }

    const showBacklogDetail = (item) => {
      selectedBacklogItem.value = item
      showBacklogModal.value = true
    }

    const openPOModal = (item) => {
      selectedBacklogForPO.value = item
      poModalMode.value = 'create'
      showPOModal.value = true
    }

    const viewPO = (item) => {
      selectedBacklogForPO.value = item
      poModalMode.value = 'view'
      showPOModal.value = true
    }

    const handlePOCreated = (poData) => {
      const item = backlogItems.value.find(b => b.id === poData.backlog_item_id)
      if (item) {
        item.has_purchase_order = true
      }
      showPOModal.value = false
    }

    // Watch for filter changes and reload data
    watch([selectedPeriod, selectedLocation, selectedCategory, selectedStatus], () => {
      loadData()
    })

    onMounted(loadData)

    return {
      t,
      loading,
      error,
      summary,
      ordersData,
      fillRate,
      statusData,
      orderHealthMetrics,
      categoryData,
      maxCategoryValue,
      orderTrendData,
      maxOrderCount,
      topProducts,
      topCategory,
      totalUnitsShort,
      kpiOpen,
      toggleKpi,
      backlogRows,
      productRows,
      tip,
      showTip,
      moveTip,
      hideTip,
      backlogItems,
      calculatePercentage,
      donutCircumference,
      getCircleSegment,
      getStockBadge,
      translateCategory,
      translateStockLevel,
      translatePriority,
      formatDate,
      revenueGoal,
      revenueGoalDisplay,
      showProductModal,
      selectedProduct,
      showProductDetail,
      showBacklogModal,
      selectedBacklogItem,
      showBacklogDetail,
      selectedPeriod,
      selectedCurrency: currentCurrency,
      formatCurrency,
      Math,
      translateProductName,
      translateWarehouse,
      showPOModal,
      selectedBacklogForPO,
      poModalMode,
      openPOModal,
      viewPO,
      handlePOCreated
    }
  }
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-4);
}

.header-meta {
  font-size: 0.813rem;
  color: var(--text-muted);
}

.kpi-section {
  margin-bottom: var(--space-6);
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-4);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-6);
}

.kpi-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: var(--space-6);
}

.kpi-header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.kpi-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: inherit;
  text-transform: inherit;
  letter-spacing: inherit;
  cursor: pointer;
  border-radius: var(--radius);
}

.kpi-toggle:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.kpi-chevron {
  flex-shrink: 0;
  transition: transform 0.15s ease;
}

.kpi-chevron.open {
  transform: rotate(90deg);
}

.col-toggle {
  width: 44px;
  text-align: right;
}

.kpi-label {
  font-size: 0.813rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.kpi-value {
  font-size: 2rem;
  font-weight: 700;
  color: var(--text);
  margin-bottom: var(--space-3);
  letter-spacing: -0.025em;
}

.kpi-progress-bar {
  width: 100%;
  height: 6px;
  background: var(--border);
  border-radius: 3px;
  overflow: hidden;
}

.kpi-progress {
  height: 100%;
  background: var(--accent);
  border-radius: 3px;
  transition: width 0.6s ease;
}

.kpi-progress.success {
  background: var(--success);
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-6);
  margin-bottom: var(--space-6);
}

.chart-card.full-width {
  grid-column: 1 / -1;
}

.chart-content {
  padding: var(--space-4);
}

.donut-chart {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3rem;
}

.donut-svg {
  width: 200px;
  height: 200px;
}

.donut-legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  font-size: 0.875rem;
  color: var(--text-muted);
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

/* Order Health Dashboard Styles */
.order-health-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-6);
  align-items: center;
  padding: var(--space-4);
  min-height: 240px;
}

.order-health-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  padding: 0 var(--space-4);
}

.donut-svg-compact {
  width: 200px;
  height: 200px;
}

.donut-center-label {
  font-size: 12px;
  fill: var(--text-muted);
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.donut-center-value {
  font-size: 36px;
  fill: var(--text);
  font-weight: 700;
}

.donut-legend-compact {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.625rem var(--space-6);
}

.legend-item-compact {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: 0.875rem;
  color: var(--text-muted);
  font-weight: 500;
}

.order-health-metrics {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  justify-content: center;
  align-items: center;
}

.health-metric {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  text-align: center;
  width: 100%;
}

.health-metric-label {
  font-size: 0.688rem;
  color: var(--text-muted);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.health-metric-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.025em;
}

.metric-good {
  color: var(--success);
}

.metric-warning {
  color: var(--warning);
}

.metric-bad {
  color: var(--danger);
}

.horizontal-bar-chart {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: 0 var(--space-4);
}

.h-bar-item {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.h-bar-label {
  width: 120px;
  min-width: 120px;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-muted);
  flex-shrink: 0;
}

.h-bar-container {
  flex: 1;
  height: 32px;
  background: var(--bg);
  border-radius: var(--radius);
  overflow: hidden;
}

.h-bar {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 0.75rem;
  transition: width 0.6s ease;
}

.h-bar-value {
  font-size: 0.813rem;
  font-weight: 700;
  color: var(--surface);
}

.line-chart {
  display: flex;
  gap: var(--space-6);
  height: 280px;
}

.line-y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-right: 1rem;
  font-size: 0.75rem;
  color: var(--text-muted);
  border-right: 1px solid var(--border);
}

.line-chart-area {
  flex: 1;
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  gap: var(--space-2);
}

.line-bar-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  max-width: 80px;
  gap: var(--space-2);
}

.line-bar-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
}

.line-bar {
  width: 100%;
  max-width: 60px;
  min-height: 8px;
  background: var(--accent);
  border-radius: var(--radius) 6px 0 0;
  transition: all 0.3s ease;
  cursor: pointer;
  box-shadow: 0 2px 4px color-mix(in srgb, var(--accent) 20%, var(--surface));
}

.line-bar.empty-bar {
  background: var(--border);
  box-shadow: none;
  min-height: 4px;
}

.line-bar:hover {
  background: var(--accent);
  transform: scaleY(1.05);
}

.line-bar.empty-bar:hover {
  background: var(--border);
  transform: none;
}

.line-bar-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  white-space: nowrap;
}

.no-data {
  padding: var(--space-8);
  text-align: center;
  color: var(--text-muted);
  font-size: 0.875rem;
}

.no-backlog {
  padding: 3rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
}

.success-icon {
  width: 48px;
  height: 48px;
  color: var(--success);
}

.no-backlog-text {
  font-size: 1.125rem;
  color: var(--success);
  font-weight: 600;
  margin: 0;
}

.clickable-row {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.clickable-row:hover {
  background: color-mix(in srgb, var(--accent) 8%, var(--surface)) !important;
}

/* Tasks Card Styles */
.tasks-card {
  margin-bottom: var(--space-8);
}

.tasks-content {
  padding: var(--space-6);
}

.task-input-container {
  display: flex;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.task-input {
  flex: 1;
  padding: var(--space-3);
  border: 2px solid var(--border);
  border-radius: var(--radius);
  font-size: 0.95rem;
  transition: border-color 0.2s ease;
}

.task-input:focus {
  outline: none;
  border-color: var(--accent);
}

.task-add-btn {
  padding: var(--space-3) var(--space-6);
  background: linear-gradient(135deg, var(--accent) 0%, var(--accent) 100%);
  color: var(--surface);
  border: none;
  border-radius: var(--radius);
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.task-add-btn:hover:not(:disabled) {
  transform: translateY(-2px);
}

.task-add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.no-tasks {
  text-align: center;
  padding: var(--space-8);
  color: var(--text-muted);
  font-style: italic;
}

.tasks-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.task-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  background: var(--bg);
  border-radius: var(--radius);
  border: 2px solid transparent;
  transition: all 0.2s ease;
}

.task-item:hover {
  border-color: var(--border);
  background: var(--surface);
}

.task-item.completed {
  opacity: 0.6;
}

.task-item.completed .task-text {
  text-decoration: line-through;
  color: var(--text-muted);
}

.task-checkbox {
  width: 20px;
  height: 20px;
  cursor: pointer;
  accent-color: var(--accent);
}

.task-text {
  flex: 1;
  cursor: pointer;
  user-select: none;
  color: var(--text);
  font-size: 0.95rem;
}

.task-delete-btn {
  width: 28px;
  height: 28px;
  background: var(--danger);
  color: var(--surface);
  border: none;
  border-radius: var(--radius);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.task-delete-btn:hover {
  background: var(--danger);
  transform: scale(1.1);
}

.po-button {
  padding: var(--space-2) var(--space-4);
  border: none;
  border-radius: var(--radius);
  font-size: 0.813rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.po-button.create {
  background: var(--accent);
  color: var(--surface);
}

.po-button.create:hover {
  background: var(--accent);
  transform: translateY(-1px);
  box-shadow: 0 2px 4px color-mix(in srgb, var(--accent) 20%, var(--surface));
}

.po-button.view {
  background: var(--text-muted);
  color: var(--surface);
}

.po-button.view:hover {
  background: var(--text-muted);
  transform: translateY(-1px);
  box-shadow: 0 2px 4px color-mix(in srgb, var(--text-muted) 30%, var(--surface));
}
</style>
