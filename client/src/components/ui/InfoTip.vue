<script setup>
import Tooltip from './Tooltip.vue'
import { useI18n } from '../../composables/useI18n'

defineProps({
  text: { type: String, default: '' },
  label: { type: String, default: '' },
  placement: { type: String, default: 'top' }
})

const { t } = useI18n()
</script>

<template>
  <Tooltip :text="text" :placement="placement">
    <button type="button" class="info-tip" :aria-label="label || t('common.moreInfo')">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5" />
        <circle cx="8" cy="4.9" r="0.9" fill="currentColor" />
        <path d="M8 7.2v4.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none" />
      </svg>
    </button>
  </Tooltip>
</template>

<style scoped>
.info-tip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  background: none;
  color: var(--text-muted);
  border-radius: 50%;
  cursor: help;
}

.info-tip:hover {
  color: var(--text);
}

.info-tip:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
</style>
