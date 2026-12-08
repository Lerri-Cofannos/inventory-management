import { describe, it, expect } from 'vitest'
import {
  localeTag, currencyForLocale, replacePlaceholders, translateKey,
  localeDisplayName, translateFromMap, translateWarehouseName
} from '../../../client/src/pure/i18n'

const translations = {
  en: { hello: 'Hello {name}', nested: { deep: 'Deep' }, onlyEn: 'English only', obj: { a: 1 } },
  ja: { hello: 'こんにちは {name}', nested: { deep: '深い' }, obj: { a: 1 } }
}

describe('locale helpers', () => {
  it('localeTag', () => {
    expect(localeTag('ja')).toBe('ja-JP')
    expect(localeTag('en')).toBe('en-US')
    expect(localeTag(undefined)).toBe('en-US')
  })
  it('currencyForLocale', () => {
    expect(currencyForLocale('ja')).toBe('JPY')
    expect(currencyForLocale('en')).toBe('USD')
  })
  it('localeDisplayName', () => {
    expect(localeDisplayName('en')).toBe('English')
    expect(localeDisplayName('ja')).toBe('日本語')
    expect(localeDisplayName('fr')).toBe('fr')
  })
})

describe('replacePlaceholders', () => {
  it('replaces known and keeps unknown placeholders', () => {
    expect(replacePlaceholders('a {x} {y}', { x: 1 })).toBe('a 1 {y}')
  })
  it('supports falsy values and default params', () => {
    expect(replacePlaceholders('{n}', { n: 0 })).toBe('0')
    expect(replacePlaceholders('{n}')).toBe('{n}')
  })
})

describe('translateKey', () => {
  it('translates with params', () => {
    expect(translateKey(translations, 'en', 'hello', { name: 'Bob' })).toBe('Hello Bob')
    expect(translateKey(translations, 'ja', 'nested.deep')).toBe('深い')
  })
  it('returns the key for a missing leaf even if English has it', () => {
    expect(translateKey(translations, 'ja', 'onlyEn')).toBe('onlyEn')
  })
  it('falls back to English when ja path is incomplete', () => {
    expect(translateKey(translations, 'ja', 'onlyEn.extra')).toBe('English only')
    expect(translateKey(translations, 'ja', 'nested.deep.more')).toBe('Deep')
  })
  it('returns the key when nothing matches', () => {
    expect(translateKey(translations, 'en', 'missing.key')).toBe('missing.key')
    expect(translateKey(translations, 'ja', 'missing.key')).toBe('missing.key')
    expect(translateKey(translations, 'en', 'obj')).toBe('obj')
    expect(translateKey(translations, 'en', 'obj.a.b')).toBe('obj.a.b')
  })
})

describe('translateFromMap', () => {
  const map = { Sensor: 'センサー' }
  it('translates in ja when mapped', () => {
    expect(translateFromMap(map, 'ja', 'Sensor')).toBe('センサー')
  })
  it('returns the name for en, unmapped or missing map', () => {
    expect(translateFromMap(map, 'en', 'Sensor')).toBe('Sensor')
    expect(translateFromMap(map, 'ja', 'Other')).toBe('Other')
    expect(translateFromMap(undefined, 'ja', 'Other')).toBe('Other')
  })
})

describe('translateWarehouseName', () => {
  it('is identity for en', () => {
    expect(translateWarehouseName('en', 'Tokyo')).toBe('Tokyo')
  })
  it('maps cities in ja', () => {
    expect(translateWarehouseName('ja', 'Tokyo')).toBe('東京')
    expect(translateWarehouseName('ja', 'London')).toBe('ロンドン')
    expect(translateWarehouseName('ja', 'San Francisco')).toBe('サンフランシスコ')
  })
  it('rewrites Warehouse prefix in ja', () => {
    expect(translateWarehouseName('ja', 'Warehouse A-01')).toBe('倉庫A-01')
  })
  it('keeps unknown names in ja', () => {
    expect(translateWarehouseName('ja', 'Depot')).toBe('Depot')
  })
})
