import { describe, it, expect } from 'vitest'
import { getInitials, localizeUser, hasTask, toggleTaskStatus, removeTask } from '../../../client/src/pure/auth'

describe('auth helpers', () => {
  it('getInitials', () => {
    expect(getInitials('john doe')).toBe('JD')
    expect(getInitials('Madonna')).toBe('M')
  })
  const tasks = [{ id: 1, status: 'pending' }, { id: 2, status: 'completed' }]
  const titles = { 1: { en: 'One', ja: '一' }, 2: { en: 'Two', ja: '二' } }
  it('localizeUser en', () => {
    const user = localizeUser({ id: 7 }, tasks, titles, 'en')
    expect(user).toMatchObject({ id: 7, name: 'John Doe', location: 'San Francisco' })
    expect(user.tasks.map(t => t.title)).toEqual(['One', 'Two'])
  })
  it('localizeUser ja', () => {
    const user = localizeUser({ id: 7 }, tasks, titles, 'ja')
    expect(user.name).toBe('田中 太郎')
    expect(user.jobTitle).toBe('オペレーションマネージャー')
    expect(user.department).toBe('サプライチェーン運営部')
    expect(user.location).toBe('サンフランシスコ')
    expect(user.tasks.map(t => t.title)).toEqual(['一', '二'])
  })
  it('hasTask / removeTask', () => {
    expect(hasTask(tasks, 1)).toBe(true)
    expect(hasTask(tasks, 9)).toBe(false)
    expect(removeTask(tasks, 1)).toEqual([{ id: 2, status: 'completed' }])
    expect(tasks).toHaveLength(2)
  })
  it('toggleTaskStatus', () => {
    expect(toggleTaskStatus('pending')).toBe('completed')
    expect(toggleTaskStatus('completed')).toBe('pending')
  })
})
