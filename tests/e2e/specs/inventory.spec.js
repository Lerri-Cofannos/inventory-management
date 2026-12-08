import {
  test,
  expect,
  money,
  pageHeading,
  modal,
  failRoute,
  trimmed,
  API_FAILURE_ALLOWLIST
} from '../support/fixtures.js'

const rows = (page) => page.locator('.inventory tbody tr.clickable-row')
const search = (page) => page.getByPlaceholder('Search by item name or SKU...')

const statusOf = (item) => {
  if (item.quantity_on_hand <= item.reorder_point) return 'Low Stock'
  if (item.quantity_on_hand <= item.reorder_point * 1.5) return 'Adequate'
  return 'In Stock'
}

test.describe('inventory', () => {
  test('rows show API values with correct stock status, low stock first', async ({ page, api }) => {
    const firstPage = await api.get('/api/inventory?page=1&page_size=10')
    await page.goto('/inventory')
    await expect(rows(page)).toHaveCount(firstPage.items.length)

    for (const item of firstPage.items) {
      const row = rows(page).filter({ has: page.getByRole('cell', { name: item.sku, exact: true }) })
      await expect(row).toHaveCount(1)
      await expect(row.locator('td').nth(2)).toHaveText(String(item.quantity_on_hand))
      await expect(row.locator('.badge')).toHaveText(statusOf(item))
    }

    const order = { 'Low Stock': 0, Adequate: 1, 'In Stock': 2 }
    const badges = trimmed(await rows(page).locator('.badge').allTextContents())
    const ranks = badges.map((b) => order[b])
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
  })

  test('search by SKU and by name filters across all pages, then clears', async ({ page, api }) => {
    const all = await api.get('/api/inventory')
    const target = all[all.length - 1]
    await page.goto('/inventory')
    await expect(page.getByRole('heading', { name: `Stock Levels (${all.length} SKUs)` })).toBeVisible()

    await search(page).fill(target.sku.toLowerCase())
    const bySku = all.filter((i) => i.sku.toLowerCase().includes(target.sku.toLowerCase()) || i.name.toLowerCase().includes(target.sku.toLowerCase()))
    await expect(rows(page)).toHaveCount(Math.min(bySku.length, 10))
    await expect(rows(page).filter({ hasText: target.sku })).toHaveCount(1)
    await expect(page.getByRole('heading', { name: `Stock Levels (${bySku.length} SKUs)` })).toBeVisible()

    const word = target.name.split(' ')[0].toLowerCase()
    await search(page).fill(word)
    const byName = all.filter((i) => i.name.toLowerCase().includes(word) || i.sku.toLowerCase().includes(word))
    await expect(page.getByRole('heading', { name: `Stock Levels (${byName.length} SKUs)` })).toBeVisible()
    await expect(rows(page)).toHaveCount(Math.min(byName.length, 10))
    const shown = trimmed(await rows(page).locator('td:first-child').allTextContents())
    for (const sku of shown) expect(byName.map((i) => i.sku)).toContain(sku)

    await page.getByRole('button', { name: 'Clear search' }).click()
    await expect(search(page)).toHaveValue('')
    await expect(page.getByRole('heading', { name: `Stock Levels (${all.length} SKUs)` })).toBeVisible()
    await expect(rows(page)).toHaveCount(Math.min(all.length, 10))
  })

  test('search with no match shows the empty state', async ({ page }) => {
    await page.goto('/inventory')
    await search(page).fill('zz-no-such-item-zz')
    await expect(page.getByRole('heading', { name: 'Stock Levels (0 SKUs)' })).toBeVisible()
    await expect(page.getByText('No items match your search or filters.')).toBeVisible()
    await expect(rows(page)).toHaveCount(0)
  })

  test('clicking a row opens the detail modal with API values', async ({ page, api }) => {
    const firstPage = await api.get('/api/inventory?page=1&page_size=10')
    const item = firstPage.items[0]
    await page.goto('/inventory')

    await rows(page).filter({ has: page.getByRole('cell', { name: item.sku, exact: true }) }).click()
    const dialog = modal(page, 'Inventory Item Details')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('.item-name')).toHaveText(item.name)
    await expect(dialog.locator('.item-sku')).toContainText(item.sku)
    await expect(dialog).toContainText(`${item.quantity_on_hand} units`)
    await expect(dialog).toContainText(`${item.reorder_point} units`)
    await expect(dialog).toContainText(money(item.unit_cost, { anchored: false }))
    await expect(dialog).toContainText(money(item.quantity_on_hand * item.unit_cost, { anchored: false }))
    await expect(dialog).toContainText(item.category)
    await expect(dialog).toContainText(item.warehouse)
    await expect(dialog).toContainText(statusOf(item))

    await dialog.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(dialog).toHaveCount(0)

    await rows(page).first().click()
    await expect(modal(page, 'Inventory Item Details')).toBeVisible()
    await page.getByRole('button', { name: 'Close dialog' }).click()
    await expect(modal(page, 'Inventory Item Details')).toHaveCount(0)
  })

  test('row expander reveals detail values without opening the modal', async ({ page, api }) => {
    const item = (await api.get('/api/inventory?page=1&page_size=10')).items[0]
    await page.goto('/inventory')
    const row = rows(page).filter({ has: page.getByRole('cell', { name: item.sku, exact: true }) })
    const toggle = row.locator('.expand-toggle')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(modal(page, 'Inventory Item Details')).toHaveCount(0)

    const detail = page.locator('.inventory tr.row-detail')
    await expect(detail).toHaveCount(1)
    await expect(detail).toContainText(money(item.unit_cost, { anchored: false }))
    await expect(detail).toContainText(money(item.quantity_on_hand * item.unit_cost, { anchored: false }))
    await expect(detail).toContainText(String(item.reorder_point))

    await toggle.click()
    await expect(detail).toHaveCount(0)
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('shows an error message when inventory fails to load', async ({ page }) => {
      await failRoute(page, /\/api\/inventory(\?.*)?$/)
      await page.goto('/inventory')
      await expect(pageHeading(page, 'Inventory')).toBeVisible()
      await expect(page.locator('.main-content .error')).toContainText('Failed to load inventory')
      await expect(rows(page)).toHaveCount(0)
    })
  })
})
