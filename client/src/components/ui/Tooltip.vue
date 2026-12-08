<script>
let tooltipCounter = 0
</script>

<script setup>
import { ref, nextTick, onBeforeUnmount, watch } from 'vue'

const props = defineProps({
  text: { type: String, default: '' },
  placement: { type: String, default: 'top' },
  disabled: { type: Boolean, default: false }
})

const id = `ui-tooltip-${++tooltipCounter}`
const MARGIN = 8
const GAP = 8
const triggerEl = ref(null)
const tipEl = ref(null)
const visible = ref(false)
const style = ref({ top: '0px', left: '0px' })
let showTimer = null

const position = () => {
  const trigger = triggerEl.value
  const tip = tipEl.value
  if (!trigger || !tip) {return}
  const r = trigger.getBoundingClientRect()
  const tw = tip.offsetWidth
  const th = tip.offsetHeight
  let place = props.placement === 'bottom' ? 'bottom' : 'top'
  const roomTop = r.top - GAP - th >= MARGIN
  const roomBottom = r.bottom + GAP + th <= window.innerHeight - MARGIN
  if (place === 'top' && !roomTop && roomBottom) {place = 'bottom'}
  else if (place === 'bottom' && !roomBottom && roomTop) {place = 'top'}
  const top = place === 'top' ? r.top - GAP - th : r.bottom + GAP
  let left = r.left + r.width / 2 - tw / 2
  left = Math.max(MARGIN, Math.min(left, window.innerWidth - tw - MARGIN))
  style.value = { top: `${Math.round(top)}px`, left: `${Math.round(left)}px` }
}

const onViewportChange = () => {
  if (visible.value) {hide()}
}

const show = async () => {
  if (props.disabled || !props.text) {return}
  visible.value = true
  await nextTick()
  position()
}

const hide = () => {
  clearTimeout(showTimer)
  visible.value = false
}

const onEnter = () => {
  clearTimeout(showTimer)
  showTimer = setTimeout(show, 150)
}

const onKeydown = (e) => {
  if (e.key === 'Escape') {hide()}
}

watch(visible, (v) => {
  if (v) {
    window.addEventListener('scroll', onViewportChange, true)
    window.addEventListener('resize', onViewportChange)
  } else {
    window.removeEventListener('scroll', onViewportChange, true)
    window.removeEventListener('resize', onViewportChange)
  }
})

watch(() => [props.disabled, props.text], () => {
  if (props.disabled || !props.text) {hide()}
})

onBeforeUnmount(() => {
  hide()
  window.removeEventListener('scroll', onViewportChange, true)
  window.removeEventListener('resize', onViewportChange)
})
</script>

<template>
  <span
    ref="triggerEl"
    class="ui-tooltip-trigger"
    :aria-describedby="visible ? id : undefined"
    @mouseenter="onEnter"
    @mouseleave="hide"
    @focusin="show"
    @focusout="hide"
    @keydown="onKeydown"
  >
    <slot />
    <Teleport to="body">
      <div v-if="visible" :id="id" ref="tipEl" role="tooltip" class="ui-tooltip" :style="style">{{ text }}</div>
    </Teleport>
  </span>
</template>

<style scoped>
.ui-tooltip-trigger {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
}
</style>

<style>
.ui-tooltip {
  position: fixed;
  z-index: 10000;
  max-width: 280px;
  padding: 6px 10px;
  background: var(--text, #0f172a);
  color: #ffffff;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.4;
  text-transform: none;
  letter-spacing: normal;
  border-radius: var(--radius, 8px);
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.25);
  pointer-events: none;
  overflow-wrap: anywhere;
}
</style>
