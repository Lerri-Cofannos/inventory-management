<script setup>
import { ref } from 'vue'
import Tooltip from './Tooltip.vue'

defineProps({
  text: { type: String, default: '' },
  maxWidth: { type: String, default: '220px' }
})

const el = ref(null)
const truncated = ref(false)

const check = () => {
  const node = el.value
  truncated.value = Boolean(node) && node.scrollWidth > node.clientWidth
}
</script>

<template>
  <Tooltip :text="text" :disabled="!truncated">
    <span
      ref="el"
      class="truncated-text"
      :style="{ maxWidth }"
      @mouseenter="check"
      @focusin="check"
    >{{ text }}</span>
  </Tooltip>
</template>

<style scoped>
.truncated-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
