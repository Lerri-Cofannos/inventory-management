import { describe, it, expect } from 'vitest'
import {
  MONTH_KEYS, MONTH_NAMES, translateCategoryName, translateSpendingCategory, translatePriorityLabel,
  translateMonthName, translateStockLevelLabel, translatePeriodLabel, orderStatusLabel, orderStatusClass,
  stockBadgeClass, productStockBadgeClass, translatePurchaseOrderStatus
} from '../../../client/src/pure/labels'

const t = (key) => `[${key}]`

describe('labels', () => {
  it('month constants align', () => {
    expect(MONTH_KEYS).toHaveLength(12)
    expect(MONTH_NAMES).toHaveLength(12)
  })
  it('translateCategoryName', () => {
    expect(translateCategoryName('Sensors', t)).toBe('[categories.sensors]')
    expect(translateCategoryName('Power Supplies', t)).toBe('[categories.powerSupplies]')
    expect(translateCategoryName('Other', t)).toBe('Other')
  })
  it('translateSpendingCategory', () => {
    expect(translateSpendingCategory('Raw Materials', t)).toBe('[spendingCategories.rawMaterials]')
    expect(translateSpendingCategory('Actuators', t)).toBe('[categories.actuators]')
    expect(translateSpendingCategory('Zzz', t)).toBe('Zzz')
  })
  it('translatePriorityLabel', () => {
    expect(translatePriorityLabel('high', t)).toBe('[priority.high]')
    expect(translatePriorityLabel('Medium', t)).toBe('[priority.medium]')
    expect(translatePriorityLabel('LOW', t)).toBe('LOW')
    expect(translatePriorityLabel(undefined, t)).toBeUndefined()
  })
  it('translateMonthName', () => {
    expect(translateMonthName('Mar', t)).toBe('[months.mar]')
    expect(translateMonthName('Foo', t)).toBe('Foo')
  })
  it('translateStockLevelLabel', () => {
    expect(translateStockLevelLabel('In Stock', t)).toBe('[status.inStock]')
    expect(translateStockLevelLabel('Low Stock', t)).toBe('[status.lowStock]')
    expect(translateStockLevelLabel('Unknown', t)).toBe('Unknown')
  })
  it('translatePeriodLabel', () => {
    expect(translatePeriodLabel('Next 3 months', 'en')).toBe('Next 3 months')
    expect(translatePeriodLabel('Next 3 months', 'ja')).toBe('次の3か月')
    expect(translatePeriodLabel('Next 1 month', 'ja')).toBe('次の1か月')
    expect(translatePeriodLabel('30 days', 'ja')).toBe('30日間')
    expect(translatePeriodLabel('1 day', 'ja')).toBe('1日')
    expect(translatePeriodLabel('Q1 2025', 'ja')).toBe('第1四半期 2025')
    expect(translatePeriodLabel('Q2', 'ja')).toBe('第2四半期')
    expect(translatePeriodLabel('Q3', 'ja')).toBe('第3四半期')
    expect(translatePeriodLabel('Q4', 'ja')).toBe('第4四半期')
  })
  it('orderStatusLabel falls back to raw status when key is missing', () => {
    expect(orderStatusLabel('Shipped', t)).toBe('[status.shipped]')
    expect(orderStatusLabel('Weird', (k) => k)).toBe('Weird')
  })
  it('orderStatusClass', () => {
    expect(orderStatusClass('Delivered')).toBe('success')
    expect(orderStatusClass('Shipped')).toBe('info')
    expect(orderStatusClass('Processing')).toBe('warning')
    expect(orderStatusClass('Backordered')).toBe('danger')
    expect(orderStatusClass('x')).toBe('info')
  })
  it('stock badge classes', () => {
    expect(stockBadgeClass('In Stock')).toBe('success')
    expect(stockBadgeClass('Low Stock')).toBe('warning')
    expect(stockBadgeClass('Unknown')).toBe('danger')
    expect(productStockBadgeClass('In Stock')).toBe('success')
    expect(productStockBadgeClass('Low Stock')).toBe('warning')
    expect(productStockBadgeClass('Out of Stock')).toBe('danger')
    expect(productStockBadgeClass('Unknown')).toBe('info')
  })
  it('translatePurchaseOrderStatus', () => {
    expect(translatePurchaseOrderStatus('Pending', t)).toBe('[purchaseOrder.statuses.pending]')
    expect(translatePurchaseOrderStatus('received', t)).toBe('received')
    expect(translatePurchaseOrderStatus(undefined, t)).toBeUndefined()
  })
})
