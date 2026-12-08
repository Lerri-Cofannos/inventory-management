import { describe, it, expect } from 'vitest'
import {
  isPurchaseOrderFormValid, buildPurchaseOrderPayload, errorDetail, buildRestockPayload, canSubmitRestock,
  normalizeNewTask, parseMoneyNumber
} from '../../../client/src/pure/forms'

const valid = { supplierName: ' Acme ', quantity: 5, unitCost: 2.5, expectedDeliveryDate: '2025-01-01', notes: '  hi  ' }

describe('isPurchaseOrderFormValid', () => {
  it('accepts a valid form', () => {
    expect(isPurchaseOrderFormValid(valid)).toBe(true)
    expect(isPurchaseOrderFormValid({ ...valid, unitCost: 0 })).toBe(true)
  })
  it.each([
    ['blank supplier', { supplierName: '   ' }],
    ['zero quantity', { quantity: 0 }],
    ['fractional quantity', { quantity: 1.5 }],
    ['string quantity', { quantity: '5' }],
    ['empty unit cost', { unitCost: '' }],
    ['negative unit cost', { unitCost: -1 }],
    ['NaN unit cost', { unitCost: NaN }],
    ['missing date', { expectedDeliveryDate: '' }]
  ])('rejects %s', (_, patch) => {
    expect(isPurchaseOrderFormValid({ ...valid, ...patch })).toBe(false)
  })
})

describe('payload builders', () => {
  it('buildPurchaseOrderPayload trims and nulls empty notes', () => {
    expect(buildPurchaseOrderPayload(7, valid)).toEqual({
      backlog_item_id: 7, supplier_name: 'Acme', quantity: 5, unit_cost: 2.5, expected_delivery_date: '2025-01-01', notes: 'hi'
    })
    expect(buildPurchaseOrderPayload(7, { ...valid, notes: '   ' }).notes).toBeNull()
  })
  it('buildRestockPayload', () => {
    expect(buildRestockPayload(100, [{ item_sku: 'A', quantity: 2, extra: 1 }])).toEqual({ budget: 100, items: [{ item_sku: 'A', quantity: 2 }] })
  })
})

describe('errorDetail', () => {
  it('returns string detail', () => {
    expect(errorDetail({ response: { data: { detail: 'Nope' } } }, 'fb')).toBe('Nope')
  })
  it('falls back for non strings and missing', () => {
    expect(errorDetail({ response: { data: { detail: [{}] } } }, 'fb')).toBe('fb')
    expect(errorDetail(new Error('x'), 'fb')).toBe('fb')
    expect(errorDetail(null, 'fb')).toBe('fb')
  })
})

describe('canSubmitRestock', () => {
  const ok = { itemCount: 1, submitting: false, loading: false, confirmation: null }
  it('allows when ready', () => {
    expect(canSubmitRestock(ok)).toBe(true)
  })
  it.each([
    { itemCount: 0 }, { submitting: true }, { loading: true }, { confirmation: { id: 1 } }
  ])('blocks for %o', (patch) => {
    expect(canSubmitRestock({ ...ok, ...patch })).toBeFalsy()
  })
})

describe('normalizeNewTask', () => {
  it('trims title', () => {
    expect(normalizeNewTask({ title: ' x ', priority: 'low', dueDate: '2025-01-01' })).toEqual({ title: 'x', priority: 'low', dueDate: '2025-01-01' })
  })
  it('returns null when incomplete', () => {
    expect(normalizeNewTask({ title: '  ', priority: 'low', dueDate: '2025-01-01' })).toBeNull()
    expect(normalizeNewTask({ title: 'x', priority: 'low', dueDate: '' })).toBeNull()
  })
})

describe('parseMoneyNumber', () => {
  it('parses numbers and rejects NaN', () => {
    expect(parseMoneyNumber('12.5')).toBe(12.5)
    expect(parseMoneyNumber('abc')).toBeNull()
    expect(parseMoneyNumber(undefined)).toBeNull()
  })
})
