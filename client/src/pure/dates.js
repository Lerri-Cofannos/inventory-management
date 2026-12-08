import { localeTag } from './i18n'

const MS_PER_DAY = 1000 * 60 * 60 * 24
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/u

// Date-only strings are parsed as UTC by Date, so force local midnight
export const parseDate = (value, localDateOnly = false) => {
  if (!value) {return null}
  const date = localDateOnly && DATE_ONLY.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value)
  return isNaN(date.getTime()) ? null : date
}

export const parseLocalDate = (dateString) => {
  if (typeof dateString !== 'string') {return null}
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(dateString)
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(dateString)
  return isNaN(date.getTime()) ? null : date
}

export const formatLocaleDate = (value, locale, options, localDateOnly = false) => {
  const date = parseDate(value, localDateOnly)
  if (!date) {return '-'}
  return date.toLocaleDateString(localeTag(locale), options)
}

export const formatLocaleDateTime = (value, locale) => {
  const date = parseDate(value)
  if (!date) {return '-'}
  return date.toLocaleString(localeTag(locale), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export const formatDateShort = (dateString) => {
  const date = parseLocalDate(dateString)
  if (!date) {return '-'}
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')
  const year = date.getFullYear().toString().slice(-2)
  return `${month}/${day}/${year}`
}

export const dayDiff = (dateString, now = new Date()) => {
  const due = parseDate(dateString, true)
  if (!due) {return null}
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)
  return Math.round((due - today) / MS_PER_DAY)
}

export const formatDueDate = (dateString, locale, t, now = new Date()) => {
  const date = parseDate(dateString, true)
  const diffDays = dayDiff(dateString, now)
  if (!date || diffDays === null) {return ''}

  if (diffDays === 0) {return t('tasks.dueToday')}
  if (diffDays === 1) {return t('tasks.dueTomorrow')}
  if (diffDays === -1) {return t('tasks.dueYesterday')}
  if (diffDays < 0) {return t('tasks.daysAgo', { count: Math.abs(diffDays) })}
  if (diffDays < 7) {return t('tasks.inDays', { count: diffDays })}

  return date.toLocaleDateString(localeTag(locale), {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
  })
}

export const taskStatusClass = (dueDate, status, now = new Date()) => {
  if (status === 'completed') {return 'completed'}
  const diffDays = dayDiff(dueDate, now)
  if (diffDays === null) {return 'upcoming'}
  if (diffDays < 0) {return 'overdue'}
  if (diffDays <= 1) {return 'urgent'}
  return 'upcoming'
}

export const taskStatusText = (dueDate, status, t, now = new Date()) => {
  if (status === 'completed') {return t('tasks.statusCompleted')}
  const statusClass = taskStatusClass(dueDate, status, now)
  if (statusClass === 'overdue') {return t('tasks.statusOverdue')}
  if (statusClass === 'urgent') {return t('tasks.statusDueSoon')}
  return t('tasks.statusUpcoming')
}
