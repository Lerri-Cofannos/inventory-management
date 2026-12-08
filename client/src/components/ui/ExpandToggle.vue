<script setup>
import { computed } from 'vue'
import Tooltip from './Tooltip.vue'
import { useI18n } from '../../composables/useI18n'

const props = defineProps({
  expanded: { type: Boolean, default: false },
  label: { type: String, default: '' }
})

const emit = defineEmits(['toggle'])
const { t } = useI18n()

const text = computed(() => props.label || (props.expanded ? t('common.hideDetails') : t('common.showDetails')))
</script>

<template>
  <Tooltip :text="text">
    <button
      type="button"
      class="expand-toggle"
      :class="{ expanded }"
      :aria-expanded="expanded"
      :aria-label="text"
      @click.stop="emit('toggle')"
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </Tooltip>
</template>

<style scoped>
.expand-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text-muted);
  cursor: pointer;
}

.expand-toggle:hover {
  color: var(--text);
  background: var(--bg);
}

.expand-toggle:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.expand-toggle svg {
  transition: transform 0.15s ease;
}

.expand-toggle.expanded svg {
  transform: rotate(180deg);
}
</style>
