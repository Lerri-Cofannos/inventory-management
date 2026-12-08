import { describe, it, expect } from 'vitest'
import {
  toNumber, toRate, sumField, maxField, findMaxBy, parseQuarter, parseMonthString, formatQuarterLabel, formatMonthLabel,
  formatFulfillment, fulfillmentClass, changeDelta, formatChange, changeClass, formatGrowthRate, previousItem
} from '../../../client/src/pure/reports'

const t = (key, params) => (params ? `${key}|${JSON.stringify(params)}` : key)

describe('numbers', () => {
  it('toNumber', () => {
    expect(toNumber('12')).toBe(12)
    expect(toNumber('abc')).toBe(0)
    expect(toNumber(undefined)).toBe(0)
    expect(toNumber(Infinity)).toBe(0)
  })
  it('toRate', () => {
    expect(toRate(null)).toBeNull()
    expect(toRate(undefined)).toBeNull()
    expect(toRate('')).toBeNull()
    expect(toRate('x')).toBeNull()
    expect(toRate('95.5')).toBe(95.5)
  })
})

describe('aggregations', () => {
  const rows = [{ v: '1' }, { v: 5 }, { v: 'bad' }, {}]
  it('sumField / maxField', () => {
    expect(sumField(rows, 'v')).toBe(6)
    expect(maxField(rows, 'v')).toBe(5)
    expect(maxField([], 'v')).toBe(0)
  })
  it('findMaxBy', () => {
    expect(findMaxBy([], 'v')).toBeNull()
    expect(findMaxBy(rows, 'v')).toBe(rows[1])
  })
  it('previousItem', () => {
    const list = [{ month: 'a' }, { month: 'b' }]
    expect(previousItem(list, list[1], 'month')).toBe(list[0])
    expect(previousItem(list, list[0], 'month')).toBeNull()
    expect(previousItem(list, { month: 'zzz' }, 'month')).toBeNull()
  })
})

describe('labels', () => {
  it('parseQuarter', () => {
    expect(parseQuarter('Q2-2025')).toEqual({ quarter: '2', year: '2025' })
    expect(parseQuarter('Q5-2025')).toBeNull()
    expect(parseQuarter(null)).toBeNull()
  })
  it('parseMonthString', () => {
    expect(parseMonthString('2025-03')).toEqual({ monthKey: 'mar', year: '2025' })
    expect(parseMonthString('2025-13')).toBeNull()
    expect(parseMonthString('2025-00')).toBeNull()
    expect(parseMonthString(undefined)).toBeNull()
  })
  it('formatQuarterLabel', () => {
    expect(formatQuarterLabel('Q1-2025', t)).toBe('reports.quarterLabel|{"quarter":"1","year":"2025"}')
    expect(formatQuarterLabel('bad', t)).toBe('-')
  })
  it('formatMonthLabel', () => {
    expect(formatMonthLabel('2025-02', t)).toBe('reports.monthLabel|{"month":"months.feb","year":"2025"}')
    expect(formatMonthLabel('bad', t)).toBe('-')
  })
})

describe('fulfillment', () => {
  it('formatFulfillment', () => {
    expect(formatFulfillment(null)).toBe('-')
    expect(formatFulfillment('96.84')).toBe('96.8%')
  })
  it('fulfillmentClass', () => {
    expect(fulfillmentClass(null)).toBe('badge')
    expect(fulfillmentClass(90)).toBe('badge success')
    expect(fulfillmentClass(75)).toBe('badge warning')
    expect(fulfillmentClass(10)).toBe('badge danger')
  })
})

describe('change and growth', () => {
  const fmt = (n) => `$${n}`
  it('changeDelta', () => {
    expect(changeDelta('10', 4)).toBe(6)
  })
  it('formatChange', () => {
    expect(formatChange(5, 5, fmt)).toBe('$0')
    expect(formatChange(10, 4, fmt)).toBe('+$6')
    expect(formatChange(4, 10, fmt)).toBe('-$6')
  })
  it('changeClass', () => {
    expect(changeClass(2, 1)).toBe('positive-change')
    expect(changeClass(1, 2)).toBe('negative-change')
    expect(changeClass(1, 1)).toBe('')
  })
  it('formatGrowthRate', () => {
    expect(formatGrowthRate(10, 0, 'N/A')).toBe('N/A')
    expect(formatGrowthRate(110, 100, 'N/A')).toBe('+10.0%')
    expect(formatGrowthRate(90, 100, 'N/A')).toBe('-10.0%')
    expect(formatGrowthRate(100, 100, 'N/A')).toBe('0.0%')
  })
})
