import { test, expect, usd, filterSelect, navLink, pageHeading, trimmed } from '../support/fixtures.js'

test('critical path: overview, filtered inventory, filtered orders', async ({ page, api }) => {
  const summary = await api.get('/api/dashboard/summary')
  const allInventory = await api.get('/api/inventory')
  const tokyoInventory = await api.get('/api/inventory?warehouse=Tokyo')
  const tokyoInventoryPage = await api.get('/api/inventory?warehouse=Tokyo&page=1&page_size=10')
  const tokyoOrders = await api.get('/api/orders?warehouse=Tokyo')
  const tokyoDeliveredOrders = await api.get('/api/orders?warehouse=Tokyo&status=delivered')
  const tokyoDeliveredPage = await api.get('/api/orders?warehouse=Tokyo&status=delivered&page=1&page_size=10')

  expect(tokyoInventory.length).toBeGreaterThan(0)
  expect(tokyoInventory.length).toBeLessThan(allInventory.length)
  expect(tokyoDeliveredOrders.length).toBeGreaterThan(0)
  expect(tokyoDeliveredOrders.length).toBeLessThan(tokyoOrders.length)

  await test.step('overview loads KPIs from the API', async () => {
    await page.goto('/')
    await expect(pageHeading(page, 'Overview')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Key Performance Indicators' })).toHaveAttribute('aria-expanded', 'true')
    await expect(
      page.locator('.kpi-card').filter({ hasText: 'Revenue (Orders) YTD' }).locator('.kpi-value')
    ).toHaveText(usd(Math.round(summary.total_orders_value)))
    await expect(page.locator('.main-content .error')).toHaveCount(0)
  })

  await test.step('inventory counts every SKU, then only the selected warehouse', async () => {
    await navLink(page, 'Inventory').click()
    await expect(page).toHaveURL(/\/inventory$/)

    const rows = page.locator('.inventory tbody tr.clickable-row')
    await expect(page.getByRole('heading', { name: `Stock Levels (${allInventory.length} SKUs)` })).toBeVisible()
    await expect(rows).toHaveCount(Math.min(allInventory.length, 10))

    await filterSelect(page, 'Location').selectOption('Tokyo')

    await expect(page.getByRole('heading', { name: `Stock Levels (${tokyoInventory.length} SKUs)` })).toBeVisible()
    await expect(rows).toHaveCount(tokyoInventoryPage.items.length)
    await expect
      .poll(async () => trimmed(await rows.locator('td:first-child').allTextContents()).sort())
      .toEqual(tokyoInventoryPage.items.map((item) => item.sku).sort())
  })

  await test.step('orders keep the warehouse filter and apply the status filter', async () => {
    await navLink(page, 'Orders').click()
    await expect(page).toHaveURL(/\/orders(\?|$)/)
    await expect(filterSelect(page, 'Location')).toHaveValue('Tokyo')

    const rows = page.locator('.orders-table tbody tr').filter({ has: page.locator('td.col-order-number') })
    await expect(page.getByRole('heading', { name: `All Orders (${tokyoOrders.length})` })).toBeVisible()
    await expect(rows).toHaveCount(Math.min(tokyoOrders.length, 10))

    await filterSelect(page, 'Order Status').selectOption('delivered')

    await expect(page.getByRole('heading', { name: `All Orders (${tokyoDeliveredOrders.length})` })).toBeVisible()
    await expect(rows).toHaveCount(tokyoDeliveredPage.items.length)
    await expect(rows.locator('.col-status .badge').filter({ hasNotText: 'Delivered' })).toHaveCount(0)
    await expect
      .poll(async () => trimmed(await rows.locator('td.col-order-number').allTextContents()).sort())
      .toEqual(tokyoDeliveredPage.items.map((o) => o.order_number).sort())
  })
})
