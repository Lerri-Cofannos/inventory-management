import { test as base, expect } from '@playwright/test'

export const usd = (amount) => `$${amount.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
export const usd2 = (amount) =>
  `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const jpy = (amount) => `¥${Math.round(amount * 150).toLocaleString('ja-JP')}`

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Same amount rendered either as whole dollars or with cents; the value is still checked exactly
export const money = (amount, { anchored = true } = {}) => {
  const body = `(${escapeRe(usd(amount))}|${escapeRe(usd2(amount))})`
  return new RegExp(anchored ? `^\\s*${body}\\s*$` : body)
}

export const statValue = (page, label, scope = page) =>
  scope
    .locator('.stat-card')
    .filter({ has: page.getByText(label, { exact: true }) })
    .locator('.stat-value')

export const uniqueSuffix = (testInfo) =>
  `${testInfo.workerIndex}-${testInfo.retry}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

export const test = base.extend({
  consoleErrorAllowlist: [null, { option: true }],

  api: async ({ request }, use, testInfo) => {
    const apiUrl = testInfo.config.metadata.apiUrl
    await use({
      url: (path) => `${apiUrl}${path}`,
      get: async (path) => {
        const response = await request.get(`${apiUrl}${path}`)
        expect(response.ok(), `GET ${path} -> ${response.status()}`).toBeTruthy()
        return response.json()
      },
      getRaw: (path) => request.get(`${apiUrl}${path}`)
    })
  },

  consoleErrors: [
    async ({ page, consoleErrorAllowlist }, use) => {
      const errors = []
      const allowed = (text) => Boolean(consoleErrorAllowlist && consoleErrorAllowlist.test(text))
      page.on('console', (message) => {
        if (message.type() === 'error' && !allowed(message.text())) errors.push(`console.error: ${message.text()}`)
      })
      page.on('pageerror', (error) => {
        if (!allowed(error.message)) errors.push(`pageerror: ${error.message}`)
      })
      await use(errors)
      expect(errors, 'no unexpected console errors or uncaught exceptions').toEqual([])
    },
    { auto: true }
  ]
})

export { expect }

export const API_FAILURE_ALLOWLIST = /status of (400|500)|Failed to|AxiosError|Request failed/i

export const filterSelect = (page, label) => page.locator('.filter-group', { hasText: label }).locator('select')

export const navLink = (page, name) => page.locator('.sidebar').getByRole('link', { name, exact: true })

export const pageHeading = (page, name) => page.getByRole('heading', { level: 2, name, exact: true })

export const cardToggle = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' })

export const expandCard = async (page, name) => {
  const toggle = cardToggle(page, name)
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
}

export const pagination = (page, scope = page) => scope.getByRole('navigation', { name: 'Pagination' })

export const modal = (page, title) =>
  page.locator('.modal-container').filter({ has: page.getByRole('heading', { name: title, exact: true }) })

export const failRoute = async (page, pattern, detail = 'Simulated failure') => {
  await page.route(pattern, (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ detail }) })
  )
}

export const trimmed = (texts) => texts.map((text) => text.trim())
