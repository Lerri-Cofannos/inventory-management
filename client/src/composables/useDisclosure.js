import { ref } from 'vue'
import { storageKey, resolveStoredToggle, toggleSetMember } from '../pure/disclosure'

export function usePersistentToggle(id, defaultOpen = true) {
  let initial = defaultOpen
  try {
    initial = resolveStoredToggle(localStorage.getItem(storageKey(id)), defaultOpen)
  } catch {
    // localStorage unavailable
  }

  const isOpen = ref(initial)

  const toggle = () => {
    isOpen.value = !isOpen.value
    try {
      localStorage.setItem(storageKey(id), isOpen.value ? '1' : '0')
    } catch {
      // localStorage unavailable
    }
  }

  return { isOpen, toggle }
}

export function useExpandableRows() {
  const expanded = ref(new Set())

  const isExpanded = (key) => expanded.value.has(key)

  const toggle = (key) => {
    expanded.value = toggleSetMember(expanded.value, key)
  }

  const collapseAll = () => {
    expanded.value = new Set()
  }

  return { isExpanded, toggle, collapseAll }
}
