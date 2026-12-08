import { ref, computed } from 'vue'
import en from '../locales/en'
import ja from '../locales/ja'
import {
  currencyForLocale,
  localeDisplayName,
  translateFromMap,
  translateKey,
  translateWarehouseName
} from '../pure/i18n'

const translations = {
  en,
  ja
}

// Load saved locale from localStorage, default to 'en'
const savedLocale = localStorage.getItem('app-locale') || 'en'
const currentLocale = ref(savedLocale)

// Currency is automatically set based on locale (en -> USD, ja -> JPY)
const currentCurrency = computed(() => {
  return currencyForLocale(currentLocale.value)
})

const t = (key, params = {}) => translateKey(translations, currentLocale.value, key, params)

const setLocale = (locale) => {
  if (translations[locale]) {
    currentLocale.value = locale
    localStorage.setItem('app-locale', locale)
  }
}

const availableLocales = computed(() => Object.keys(translations))

const localeName = computed(() => localeDisplayName(currentLocale.value))

// Translate product names
const translateProductName = (productName) =>
  translateFromMap(translations.ja.productNames, currentLocale.value, productName)

// Translate customer names
const translateCustomerName = (customerName) =>
  translateFromMap(translations.ja.customerNames, currentLocale.value, customerName)

// Translate warehouse names
const translateWarehouse = (warehouseName) =>
  translateWarehouseName(currentLocale.value, warehouseName)

const currentLocaleReadonly = computed(() => currentLocale.value)

export function useI18n() {
  return {
    t,
    setLocale,
    currentLocale: currentLocaleReadonly,
    currentCurrency,
    availableLocales,
    localeName,
    translateProductName,
    translateCustomerName,
    translateWarehouse
  }
}
