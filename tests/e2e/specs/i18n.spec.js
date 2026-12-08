import { test, expect, usd, jpy, navLink, pageHeading } from '../support/fixtures.js'

const JA_PAGES = [
  { link: '概要', path: '/', heading: '概要' },
  { link: '在庫', path: '/inventory', heading: '在庫' },
  { link: 'カテゴリ', path: '/categories', heading: 'カテゴリ' },
  { link: '注文', path: '/orders', heading: '注文' },
  { link: '財務', path: '/spending', heading: '財務ダッシュボード' },
  { link: '需要予測', path: '/demand', heading: '需要予測' },
  { link: '補充', path: '/restocking', heading: '補充発注' },
  { link: 'レポート', path: '/reports', heading: 'パフォーマンスレポート' }
]

const UNTRANSLATED_KEY = /\b(nav|dashboard|inventory|orders|filters|status|common|finance|reports|demand|restockingPage|categoriesPage|backlog|tasks|pagination|profile|months|priority)\.[a-zA-Z]+/

const switchLanguage = async (page, from, to) => {
  await page.getByRole('button', { name: new RegExp(from) }).click()
  await page.locator('.language-switcher .dropdown-item').filter({ hasText: to }).click()
  await expect(page.getByRole('button', { name: new RegExp(to) })).toBeVisible()
}

const kpiValue = (page, label) =>
  page.locator('.kpi-card').filter({ has: page.getByText(label, { exact: true }) }).locator('.kpi-value')

test.describe('language switch', () => {
  test('switching to Japanese translates shell, filters and converts currency', async ({ page, api }) => {
    const summary = await api.get('/api/dashboard/summary')
    await page.goto('/')
    await expect(kpiValue(page, 'Revenue (Orders) YTD')).toHaveText(usd(Math.round(summary.total_orders_value)))

    await switchLanguage(page, 'English', '日本語')

    await expect(pageHeading(page, '概要')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: '触媒コンポーネンツ' })).toBeVisible()
    for (const { link } of JA_PAGES) await expect(navLink(page, link)).toBeVisible()
    for (const label of ['期間', '場所', 'カテゴリ', '注文ステータス']) {
      await expect(page.locator('.filter-group label', { hasText: label })).toBeVisible()
    }
    await expect(page.locator('.filter-group', { hasText: '期間' }).locator('option').first()).toHaveText('すべての月')
    await expect(page.getByRole('button', { name: /田中 太郎/ })).toBeVisible()
    await expect(kpiValue(page, '収益（注文）年初来')).toHaveText(jpy(Math.round(summary.total_orders_value)))
    expect(await page.evaluate(() => localStorage.getItem('app-locale'))).toBe('ja')
  })

  test('Japanese persists across reload and every view renders translated', async ({ page }) => {
    await page.goto('/')
    await switchLanguage(page, 'English', '日本語')
    await page.reload()
    await expect(pageHeading(page, '概要')).toBeVisible()

    for (const route of JA_PAGES) {
      await test.step(route.path, async () => {
        await navLink(page, route.link).click()
        await expect(pageHeading(page, route.heading)).toBeVisible()
        await expect(page.locator('.main-content .loading')).toHaveCount(0)
        await expect(page.locator('.main-content .error')).toHaveCount(0)
        const text = await page.locator('.main-content').innerText()
        expect(text, `untranslated i18n key on ${route.path}`).not.toMatch(UNTRANSLATED_KEY)
      })
    }
  })

  test('inventory in Japanese shows translated statuses, counts and pagination', async ({ page, api }) => {
    const all = await api.get('/api/inventory')
    await page.goto('/inventory')
    await switchLanguage(page, 'English', '日本語')
    await expect(page.getByRole('heading', { name: `在庫レベル (${all.length} SKU)` })).toBeVisible()
    const badges = page.locator('.inventory tbody tr.clickable-row .badge')
    await expect(badges.first()).toBeVisible()
    for (const text of await badges.allTextContents()) {
      expect(['在庫あり', '在庫僅少', '適量']).toContain(text.trim())
    }
    await expect(page.getByRole('navigation', { name: 'ページネーション' })).toContainText(
      `${all.length}件中 1–10件を表示`
    )
  })

  test('switching back to English restores labels and USD', async ({ page, api }) => {
    const summary = await api.get('/api/dashboard/summary')
    await page.goto('/')
    await switchLanguage(page, 'English', '日本語')
    await expect(pageHeading(page, '概要')).toBeVisible()
    await switchLanguage(page, '日本語', 'English')
    await expect(pageHeading(page, 'Overview')).toBeVisible()
    await expect(navLink(page, 'Inventory')).toBeVisible()
    await expect(kpiValue(page, 'Revenue (Orders) YTD')).toHaveText(usd(Math.round(summary.total_orders_value)))
    expect(await page.evaluate(() => localStorage.getItem('app-locale'))).toBe('en')
  })
})
