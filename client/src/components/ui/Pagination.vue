<script setup>
import { computed } from 'vue'
import { useI18n } from '../../composables/useI18n'

const props = defineProps({
  pager: { type: Object, required: true }
})

const { t } = useI18n()

const from = computed(() => (props.pager.total === 0 ? 0 : (props.pager.page - 1) * props.pager.pageSize + 1))
const to = computed(() => Math.min(props.pager.page * props.pager.pageSize, props.pager.total))

const pages = computed(() => {
  const last = props.pager.totalPages
  const current = props.pager.page
  const set = new Set([1, last, current - 1, current, current + 1])
  const list = [...set].filter(p => p >= 1 && p <= last).toSorted((a, b) => a - b)
  const result = []
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) {
      result.push({ key: `gap-${list[i - 1]}`, gap: true })
    }
    result.push({ key: `page-${p}`, number: p })
  })
  return result
})

const onSize = (event) => props.pager.setPageSize(event.target.value)
</script>

<template>
  <nav v-if="pager.total > 0" class="pagination" :aria-label="t('pagination.nav')">
    <div class="pagination-summary">
      {{ t('pagination.showing', { from, to, total: pager.total }) }}
    </div>
    <div class="pagination-controls">
      <label class="pagination-size">
        <span>{{ t('pagination.rowsPerPage') }}</span>
        <select :value="pager.pageSize" @change="onSize">
          <option v-for="size in pager.pageSizeOptions" :key="size" :value="size">{{ size }}</option>
        </select>
      </label>
      <div class="pagination-pages">
        <button
          type="button"
          class="page-btn"
          :disabled="pager.page <= 1"
          @click="pager.setPage(pager.page - 1)"
        >
          {{ t('pagination.previous') }}
        </button>
        <template v-for="item in pages" :key="item.key">
          <span v-if="item.gap" class="page-gap" aria-hidden="true">&hellip;</span>
          <button
            v-else
            type="button"
            :class="['page-btn', 'page-number', { active: item.number === pager.page }]"
            :aria-label="t('pagination.page', { page: item.number })"
            :aria-current="item.number === pager.page ? 'page' : undefined"
            @click="pager.setPage(item.number)"
          >
            {{ item.number }}
          </button>
        </template>
        <button
          type="button"
          class="page-btn"
          :disabled="pager.page >= pager.totalPages"
          @click="pager.setPage(pager.page + 1)"
        >
          {{ t('pagination.next') }}
        </button>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-top: var(--space-4);
  font-size: 14px;
  color: var(--text-muted);
}

.pagination-controls {
  display: flex;
  flex-wrap: nowrap;
  margin-left: auto;
  white-space: nowrap;
  align-items: center;
  gap: var(--space-4);
}

.pagination-size {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.pagination-size select {
  height: 32px;
  padding: 0 var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-size: 14px;
}

.pagination-pages {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.page-btn {
  min-width: 32px;
  height: 32px;
  padding: 0 var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-size: 14px;
  cursor: pointer;
}

.page-btn.page-number {
  padding: 0 var(--space-2);
}

.page-btn:hover:not(:disabled):not(.active) {
  background: var(--bg);
}

.page-btn.active {
  background: var(--text);
  border-color: var(--text);
  color: var(--surface);
  cursor: default;
}

.page-btn:disabled {
  color: var(--text-muted);
  opacity: 0.5;
  cursor: not-allowed;
}

.page-btn:focus-visible,
.pagination-size select:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.page-gap {
  min-width: 24px;
  text-align: center;
}
</style>
