import { describe, it, expect } from 'vitest'
import { storageKey, resolveStoredToggle, toggleSetMember } from '../../../client/src/pure/disclosure'

describe('disclosure', () => {
  it('builds storage key', () => {
    expect(storageKey('a.b')).toBe('ui.collapse.a.b')
  })
  it('resolves stored values', () => {
    expect(resolveStoredToggle('1', false)).toBe(true)
    expect(resolveStoredToggle('0', true)).toBe(false)
    expect(resolveStoredToggle(null, true)).toBe(true)
    expect(resolveStoredToggle('junk', false)).toBe(false)
  })
  it('toggles set membership immutably', () => {
    const original = new Set(['a'])
    const added = toggleSetMember(original, 'b')
    expect([...added]).toEqual(['a', 'b'])
    expect([...original]).toEqual(['a'])
    expect([...toggleSetMember(added, 'a')]).toEqual(['b'])
  })
})
