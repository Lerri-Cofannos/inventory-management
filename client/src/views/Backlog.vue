<template>
  <div class="backlog">
    <div class="page-header">
      <div class="title-with-info">
        <h2>{{ t('backlog.title') }}</h2>
        <InfoTip :text="t('backlog.subtitle')" />
      </div>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div class="stats-grid">
        <div class="stat-card danger">
          <div class="stat-label">{{ t('backlog.highPriority') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('high').length }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-label">{{ t('backlog.mediumPriority') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('medium').length }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">{{ t('backlog.lowPriority') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('low').length }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('backlog.totalItems') }}</div>
          <div class="stat-value">{{ backlogItems.length }}</div>
        </div>
      </div>

      <CollapsibleCard id="backlog.items" :title="t('backlog.itemsTitle')">
        <div v-if="backlogItems.length === 0" class="backlog-empty">
          <p class="backlog-empty-text">{{ t('backlog.noItems') }}</p>
        </div>
        <div v-else :class="['table-container', { 'is-loading': backlogPager.loading }]">
          <table class="backlog-table">
            <thead>
              <tr>
                <th class="nowrap">{{ t('dashboard.inventoryShortages.orderId') }}</th>
                <th>{{ t('dashboard.inventoryShortages.itemName') }}</th>
                <th class="num">
                  <Tooltip :text="t('backlog.shortageTip')">
                    <span class="has-tip" tabindex="0">{{ t('dashboard.inventoryShortages.shortage') }}</span>
                  </Tooltip>
                </th>
                <th>{{ t('dashboard.inventoryShortages.priority') }}</th>
                <th class="col-toggle"><span class="visually-hidden">{{ t('common.details') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="item in backlogRows" :key="item.id">
                <tr>
                  <td class="nowrap"><strong>{{ item.order_id }}</strong></td>
                  <td><TruncatedText :text="translateProductName(item.item_name)" max-width="320px" /></td>
                  <td class="num nowrap">
                    <span class="badge danger">
                      {{ item.quantity_needed - item.quantity_available }} {{ t('dashboard.inventoryShortages.unitsShort') }}
                    </span>
                  </td>
                  <td class="nowrap">
                    <span :class="['badge', item.priority]">
                      {{ translatePriority(item.priority) }}
                    </span>
                  </td>
                  <td class="col-toggle">
                    <ExpandToggle :expanded="isExpanded(item.id)" @toggle="toggleRow(item.id)" />
                  </td>
                </tr>
                <tr v-if="isExpanded(item.id)" class="row-detail">
                  <td colspan="5">
                    <dl class="detail-grid">
                      <div>
                        <dt><Tooltip :text="t('backlog.skuTip')"><span class="has-tip" tabindex="0">{{ t('dashboard.inventoryShortages.sku') }}</span></Tooltip></dt>
                        <dd><strong>{{ item.item_sku }}</strong></dd>
                      </div>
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
                          <span :style="{ color: item.days_delayed > 7 ? '#ef4444' : '#f59e0b' }">
                            {{ item.days_delayed }} {{ t('dashboard.inventoryShortages.days') }}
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
        <Pagination v-if="backlogItems.length > 0" :pager="backlogPager" />
      </CollapsibleCard>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { useExpandableRows } from '../composables/useDisclosure'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import ExpandToggle from '../components/ui/ExpandToggle.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import Tooltip from '../components/ui/Tooltip.vue'
import TruncatedText from '../components/ui/TruncatedText.vue'
import Pagination from '../components/ui/Pagination.vue'
import { usePagination } from '../composables/usePagination'
import { translatePriorityLabel } from '../pure/labels'
import { filterByField } from '../pure/inventory'

export default {
  name: 'Backlog',
  components: { CollapsibleCard, ExpandToggle, InfoTip, Tooltip, TruncatedText, Pagination },
  setup() {
    const { t, translateProductName } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const backlogItems = ref([])
    const { isExpanded, toggle: toggleRow } = useExpandableRows()
    const backlogPage = usePagination(({ page, pageSize }) => api.getBacklog({ page, pageSize }))
    const backlogRows = backlogPage.items
    const backlogPager = backlogPage.pager

    const translatePriority = (priority) => translatePriorityLabel(priority, t)

    const loadBacklog = async () => {
      try {
        loading.value = true
        error.value = null
        const [all] = await Promise.all([api.getBacklog(), backlogPage.load()])
        backlogItems.value = all
      } catch (err) {
        error.value = t('backlog.loadError', { message: err.message })
      } finally {
        loading.value = false
      }
    }

    const getBacklogByPriority = (priority) => {
      return filterByField(backlogItems.value, 'priority', priority)
    }

    onMounted(loadBacklog)

    return {
      t,
      loading,
      error,
      backlogItems,
      backlogRows,
      backlogPager,
      isExpanded,
      toggleRow,
      getBacklogByPriority,
      translateProductName,
      translatePriority
    }
  }
}
</script>

<style scoped>
.col-toggle {
  width: 56px;
  text-align: right;
}

.backlog-empty {
  padding: 3rem;
  text-align: center;
}

.backlog-empty-text {
  font-size: 1.125rem;
  color: var(--success);
  font-weight: 600;
  margin: 0;
}
</style>
