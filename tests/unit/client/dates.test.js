import { describe, it, expect } from 'vitest'
import {
  parseDate, parseLocalDate, formatLocaleDate, formatLocaleDateTime, formatDateShort,
  dayDiff, formatDueDate, taskStatusClass, taskStatusText
} from '../../../client/src/pure/dates'

const NOW = new Date(2025, 5, 15, 13, 45)
const t = (key, params) => (params ? `${key}:${params.count}` : key)
const ymd = (offset) => {
  const d = new Date(2025, 5, 15 + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

describe('parseDate', () => {
  it('returns null for falsy and invalid', () => {
    expect(parseDate('')).toBeNull()
    expect(parseDate(null)).toBeNull()
    expect(parseDate('nope')).toBeNull()
  })
  it('parses ISO strings', () => {
    expect(parseDate('2025-01-02T10:00:00Z').toISOString()).toBe('2025-01-02T10:00:00.000Z')
  })
  it('treats date-only as local midnight when requested', () => {
    const d = parseDate('2025-01-02', true)
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2025, 0, 2, 0])
  })
  it('keeps non date-only strings as is with localDateOnly', () => {
    expect(parseDate('2025-01-02T10:00:00Z', true).toISOString()).toBe('2025-01-02T10:00:00.000Z')
  })
})

describe('parseLocalDate', () => {
  it('rejects non strings and invalid', () => {
    expect(parseLocalDate(undefined)).toBeNull()
    expect(parseLocalDate(12)).toBeNull()
    expect(parseLocalDate('garbage')).toBeNull()
  })
  it('parses date-only locally', () => {
    const d = parseLocalDate('2025-03-09')
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2025, 2, 9])
  })
  it('parses datetimes', () => {
    expect(parseLocalDate('2025-03-09T08:00:00').getHours()).toBe(8)
  })
})

describe('formatLocaleDate', () => {
  const opts = { year: 'numeric', month: 'short', day: 'numeric' }
  it('returns dash for invalid', () => {
    expect(formatLocaleDate(null, 'en', opts)).toBe('-')
    expect(formatLocaleDate('bad', 'en', opts)).toBe('-')
  })
  it('formats en and ja', () => {
    expect(formatLocaleDate('2025-01-15', 'en', opts, true)).toBe('Jan 15, 2025')
    expect(formatLocaleDate('2025-01-15', 'ja', opts, true)).toBe('2025年1月15日')
  })
})

describe('formatLocaleDateTime', () => {
  it('returns dash for invalid', () => {
    expect(formatLocaleDateTime('', 'en')).toBe('-')
    expect(formatLocaleDateTime('bad', 'en')).toBe('-')
  })
  it('formats a datetime', () => {
    expect(formatLocaleDateTime('2025-01-15T10:30:00', 'en')).toContain('Jan 15, 2025')
  })
})

describe('formatDateShort', () => {
  it('formats MM/DD/YY', () => {
    expect(formatDateShort('2025-03-09')).toBe('03/09/25')
  })
  it('returns dash for invalid', () => {
    expect(formatDateShort('x')).toBe('-')
    expect(formatDateShort(null)).toBe('-')
  })
})

describe('dayDiff', () => {
  it('returns null for invalid', () => {
    expect(dayDiff('bad', NOW)).toBeNull()
    expect(dayDiff(undefined, NOW)).toBeNull()
  })
  it('computes day difference ignoring time of day', () => {
    expect(dayDiff(ymd(0), NOW)).toBe(0)
    expect(dayDiff(ymd(3), NOW)).toBe(3)
    expect(dayDiff(ymd(-2), NOW)).toBe(-2)
  })
})

describe('formatDueDate', () => {
  it('returns empty string for invalid', () => {
    expect(formatDueDate('bad', 'en', t, NOW)).toBe('')
  })
  it('uses relative labels', () => {
    expect(formatDueDate(ymd(0), 'en', t, NOW)).toBe('tasks.dueToday')
    expect(formatDueDate(ymd(1), 'en', t, NOW)).toBe('tasks.dueTomorrow')
    expect(formatDueDate(ymd(-1), 'en', t, NOW)).toBe('tasks.dueYesterday')
    expect(formatDueDate(ymd(-5), 'en', t, NOW)).toBe('tasks.daysAgo:5')
    expect(formatDueDate(ymd(4), 'en', t, NOW)).toBe('tasks.inDays:4')
  })
  it('uses a calendar date for far dates, with year only when different', () => {
    expect(formatDueDate('2025-07-20', 'en', t, NOW)).toBe('Jul 20')
    expect(formatDueDate('2026-07-20', 'en', t, NOW)).toBe('Jul 20, 2026')
    expect(formatDueDate('2025-07-20', 'ja', t, NOW)).toBe('7月20日')
  })
})

describe('task status', () => {
  it('completed wins', () => {
    expect(taskStatusClass(ymd(-9), 'completed', NOW)).toBe('completed')
    expect(taskStatusText(ymd(-9), 'completed', t, NOW)).toBe('tasks.statusCompleted')
  })
  it('invalid dates are upcoming', () => {
    expect(taskStatusClass('bad', 'pending', NOW)).toBe('upcoming')
  })
  it('overdue, urgent, upcoming', () => {
    expect(taskStatusClass(ymd(-1), 'pending', NOW)).toBe('overdue')
    expect(taskStatusText(ymd(-1), 'pending', t, NOW)).toBe('tasks.statusOverdue')
    expect(taskStatusClass(ymd(0), 'pending', NOW)).toBe('urgent')
    expect(taskStatusClass(ymd(1), 'pending', NOW)).toBe('urgent')
    expect(taskStatusText(ymd(1), 'pending', t, NOW)).toBe('tasks.statusDueSoon')
    expect(taskStatusClass(ymd(2), 'pending', NOW)).toBe('upcoming')
    expect(taskStatusText(ymd(2), 'pending', t, NOW)).toBe('tasks.statusUpcoming')
  })
})
