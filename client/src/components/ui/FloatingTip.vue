<script setup>
import { ref, watch, nextTick, computed } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 }
})

const MARGIN = 8
const OFFSET = 12
const el = ref(null)
const pos = ref({ top: 0, left: 0 })

const update = async () => {
  if (!props.visible) {return}
  await nextTick()
  const node = el.value
  const w = node ? node.offsetWidth : 0
  const h = node ? node.offsetHeight : 0
  let left = props.x + OFFSET
  let top = props.y - OFFSET - h
  if (left + w > window.innerWidth - MARGIN) {left = props.x - OFFSET - w}
  left = Math.max(MARGIN, Math.min(left, window.innerWidth - w - MARGIN))
  if (top < MARGIN) {top = props.y + OFFSET}
  top = Math.max(MARGIN, Math.min(top, window.innerHeight - h - MARGIN))
  pos.value = { top, left }
}

watch(() => [props.visible, props.x, props.y], update, { immediate: true })

const style = computed(() => ({ top: `${Math.round(pos.value.top)}px`, left: `${Math.round(pos.value.left)}px` }))
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" ref="el" role="tooltip" class="ui-tooltip" :style="style">
      <slot />
    </div>
  </Teleport>
</template>
