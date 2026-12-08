<template>
  <div class="orders">
    <div class="page-header">
      <div class="title-with-info">
        <h2>{{ t('orders.title') }}</h2>
        <InfoTip :text="t('orders.description')" />
      </div>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div class="stats-grid">
        <div class="stat-card success">
          <div class="stat-label">{{ t('status.delivered') }}</div>
          <div class="stat-value">{{ getOrdersByStatus('Delivered').length }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">{{ t('status.shipped') }}</div>
          <div class="stat-value">{{ getOrdersByStatus('Shipped').length }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-label">{{ t('status.processing') }}</div>
          <div class="stat-value">{{ getOrdersByStatus('Processing').length }}</div>
        </div>
        <div class="stat-card danger">
          <div class="stat-label">{{ t('status.backordered') }}</div>
          <div class="stat-value">{{ getOrdersByStatus('Backordered').length }}</div>
        </div>
      </div>

      <CollapsibleCard id="orders.all" :title="`${t('orders.allOrders')} (${orders.length})`">
        <div class="table-container">
          <table class="orders-table">
            <thead>
              <tr>
                <th class="col-order-number">{{ t('orders.table.orderNumber') }}</th>
                <th class="col-customer">{{ t('orders.table.customer') }}</th>
                <th class="col-status">{{ t('orders.table.status') }}</th>
                <th class="col-value">{{ t('orders.table.totalValue') }}</th>
                <th class="col-toggle"><span class="visually-hidden">{{ t('common.details') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="order in orders" :key="order.id">
                <tr>
                  <td class="col-order-number"><strong>{{ order.order_number }}</strong></td>
                  <td class="col-customer"><TruncatedText :text="translateCustomerName(order.customer)" max-width="100%" /></td>
                  <td class="col-status">
                    <span :class="['badge', getOrderStatusClass(order.status)]">
                      {{ getStatusLabel(order.status) }}
                    </span>
                  </td>
                  <td class="col-value"><strong>{{ formatMoney(order.total_value) }}</strong></td>
                  <td class="col-toggle">
                    <ExpandToggle :expanded="isExpanded(order.id)" @toggle="toggleRow(order.id)" />
                  </td>
                </tr>
                <tr v-if="isExpanded(order.id)" class="row-detail">
                  <td colspan="5">
                    <dl class="detail-grid">
                      <div>
                        <dt>{{ t('orders.table.orderDate') }}</dt>
                        <dd>{{ formatDate(order.order_date) }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('orders.table.expectedDelivery') }}</dt>
                        <dd>{{ formatDate(order.expected_delivery) }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('orders.table.items') }}</dt>
                        <dd>
                          <div v-for="item in order.items" :key="item.sku" class="item-entry">
                            <span class="item-name">{{ translateProductName(item.name) }}</span>
                            <span class="item-meta">{{ t('orders.quantity') }}: {{ item.quantity }} @ {{ formatMoney(item.unit_price) }}</span>
                          </div>
                        </dd>
                      </div>
                    </dl>
                  </td>
                </tr>
              </template>
              <tr v-if="orders.length === 0">
                <td colspan="5" class="empty-state">{{ t('orders.noMatches') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </CollapsibleCard>

      <CollapsibleCard
        id="orders.submitted"
        class="submitted-orders"
        :title="`${t('orders.submitted.title')} (${restockOrders.length})`"
        :default-open="false"
      >
        <template v-if="restockOrders.length > 0" #summary>
          {{ t('orders.submitted.summary', { cost: formatMoney(restockTotalCost) }) }}
        </template>
        <div v-if="restockError" class="error">{{ restockError }}</div>
        <div v-else-if="restockOrders.length === 0" class="loading">{{ t('orders.submitted.empty') }}</div>
        <div v-else class="table-container">
          <table class="restock-table">
            <thead>
              <tr>
                <th>{{ t('orders.submitted.orderNumber') }}</th>
                <th>{{ t('orders.submitted.submitted') }}</th>
                <th>{{ t('orders.submitted.totalCost') }}</th>
                <th>{{ t('orders.submitted.status') }}</th>
                <th class="col-toggle"><span class="visually-hidden">{{ t('common.details') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="order in restockOrders" :key="order.id">
                <tr>
                  <td><strong>{{ order.order_number }}</strong></td>
                  <td>{{ formatDate(order.submitted_date) }}</td>
                  <td><strong>{{ formatMoney(order.total_cost) }}</strong></td>
                  <td><span class="badge info">{{ t('orders.submitted.badge') }}</span></td>
                  <td class="col-toggle">
                    <ExpandToggle :expanded="isRestockExpanded(order.id)" @toggle="toggleRestockRow(order.id)" />
                  </td>
                </tr>
                <tr v-if="isRestockExpanded(order.id)" class="row-detail">
                  <td colspan="5">
                    <dl class="detail-grid">
                      <div>
                        <dt>{{ t('orders.submitted.items') }}</dt>
                        <dd>{{ order.items.length }}</dd>
                      </div>
                      <div>
                        <dt><Tooltip :text="t('orders.submitted.leadTimeTip')"><span class="has-tip" tabindex="0">{{ t('orders.submitted.leadTime') }}</span></Tooltip></dt>
                        <dd>{{ order.lead_time_days }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('orders.submitted.expectedDelivery') }}</dt>
                        <dd>{{ formatDate(order.expected_delivery) }}</dd>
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
</template>

<script>
import { ref, computed, onMounted, watch } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { useExpandableRows } from '../composables/useDisclosure'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import ExpandToggle from '../components/ui/ExpandToggle.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import Tooltip from '../components/ui/Tooltip.vue'
import TruncatedText from '../components/ui/TruncatedText.vue'
import { formatCurrencyWithDecimals } from '../utils/currency'

export default {
  name: 'Orders',
  components: { CollapsibleCard, ExpandToggle, InfoTip, Tooltip, TruncatedText },
  setup() {
    const { t, currentCurrency, translateProductName, translateCustomerName } = useI18n()

    const formatMoney = (amount) => formatCurrencyWithDecimals(amount, currentCurrency.value, 2)

    const loading = ref(true)
    const error = ref(null)
    const orders = ref([])
    const restockOrders = ref([])
    const restockError = ref(null)
    const { isExpanded, toggle: toggleRow } = useExpandableRows()
    const { isExpanded: isRestockExpanded, toggle: toggleRestockRow } = useExpandableRows()
    const restockTotalCost = computed(() => restockOrders.value.reduce((sum, o) => sum + (o.total_cost || 0), 0))

    // Use shared filters
    const {
      selectedPeriod,
      selectedLocation,
      selectedCategory,
      selectedStatus,
      getCurrentFilters
    } = useFilters()

    const loadOrders = async () => {
      try {
        loading.value = true
        error.value = null
        const filters = getCurrentFilters()
        const fetchedOrders = await api.getOrders(filters)

        // Sort orders by order_date (earliest first)
        orders.value = fetchedOrders.sort((a, b) => {
          const dateA = new Date(a.order_date)
          const dateB = new Date(b.order_date)
          return dateA - dateB
        })
      } catch (err) {
        error.value = t('orders.loadError', { detail: err.message })
      } finally {
        loading.value = false
      }
    }

    // Watch for filter changes and reload data
    watch([selectedPeriod, selectedLocation, selectedCategory, selectedStatus], () => {
      loadOrders()
    })

    const getOrdersByStatus = (status) => {
      return orders.value.filter(order => order.status === status)
    }

    const getOrderStatusClass = (status) => {
      const statusMap = {
        'Delivered': 'success',
        'Shipped': 'info',
        'Processing': 'warning',
        'Backordered': 'danger'
      }
      return statusMap[status] || 'info'
    }

    const getStatusLabel = (status) => {
      const key = `status.${status.toLowerCase()}`
      const label = t(key)
      return label === key ? status : label
    }

    const formatDate = (dateString) => {
      const { currentLocale } = useI18n()
      const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
      const date = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
        ? new Date(`${dateString}T00:00:00`)
        : new Date(dateString)
      if (!dateString || isNaN(date.getTime())) return '-'
      return date.toLocaleDateString(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    }

    const loadRestockOrders = async () => {
      try {
        restockError.value = null
        restockOrders.value = await api.getRestockOrders()
      } catch (err) {
        restockError.value = t('orders.submitted.loadError', { detail: err.message })
      }
    }

    onMounted(() => {
      loadOrders()
      loadRestockOrders()
    })

    return {
      t,
      loading,
      error,
      orders,
      restockOrders,
      restockError,
      restockTotalCost,
      isExpanded,
      toggleRow,
      isRestockExpanded,
      toggleRestockRow,
      getOrdersByStatus,
      getOrderStatusClass,
      getStatusLabel,
      formatDate,
      formatMoney,
      translateProductName,
      translateCustomerName
    }
  }
}
</script>

<style scoped>
/* Fixed table layout to prevent column shifting */
.orders-table {
  table-layout: fixed;
  width: 100%;
}

/* Column widths */
.col-order-number {
  width: 140px;
}

.col-status {
  width: 140px;
}

.col-value {
  width: 140px;
}

.col-toggle {
  width: 56px;
  text-align: right;
}

.item-entry {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-2);
  border-bottom: 1px solid var(--border);
}

.item-entry:last-child {
  border-bottom: none;
}

.item-name {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text);
}

.item-meta {
  font-size: 0.813rem;
  color: var(--text-muted);
}
.submitted-orders {
  margin-top: 1.5rem;
}

.empty-state {
  text-align: center;
  padding: var(--space-8);
  color: var(--text-muted);
}
</style>
