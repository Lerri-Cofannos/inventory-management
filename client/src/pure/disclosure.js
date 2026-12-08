export const storageKey = (id) => `ui.collapse.${id}`

export const resolveStoredToggle = (stored, defaultOpen) => {
  if (stored === '1') {return true}
  if (stored === '0') {return false}
  return defaultOpen
}

export const toggleSetMember = (set, key) => {
  const next = new Set(set)
  if (next.has(key)) {next.delete(key)}
  else {next.add(key)}
  return next
}
