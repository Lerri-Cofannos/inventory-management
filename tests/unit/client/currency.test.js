import { describe, it, expect } from 'vitest'
import { formatCurrency, formatCurrencyWithDecimals, convertAmount } from '../../../client/src/pure/currency'

describe('formatCurrency', () => {
  it('formats USD with no decimals by default', () => {
    expect(formatCurrency(1234.56)).toBe('$1,235')
  })
  it('converts to JPY at 150', () => {
    expect(formatCurrency(10, 'JPY')).toBe('¥1,500')
  })
  it('handles zero', () => {
    expect(formatCurrency(0)).toBe('$0')
  })
})

describe('formatCurrencyWithDecimals', () => {
  it('uses requested decimals for USD', () => {
    expect(formatCurrencyWithDecimals(1234.5, 'USD', 2)).toBe('$1,234.50')
  })
  it('defaults to 0 decimals and USD', () => {
    expect(formatCurrencyWithDecimals(1234.5)).toBe('$1,235')
  })
  it('ignores decimals for JPY', () => {
    expect(formatCurrencyWithDecimals(1.234, 'JPY', 2)).toBe('¥185')
  })
})

describe('convertAmount', () => {
  it('returns USD unchanged', () => {
    expect(convertAmount(12.5)).toBe(12.5)
  })
  it('rounds JPY conversion', () => {
    expect(convertAmount(1.003, 'JPY')).toBe(150)
  })
})
