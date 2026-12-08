<template>
  <div class="inventory">
    <div class="page-header">
      <div class="title-with-info">
        <h2>{{ t('inventory.title') }}</h2>
        <InfoTip :text="t('inventory.description')" />
      </div>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <CollapsibleCard id="inventory.stockLevels" :title="`${t('inventory.stockLevels')} (${activePager.total} ${t('inventory.skus')})`">
        <template #summary>{{ t('inventory.summary', { count: activePager.total, low: lowStockCount }) }}</template>
        <template #actions>
          <div class="search-box">
            <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
            </svg>
            <input
              v-model="searchQuery"
              type="text"
              :placeholder="t('inventory.searchPlaceholder')"
              class="search-input"
            />
            <Tooltip v-if="searchQuery" :text="t('inventory.clearSearch')" class="clear-search-tip">
              <button
                @click="searchQuery = ''"
                class="clear-search"
                :aria-label="t('inventory.clearSearch')"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
                </svg>
              </button>
            </Tooltip>
          </div>
        </template>
        <div :class="['table-container', { 'is-loading': activePager.loading }]">
          <table>
            <thead>
              <tr>
                <th><Tooltip :text="t('inventory.tips.sku')"><span class="has-tip">{{ t('inventory.table.sku') }}</span></Tooltip></th>
                <th>{{ t('inventory.table.itemName') }}</th>
                <th class="num">{{ t('inventory.table.quantityOnHand') }}</th>
                <th>{{ t('inventory.table.status') }}</th>
                <th><span class="visually-hidden">{{ t('common.details') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="item in filteredItems" :key="item.id">
                <tr
                  class="clickable-row"
                  @click="showItemDetail(item)"
                >
                  <td class="nowrap"><strong>{{ item.sku }}</strong></td>
                  <td><TruncatedText :text="translateProductName(item.name)" max-width="320px" /></td>
                  <td class="num"><strong>{{ item.quantity_on_hand }}</strong></td>
                  <td class="nowrap">
                    <span :class="['badge', getStockStatusClass(item)]">
                      {{ getStockStatus(item) }}
                    </span>
                  </td>
                  <td class="toggle-cell">
                    <ExpandToggle :expanded="isExpanded(item.id)" @toggle="toggleRow(item.id)" />
                  </td>
                </tr>
                <tr v-if="isExpanded(item.id)" class="row-detail">
                  <td colspan="5">
                    <dl class="detail-grid">
                      <div>
                        <dt>{{ t('inventory.table.category') }}</dt>
                        <dd><span class="category-pill" :style="categoryPillStyle(item.category)">{{ translateCategory(item.category) }}</span></dd>
                      </div>
                      <div>
                        <dt><Tooltip :text="t('inventory.tips.reorderPoint')"><span class="has-tip">{{ t('inventory.table.reorderPoint') }}</span></Tooltip></dt>
                        <dd>{{ item.reorder_point }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('inventory.table.unitCost') }}</dt>
                        <dd>{{ formatMoney(item.unit_cost) }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('inventory.table.totalValue') }}</dt>
                        <dd><strong>{{ formatTotal(item.quantity_on_hand * item.unit_cost) }}</strong></dd>
                      </div>
                      <div>
                        <dt>{{ t('inventory.table.location') }}</dt>
                        <dd>{{ translateWarehouse(item.location) }}</dd>
                      </div>
                    </dl>
                  </td>
                </tr>
              </template>
              <tr v-if="activePager.total === 0 && !activePager.loading">
                <td colspan="5" class="empty-state">{{ t('inventory.noItems') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Pagination :pager="activePager" />
      </CollapsibleCard>
    </div>

    <InventoryDetailModal
      :is-open="showItemModal"
      :inventory-item="selectedItem"
      @close="showItemModal = false"
    />
  </div>
</template>

<script>
import { ref, onMounted, watch, computed } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency, formatCurrencyWithDecimals } from '../pure/currency'
import { STATUS_CLASS, categoryPillStyle as buildPillStyle, countLowStock, getStockStatusKey, searchInventory, sortByStatus } from '../pure/inventory'
import { translateCategoryName } from '../pure/labels'
import InventoryDetailModal from '../components/InventoryDetailModal.vue'
import CollapsibleCard from '../components/ui/CollapsibleCard.vue'
import Tooltip from '../components/ui/Tooltip.vue'
import InfoTip from '../components/ui/InfoTip.vue'
import TruncatedText from '../components/ui/TruncatedText.vue'
import ExpandToggle from '../components/ui/ExpandToggle.vue'
import Pagination from '../components/ui/Pagination.vue'
import { usePagination, useLocalPagination } from '../composables/usePagination'
import { useExpandableRows } from '../composables/useDisclosure'

const getStockStatusClass = (item) => STATUS_CLASS[getStockStatusKey(item)]

export default {
  name: 'Inventory',
  components: {
    InventoryDetailModal,
    CollapsibleCard,
    Tooltip,
    InfoTip,
    TruncatedText,
    ExpandToggle,
    Pagination
  },
  setup() {
    const { t, currentCurrency, translateProductName, translateWarehouse } = useI18n()

    const formatMoney = (amount) => formatCurrencyWithDecimals(amount, currentCurrency.value, 2)
    const formatTotal = (amount) => formatCurrency(amount, currentCurrency.value)

    const loading = ref(true)
    const error = ref(null)
    const items = ref([])
    const searchQuery = ref('')
    const categoryColors = ref({})

    // Modal state
    const showItemModal = ref(false)
    const selectedItem = ref(null)

    // Use shared filters
    const { selectedLocation, selectedCategory, getCurrentFilters } = useFilters()


    const searchActive = computed(() => searchQuery.value.trim() !== '')

    const searchResults = computed(() => {
      if (!searchActive.value) {return items.value}
      return searchInventory(items.value, searchQuery.value, translateProductName)
    })

    const serverPage = usePagination(
      ({ page, pageSize }) => {
        const filters = getCurrentFilters()
        return api.getInventory({ warehouse: filters.warehouse, category: filters.category }, { page, pageSize })
      },
      { sources: [selectedLocation, selectedCategory] }
    )
    const localPage = useLocalPagination(searchResults)

    watch(searchQuery, () => localPage.reset())

    const filteredItems = computed(() => (
      searchActive.value ? localPage.pagedItems.value : sortByStatus(serverPage.items.value)
    ))
    const activePager = computed(() => (searchActive.value ? localPage.pager : serverPage.pager))

    const lowStockCount = computed(() => countLowStock(searchResults.value))

    const { isExpanded, toggle: toggleRow } = useExpandableRows()

    const loadInventory = async () => {
      try {
        loading.value = true
        error.value = null
        const filters = getCurrentFilters()
        // Inventory doesn't support month/status filters, only warehouse and category
        const [all] = await Promise.all([
          api.getInventory({ warehouse: filters.warehouse, category: filters.category }),
          serverPage.load()
        ])
        items.value = all
      } catch (err) {
        error.value = t('inventory.loadError', { detail: err.message })
      } finally {
        loading.value = false
      }
    }

    // Watch for filter changes and reload data
    watch([selectedLocation, selectedCategory], async () => {
      try {
        const filters = getCurrentFilters()
        items.value = await api.getInventory({ warehouse: filters.warehouse, category: filters.category })
      } catch (err) {
        error.value = t('inventory.loadError', { detail: err.message })
      }
    })

    const getStockStatus = (item) => {
      const key = getStockStatusKey(item)
      return t(`status.${key}`)
    }

    const translateCategory = (category) => translateCategoryName(category, t)

    const showItemDetail = (item) => {
      selectedItem.value = item
      showItemModal.value = true
    }

    const categoryPillStyle = (name) => buildPillStyle(categoryColors.value[name])

    const loadCategories = async () => {
      try {
        const list = await api.getCategories()
        categoryColors.value = Object.fromEntries(list.map(c => [c.name, c.color]))
      } catch (err) {
        console.error('Failed to load categories:', err)
      }
    }

    onMounted(() => {
      loadInventory()
      loadCategories()
    })

    return {
      t,
      loading,
      error,
      items,
      searchQuery,
      filteredItems,
      activePager,
      getStockStatus,
      getStockStatusClass,
      translateCategory,
      categoryPillStyle,
      showItemModal,
      selectedItem,
      showItemDetail,
      formatMoney,
      formatTotal,
      translateProductName,
      translateWarehouse,
      lowStockCount,
      isExpanded,
      toggleRow
    }
  }
}
</script>

<style scoped>
.page-header {
  margin-bottom: var(--space-6);
}

.page-header h2 {
  margin: 0;
}

.toggle-cell {
  width: 1%;
  white-space: nowrap;
  text-align: right;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 300px;
}

.clear-search-tip {
  position: absolute;
  right: 0.5rem;
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  width: 18px;
  height: 18px;
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: var(--space-2) 2.5rem var(--space-2) 2.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 0.875rem;
  color: var(--text);
  background: var(--bg);
  transition: all 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent);
  background: var(--surface);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 20%, var(--surface));
}

.search-input::placeholder {
  color: var(--text-muted);
}

.clear-search {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-1);
  background: transparent;
  border: none;
  border-radius: 4px;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.2s;
}

.clear-search:hover {
  background: var(--border);
  color: var(--text-muted);
}

.clear-search svg {
  width: 18px;
  height: 18px;
}

.loading,
.error {
  padding: var(--space-8);
  text-align: center;
  color: var(--text-muted);
}

.error {
  color: var(--danger);
}

.clickable-row {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.clickable-row:hover {
  background: color-mix(in srgb, var(--accent) 8%, var(--surface)) !important;
}

.empty-state {
  padding: var(--space-8);
  text-align: center;
  color: var(--text-muted);
}

.category-pill {
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}
</style>
