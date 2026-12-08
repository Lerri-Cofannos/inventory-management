export const localeTag = (locale) => (locale === 'ja' ? 'ja-JP' : 'en-US')

export const currencyForLocale = (locale) => (locale === 'ja' ? 'JPY' : 'USD')

export const replacePlaceholders = (text, params = {}) =>
  text.replaceAll(/\{(\w+)\}/ug, (match, key) => (params[key] === undefined ? match : params[key]))

const walk = (root, keys) => {
  let value = root
  for (const k of keys) {
    if (value && typeof value === 'object') {
      value = value[k]
    } else {
      return { complete: false, value }
    }
  }
  return { complete: true, value }
}

export const translateKey = (translations, locale, key, params = {}) => {
  const keys = key.split('.')
  const primary = walk(translations[locale], keys)

  if (!primary.complete) {
    if (locale !== 'en') {
      const fallback = walk(translations.en, keys)
      if (fallback.value && typeof fallback.value === 'string') {
        return replacePlaceholders(fallback.value, params)
      }
    }
    return key
  }

  if (typeof primary.value === 'string') {
    return replacePlaceholders(primary.value, params)
  }
  return key
}

export const localeDisplayName = (locale) => {
  const names = { en: 'English', ja: '日本語' }
  return names[locale] || locale
}

export const translateFromMap = (map, locale, name) => {
  if (locale === 'ja' && map && map[name]) {return map[name]}
  return name
}

const CITY_MAP = {
  'San Francisco': 'サンフランシスコ',
  'London': 'ロンドン',
  'Tokyo': '東京'
}

export const translateWarehouseName = (locale, warehouseName) => {
  if (locale !== 'ja') {return warehouseName}
  if (CITY_MAP[warehouseName]) {return CITY_MAP[warehouseName]}
  if (warehouseName.startsWith('Warehouse ')) {
    return warehouseName.replace('Warehouse ', '倉庫')
  }
  return warehouseName
}
