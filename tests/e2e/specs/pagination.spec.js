import { test, expect, filterSelect, pageHeading, trimmed } from '../support/fixtures.js'

const nav = (page) => page.getByRole('navigation', { name: 'Pagination' })
const pageButton = (page, n) => nav(page).getByRole('button', { name: `Page ${n}`, exact: true })

const inventorySkus = async (page) =>
  trimmed(await page.locator('.inventory tbody tr.clickable-row td:first-child').allTextContents()).sort()

const orderNumbers = async (page) =>
  trimmed(await page.locator('.orders-table tbody td.col-order-number').allTextContents()).sort()

test.describe('pagination', () => {
  test('inventory pages through server results with summary and controls', async ({ page, api }) => {
    const all = await api.get('/api/inventory')
    expect(all.length).toBeGreaterThan(20)
    const lastPage = Math.ceil(all.length / 10)
    await page.goto('/inventory')
    await expect(pageHeading(page, 'Inventory')).toBeVisible()

    const previous = nav(page).getByRole('button', { name: 'Previous' })
    const next = nav(page).getByRole('button', { name: 'Next' })

    await expect(nav(page)).toContainText(`Showing 1–10 of ${all.length}`)
    await expect(previous).toBeDisabled()
    await expect(next).toBeEnabled()
    await expect(pageButton(page, 1)).toHaveAttribute('aria-current', 'page')
    expect(await inventorySkus(page)).toEqual((await api.get('/api/inventory?page=1&page_size=10')).items.map((i) => i.sku).sort())

    await next.click()
    await expect(nav(page)).toContainText(`Showing 11–20 of ${all.length}`)
    await expect(pageButton(page, 2)).toHaveAttribute('aria-current', 'page')
    await expect(pageButton(page, 1)).not.toHaveAttribute('aria-current', 'page')
    await expect(previous).toBeEnabled()
    const page2 = (await api.get('/api/inventory?page=2&page_size=10')).items.map((i) => i.sku).sort()
    await expect.poll(() => inventorySkus(page)).toEqual(page2)

    await pageButton(page, lastPage).click()
    const lastCount = all.length - (lastPage - 1) * 10
    await expect(nav(page)).toContainText(`Showing ${(lastPage - 1) * 10 + 1}–${all.length} of ${all.length}`)
    await expect(page.locator('.inventory tbody tr.clickable-row')).toHaveCount(lastCount)
    await expect(next).toBeDisabled()

    await previous.click()
    await expect(pageButton(page, lastPage - 1)).toHaveAttribute('aria-current', 'page')

    await nav(page).getByLabel('Rows per page').selectOption('25')
    await expect(nav(page)).toContainText(`Showing 1–25 of ${all.length}`)
    await expect(page.locator('.inventory tbody tr.clickable-row')).toHaveCount(25)
    const big = (await api.get('/api/inventory?page=1&page_size=25')).items.map((i) => i.sku).sort()
    await expect.poll(() => inventorySkus(page)).toEqual(big)
  })

  test('changing a filter resets inventory to page 1', async ({ page, api }) => {
    const london = await api.get('/api/inventory?warehouse=London')
    await page.goto('/inventory')
    await nav(page).getByRole('button', { name: 'Next' }).click()
    await expect(pageButton(page, 2)).toHaveAttribute('aria-current', 'page')

    await filterSelect(page, 'Location').selectOption('London')
    await expect(nav(page)).toContainText(`Showing 1–${Math.min(10, london.length)} of ${london.length}`)
    await expect(pageButton(page, 1)).toHaveAttribute('aria-current', 'page')
    const expected = (await api.get('/api/inventory?warehouse=London&page=1&page_size=10')).items.map((i) => i.sku).sort()
    await expect.poll(() => inventorySkus(page)).toEqual(expected)
  })

  test('inventory search paginates locally', async ({ page, api }) => {
    const all = await api.get('/api/inventory')
    const matching = (term) => all.filter((i) => i.name.toLowerCase().includes(term) || i.sku.toLowerCase().includes(term))
    const term = ['e', 'o', 'a', 'r', 's', 'i'].find((t) => matching(t).length > 10 && matching(t).length < all.length)
    test.skip(!term, 'needs a search term with more than one page but fewer results than the full list')
    const matches = matching(term)
    await page.goto('/inventory')
    await page.getByPlaceholder('Search by item name or SKU...').fill(term)
    await expect(nav(page)).toContainText(`Showing 1–10 of ${matches.length}`)
    await nav(page).getByRole('button', { name: 'Next' }).click()
    await expect(nav(page)).toContainText(`Showing 11–${Math.min(20, matches.length)} of ${matches.length}`)
    const shown = await inventorySkus(page)
    for (const sku of shown) expect(matches.map((i) => i.sku)).toContain(sku)
  })

  test('orders paginate with ellipsis and jump to the last page', async ({ page, api }) => {
    const all = await api.get('/api/orders')
    const lastPage = Math.ceil(all.length / 10)
    expect(lastPage).toBeGreaterThan(4)
    await page.goto('/orders')
    await expect(nav(page)).toContainText(`Showing 1–10 of ${all.length}`)
    await expect(nav(page).locator('.page-gap')).toHaveCount(1)
    await expect(pageButton(page, lastPage)).toBeVisible()
    await expect(pageButton(page, 3)).toHaveCount(0)

    await pageButton(page, lastPage).click()
    await expect(nav(page)).toContainText(`Showing ${(lastPage - 1) * 10 + 1}–${all.length} of ${all.length}`)
    await expect(nav(page).getByRole('button', { name: 'Next' })).toBeDisabled()
    const expected = (await api.get(`/api/orders?page=${lastPage}&page_size=10`)).items.map((o) => o.order_number).sort()
    await expect.poll(() => orderNumbers(page)).toEqual(expected)

    await pageButton(page, lastPage - 1).click()
    await expect(nav(page).locator('.page-gap')).toHaveCount(1)
    await expect(pageButton(page, lastPage - 1)).toHaveAttribute('aria-current', 'page')
  })

  test('single-page lists disable both directions', async ({ page, api }) => {
    const backlog = await api.get('/api/backlog')
    test.skip(backlog.length > 10, 'backlog spans several pages')
    await page.goto('/backlog')
    await expect(nav(page)).toContainText(`Showing 1–${backlog.length} of ${backlog.length}`)
    await expect(nav(page).getByRole('button', { name: 'Previous' })).toBeDisabled()
    await expect(nav(page).getByRole('button', { name: 'Next' })).toBeDisabled()
  })
})
