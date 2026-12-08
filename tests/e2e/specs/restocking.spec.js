import {
  test,
  expect,
  money,
  pageHeading,
  expandCard,
  failRoute,
  API_FAILURE_ALLOWLIST
} from '../support/fixtures.js'

const slider = (page) => page.getByRole('slider', { name: 'Budget' })

const setBudget = (page, value) =>
  slider(page).evaluate((el, v) => {
    el.value = String(v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)

const statValue = (page, label) =>
  page.locator('.stat-card').filter({ has: page.getByText(label, { exact: true }) }).locator('.stat-value')

const recommendationRows = (page) => page.locator('.restocking table tbody tr:not(.row-detail)')

const expectRecommendation = async (page, api, budget) => {
  const rec = await api.get(`/api/restocking/recommendations?budget=${budget}`)
  await expect(page.locator('.budget-value')).toHaveText(money(budget))
  await expect(statValue(page, 'Budget')).toHaveText(money(rec.budget))
  await expect(statValue(page, 'Total Cost')).toHaveText(money(rec.total_cost))
  await expect(statValue(page, 'Remaining')).toHaveText(money(rec.remaining_budget))
  await expect(page.getByRole('heading', { name: `Recommended Items (${rec.items.length})` })).toBeVisible()
  expect(rec.total_cost).toBeLessThanOrEqual(budget)

  const firstPage = rec.items.slice(0, 10)
  await expect(recommendationRows(page)).toHaveCount(firstPage.length)
  for (const [index, item] of firstPage.entries()) {
    const cells = recommendationRows(page).nth(index).locator('td')
    await expect(cells.nth(0)).toHaveText(item.item_sku)
    await expect(cells.nth(2)).toHaveText(item.quantity.toLocaleString('en-US'))
    await expect(cells.nth(3)).toHaveText(money(item.total_cost))
  }
  return rec
}

test.describe('restocking', () => {
  // WARNING: restock orders are shared in-memory server state; keep this file's tests in one worker, in order
  test.describe.configure({ mode: 'default' })

  test('recommendations follow the budget slider and match the API', async ({ page, api }) => {
    await page.goto('/restocking')
    await expect(pageHeading(page, 'Restocking')).toBeVisible()
    await expect(slider(page)).toHaveValue('25000')
    const small = await expectRecommendation(page, api, 25000)
    expect(small.items.length).toBeGreaterThan(0)
    await expect(page.getByRole('button', { name: 'Place Order' })).toBeEnabled()

    await setBudget(page, 150000)
    const large = await expectRecommendation(page, api, 150000)
    expect(large.total_cost).toBeGreaterThanOrEqual(small.total_cost)
  })

  test('zero budget shows the empty state and disables ordering', async ({ page, api }) => {
    await page.goto('/restocking')
    await expect(recommendationRows(page).first()).toBeVisible()
    await setBudget(page, 0)
    await expectRecommendation(page, api, 0)
    await expect(page.getByText('No items recommended for this budget.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Place Order' })).toBeDisabled()
  })

  test('expanding a recommendation shows category, unit cost and lead time', async ({ page, api }) => {
    const rec = await api.get('/api/restocking/recommendations?budget=25000')
    const item = rec.items[0]
    await page.goto('/restocking')
    await recommendationRows(page).first().locator('.expand-toggle').click()
    const detail = page.locator('.restocking tr.row-detail')
    await expect(detail).toContainText(item.category)
    await expect(detail).toContainText(money(item.unit_cost, { anchored: false }))
    await expect(detail).toContainText(String(item.lead_time_days))
  })

  test('placing an order confirms it and lists it in submitted orders', async ({ page, api }) => {
    const budget = 50000
    await page.goto('/restocking')
    await expect(recommendationRows(page).first()).toBeVisible()
    await setBudget(page, budget)
    const rec = await expectRecommendation(page, api, budget)

    const responsePromise = page.waitForResponse(
      (r) => r.url().includes('/api/restocking/orders') && r.request().method() === 'POST'
    )
    await page.getByRole('button', { name: 'Place Order' }).click()
    const response = await responsePromise
    expect(response.status()).toBe(201)
    const created = await response.json()

    expect(created.total_cost).toBeCloseTo(rec.total_cost, 2)
    expect(created.items.map((i) => [i.item_sku, i.quantity])).toEqual(rec.items.map((i) => [i.item_sku, i.quantity]))
    expect(created.status).toBe('Submitted')

    const confirmation = page.locator('.confirmation')
    await expect(confirmation).toContainText(`Order ${created.order_number} placed.`)
    const expected = new Date(`${created.expected_delivery}T00:00:00`).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
    await expect(confirmation).toContainText(`Expected delivery: ${expected}.`)
    await expect(page.getByRole('button', { name: 'Place Order' })).toBeDisabled()

    const stored = await api.get('/api/restocking/orders')
    expect(stored.find((o) => o.order_number === created.order_number)).toMatchObject({
      id: created.id,
      total_cost: created.total_cost
    })

    await page.getByRole('link', { name: 'View submitted orders' }).click()
    await expect(page).toHaveURL(/\/orders$/)
    await expect(pageHeading(page, 'Orders')).toBeVisible()
    await expect(page.getByRole('heading', { name: `Submitted Orders (${stored.length})` })).toBeVisible()
    await expandCard(page, `Submitted Orders (${stored.length})`)

    const row = page.locator('.restock-table tbody tr').filter({ hasText: created.order_number })
    await expect(row).toHaveCount(1)
    await expect(row).toContainText(money(created.total_cost, { anchored: false }))
    await expect(row.locator('.badge')).toHaveText('Submitted')
    await row.locator('.expand-toggle').click()
    const detail = page.locator('.restock-table tr.row-detail')
    await expect(detail).toContainText(String(created.items.length))
    await expect(detail).toContainText(String(created.lead_time_days))
    await expect(detail).toContainText(expected)
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('shows an error when recommendations fail to load', async ({ page }) => {
      await failRoute(page, /\/api\/restocking\/recommendations/, 'Recommendation engine down')
      await page.goto('/restocking')
      await expect(page.locator('.restocking .error')).toHaveText(
        'Failed to load recommendations: Recommendation engine down'
      )
    })

    test('shows an error and no confirmation when placing the order fails', async ({ page, api }) => {
      await page.route(/\/api\/restocking\/orders$/, (route) =>
        route.request().method() === 'POST'
          ? route.fulfill({ status: 500, json: { detail: 'Supplier unavailable' } })
          : route.continue()
      )
      const before = await api.get('/api/restocking/orders')
      await page.goto('/restocking')
      await expect(recommendationRows(page).first()).toBeVisible()
      await page.getByRole('button', { name: 'Place Order' }).click()
      await expect(page.locator('.restocking .error')).toHaveText('Failed to place order: Supplier unavailable')
      await expect(page.locator('.confirmation')).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Place Order' })).toBeEnabled()
      expect(await api.get('/api/restocking/orders')).toHaveLength(before.length)
    })
  })
})
