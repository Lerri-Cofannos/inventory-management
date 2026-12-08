import { ref } from 'vue'

const storageKey = (id) => `ui.collapse.${id}`

export function usePersistentToggle(id, defaultOpen = true) {
  let initial = defaultOpen
  try {
    const stored = localStorage.getItem(storageKey(id))
    if (stored === '1') initial = true
    else if (stored === '0') initial = false
  } catch (e) {
    // localStorage unavailable
  }

  const isOpen = ref(initial)

  const toggle = () => {
    isOpen.value = !isOpen.value
    try {
      localStorage.setItem(storageKey(id), isOpen.value ? '1' : '0')
    } catch (e) {
      // localStorage unavailable
    }
  }

  return { isOpen, toggle }
}

export function useExpandableRows() {
  const expanded = ref(new Set())

  const isExpanded = (key) => expanded.value.has(key)

  const toggle = (key) => {
    const next = new Set(expanded.value)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    expanded.value = next
  }

  const collapseAll = () => {
    expanded.value = new Set()
  }

  return { isExpanded, toggle, collapseAll }
}
