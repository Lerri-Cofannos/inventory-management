<script setup>
import { ref, watch, useSlots } from 'vue'
import { usePersistentToggle } from '../../composables/useDisclosure'

const props = defineProps({
  id: { type: String, required: true },
  title: { type: String, default: '' },
  defaultOpen: { type: Boolean, default: true },
  headingLevel: { type: Number, default: 3 }
})

const slots = useSlots()
const { isOpen, toggle } = usePersistentToggle(props.id, props.defaultOpen)
const rendered = ref(isOpen.value)
const bodyId = `collapse-body-${props.id.replaceAll(/[^a-zA-Z0-9_-]/ug, '-')}`

watch(isOpen, (open) => {
  if (open) {rendered.value = true}
})
</script>

<template>
  <section class="card collapsible-card" :class="{ collapsed: !isOpen }">
    <div class="card-header">
      <component :is="`h${Math.min(6, Math.max(1, headingLevel))}`" class="card-title collapsible-heading">
        <button
          type="button"
          class="collapsible-toggle"
          :aria-expanded="isOpen"
          :aria-controls="bodyId"
          @click="toggle"
        >
          <svg class="collapsible-chevron" :class="{ open: isOpen }" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
            <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <slot name="title">{{ title }}</slot>
        </button>
      </component>
      <div v-if="slots.info" class="collapsible-info"><slot name="info" /></div>
      <div v-if="slots.summary && !isOpen" class="collapsible-summary"><slot name="summary" /></div>
      <div v-if="slots.actions" class="collapsible-actions"><slot name="actions" /></div>
    </div>
    <div v-if="rendered" v-show="isOpen" :id="bodyId" class="collapsible-body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.card {
  min-width: 0;
}

.card-header {
  justify-content: flex-start;
  gap: var(--space-2);
}

.collapsed .card-header {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.collapsible-heading {
  margin: 0;
  flex: 0 1 auto;
  min-width: 0;
}

.collapsible-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: var(--radius);
}

.collapsible-toggle:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.collapsible-chevron {
  flex-shrink: 0;
  color: var(--text-muted);
  transition: transform 0.15s ease;
}

.collapsible-chevron.open {
  transform: rotate(90deg);
}

.collapsible-info {
  display: inline-flex;
  align-items: center;
}

.collapsible-summary {
  min-width: 0;
  color: var(--text-muted);
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.collapsible-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
</style>
