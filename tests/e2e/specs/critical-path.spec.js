import { test, expect } from '@playwright/test'

const filterSelect = (page, label) =>
  page.locator('.filter-group', { hasText: label }).locator('select')

const navLink = (page, name) =>
  page.locator('.sidebar').getByRole('link', { name, exact: true })

test('critical path: overview, filtered inventory, filtered orders', async ({ page, request }, testInfo) => {
  const apiUrl = testInfo.config.metadata.apiUrl
  const fetchJson = async (path) => {
    const response = await request.get(`${apiUrl}${path}`)
    expect(response.ok()).toBeTruthy()
    return response.json()
  }

  const allInventory = await fetchJson('/api/inventory')
  const tokyoInventory = await fetchJson('/api/inventory?warehouse=Tokyo')
  const tokyoOrders = await fetchJson('/api/orders?warehouse=Tokyo')
  const tokyoDeliveredOrders = await fetchJson('/api/orders?warehouse=Tokyo&status=delivered')

  expect(tokyoInventory.length).toBeGreaterThan(0)
  expect(tokyoInventory.length).toBeLessThan(allInventory.length)
  expect(tokyoDeliveredOrders.length).toBeGreaterThan(0)
  expect(tokyoDeliveredOrders.length).toBeLessThan(tokyoOrders.length)

  await test.step('overview loads KPIs from the API', async () => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 2, name: 'Overview' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Key Performance Indicators' })).toBeVisible()
    await expect(page.locator('.kpi-card').first()).toBeVisible()
    await expect(page.locator('.main-content .error')).toHaveCount(0)
  })

  await test.step('inventory lists every SKU, then only the selected warehouse', async () => {
    await navLink(page, 'Inventory').click()
    await expect(page).toHaveURL(/\/inventory$/)

    const rows = page.locator('.inventory tbody tr')
    await expect(page.getByRole('heading', { name: `Stock Levels (${allInventory.length} SKUs)` })).toBeVisible()
    await expect(rows).toHaveCount(allInventory.length)

    await filterSelect(page, 'Location').selectOption('Tokyo')

    await expect(page.getByRole('heading', { name: `Stock Levels (${tokyoInventory.length} SKUs)` })).toBeVisible()
    await expect(rows).toHaveCount(tokyoInventory.length)
    const displayedSkus = await rows.locator('td:first-child').allTextContents()
    expect(displayedSkus.map((sku) => sku.trim()).sort()).toEqual(tokyoInventory.map((item) => item.sku).sort())
  })

  await test.step('orders keep the warehouse filter and apply the status filter', async () => {
    await navLink(page, 'Orders').click()
    await expect(page).toHaveURL(/\/orders$/)
    await expect(filterSelect(page, 'Location')).toHaveValue('Tokyo')

    const rows = page.locator('.orders-table tbody tr')
    await expect(page.getByRole('heading', { name: `All Orders (${tokyoOrders.length})` })).toBeVisible()
    await expect(rows).toHaveCount(tokyoOrders.length)

    await filterSelect(page, 'Order Status').selectOption('delivered')

    await expect(page.getByRole('heading', { name: `All Orders (${tokyoDeliveredOrders.length})` })).toBeVisible()
    await expect(rows).toHaveCount(tokyoDeliveredOrders.length)
    await expect(rows.locator('.col-status .badge').filter({ hasNotText: 'Delivered' })).toHaveCount(0)
  })
})
