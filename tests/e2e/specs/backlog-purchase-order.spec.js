import {
  test,
  expect,
  money,
  pageHeading,
  expandCard,
  modal,
  failRoute,
  uniqueSuffix,
  API_FAILURE_ALLOWLIST
} from '../support/fixtures.js'

const statValue = (page, label) =>
  page.locator('.stat-card').filter({ has: page.getByText(label, { exact: true }) }).locator('.stat-value')

const shortageRow = (page, item) =>
  page
    .locator('.dashboard tbody tr.clickable-row')
    .filter({ hasText: item.order_id })
    .filter({ hasText: item.item_sku })

const openShortages = async (page, api) => {
  const backlog = await api.get('/api/backlog')
  await page.goto('/')
  await expect(pageHeading(page, 'Overview')).toBeVisible()
  await expandCard(page, `Inventory Shortages (${backlog.length})`)
  return backlog
}

const firstWithoutPurchaseOrder = async (api) => {
  const firstPage = await api.get('/api/backlog?page=1&page_size=10')
  const item = firstPage.items.find((i) => !i.has_purchase_order)
  expect(item, 'a backlog item without a purchase order is available').toBeTruthy()
  return item
}

test.describe('backlog page', () => {
  test('priority stats and rows match the API', async ({ page, api }) => {
    const backlog = await api.get('/api/backlog')
    await page.goto('/backlog')
    await expect(pageHeading(page, 'Backlog Management')).toBeVisible()

    await expect(statValue(page, 'High Priority')).toHaveText(String(backlog.filter((i) => i.priority === 'high').length))
    await expect(statValue(page, 'Medium Priority')).toHaveText(String(backlog.filter((i) => i.priority === 'medium').length))
    await expect(statValue(page, 'Low Priority')).toHaveText(String(backlog.filter((i) => i.priority === 'low').length))
    await expect(statValue(page, 'Total Backlog Items')).toHaveText(String(backlog.length))

    const rows = page.locator('.backlog-table tbody tr:not(.row-detail)')
    await expect(rows).toHaveCount(Math.min(backlog.length, 10))
    for (const item of backlog.slice(0, 10)) {
      const row = rows.filter({ hasText: item.order_id })
      await expect(row).toContainText(`${item.quantity_needed - item.quantity_available} units short`)
      await expect(row.locator('.badge').last()).toHaveText(item.priority[0].toUpperCase() + item.priority.slice(1))
    }

    const item = backlog[0]
    await rows.filter({ hasText: item.order_id }).locator('.expand-toggle').click()
    const detail = page.locator('.backlog-table tr.row-detail')
    await expect(detail).toContainText(item.item_sku)
    await expect(detail).toContainText(`${item.days_delayed} days`)
    await expect(detail).toContainText(String(item.quantity_needed))
    await expect(detail).toContainText(String(item.quantity_available))
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('shows an error when the backlog fails to load', async ({ page }) => {
      await failRoute(page, /\/api\/backlog(\?.*)?$/)
      await page.goto('/backlog')
      await expect(page.locator('.main-content .error')).toContainText('Failed to load backlog')
    })
  })
})

test.describe('purchase orders from inventory shortages', () => {
  // WARNING: purchase orders are shared in-memory server state and one per backlog item; keep these tests in one worker, in order
  test.describe.configure({ mode: 'default' })

  test('shortage row opens the detail modal with backlog values', async ({ page, api }) => {
    await openShortages(page, api)
    const item = (await api.get('/api/backlog?page=1&page_size=10')).items[0]
    await shortageRow(page, item).locator('td').first().click()

    const dialog = modal(page, 'Inventory Shortage Details')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText(item.item_sku)
    await expect(dialog).toContainText(item.order_id)
    await expect(dialog).toContainText(`${item.quantity_needed - item.quantity_available} units`)
    await expect(dialog).toContainText(`${item.days_delayed} days`)
    await expect(dialog).toContainText(item.has_purchase_order ? 'Created' : 'Not created')
    await dialog.getByRole('button', { name: 'Close', exact: true }).last().click()
    await expect(dialog).toHaveCount(0)
  })

  test('create purchase order form validates input before enabling submit', async ({ page, api }) => {
    const item = await firstWithoutPurchaseOrder(api)
    await openShortages(page, api)
    await shortageRow(page, item).getByRole('button', { name: 'Create PO' }).click()

    const dialog = modal(page, 'Create Purchase Order')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('.item-sku')).toHaveText(`SKU: ${item.item_sku}`)
    await expect(dialog.getByLabel('Quantity')).toHaveValue(String(item.quantity_needed - item.quantity_available))
    const submit = dialog.getByRole('button', { name: 'Create Purchase Order' })
    await expect(submit).toBeDisabled()

    await dialog.getByLabel('Supplier Name').fill('Validation Supplier')
    await expect(submit).toBeDisabled()
    await dialog.getByLabel('Unit Cost (USD)').fill('12.5')
    await expect(submit).toBeDisabled()
    await dialog.getByLabel('Expected Delivery').fill('2027-03-01')
    await expect(submit).toBeEnabled()

    await dialog.getByLabel('Quantity').fill('0')
    await expect(submit).toBeDisabled()
    await dialog.getByLabel('Quantity').fill('5')
    await dialog.getByLabel('Supplier Name').fill('   ')
    await expect(submit).toBeDisabled()

    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toHaveCount(0)
    const unchanged = await api.getRaw(`/api/purchase-orders/${item.id}`)
    expect(unchanged.status()).toBe(404)
  })

  test('create a purchase order, then view it from the shortage row', async ({ page, api }, testInfo) => {
    const item = await firstWithoutPurchaseOrder(api)
    const supplier = `E2E Supplier ${uniqueSuffix(testInfo)}`
    const notes = `Rush order ${uniqueSuffix(testInfo)}`
    const quantity = 7
    const unitCost = 42.75
    const deliveryDate = '2027-02-14'

    await openShortages(page, api)
    const row = shortageRow(page, item)
    await row.getByRole('button', { name: 'Create PO' }).click()

    const dialog = modal(page, 'Create Purchase Order')
    await dialog.getByLabel('Supplier Name').fill(supplier)
    await dialog.getByLabel('Quantity').fill(String(quantity))
    await dialog.getByLabel('Unit Cost (USD)').fill(String(unitCost))
    await dialog.getByLabel('Expected Delivery').fill(deliveryDate)
    await dialog.getByLabel('Notes').fill(notes)

    const responsePromise = page.waitForResponse(
      (r) => r.url().endsWith('/api/purchase-orders') && r.request().method() === 'POST'
    )
    await dialog.getByRole('button', { name: 'Create Purchase Order' }).click()
    expect((await responsePromise).status()).toBe(201)
    await expect(dialog).toHaveCount(0)

    await expect(row.getByRole('button', { name: 'View PO' })).toBeVisible()
    await expect(row.getByRole('button', { name: 'Create PO' })).toHaveCount(0)

    const stored = await api.get(`/api/purchase-orders/${item.id}`)
    expect(stored).toMatchObject({
      backlog_item_id: item.id,
      supplier_name: supplier,
      quantity,
      unit_cost: unitCost,
      expected_delivery_date: deliveryDate,
      status: 'Pending',
      notes
    })
    const backlog = await api.get('/api/backlog')
    expect(backlog.find((b) => b.id === item.id).has_purchase_order).toBe(true)

    const expectViewModal = async () => {
      const view = modal(page, 'Purchase Order')
      await expect(view).toBeVisible()
      await expect(view.locator('.item-sku')).toHaveText(`SKU: ${item.item_sku}`)
      const field = (label) =>
        view.locator('.info-item').filter({ has: page.getByText(label, { exact: true }) }).locator('.info-value')
      await expect(field('Supplier Name')).toHaveText(supplier)
      await expect(field('Status')).toHaveText('Pending')
      await expect(field('Quantity')).toHaveText(String(quantity))
      await expect(field('Unit Cost')).toHaveText(money(unitCost))
      await expect(field('Total')).toHaveText(money(quantity * unitCost))
      await expect(field('Expected Delivery')).toHaveText('Feb 14, 2027')
      await expect(field('Notes')).toHaveText(notes)
      await view.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(view).toHaveCount(0)
    }

    await row.getByRole('button', { name: 'View PO' }).click()
    await expectViewModal()

    await page.reload()
    await expect(pageHeading(page, 'Overview')).toBeVisible()
    await shortageRow(page, item).getByRole('button', { name: 'View PO' }).click()
    await expectViewModal()
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('a rejected purchase order keeps the form open with the server message', async ({ page, api }) => {
      const item = await firstWithoutPurchaseOrder(api)
      await page.route(/\/api\/purchase-orders$/, (route) =>
        route.request().method() === 'POST'
          ? route.fulfill({ status: 400, json: { detail: 'Supplier is blacklisted' } })
          : route.continue()
      )
      await openShortages(page, api)
      const row = shortageRow(page, item)
      await row.getByRole('button', { name: 'Create PO' }).click()

      const dialog = modal(page, 'Create Purchase Order')
      await dialog.getByLabel('Supplier Name').fill('Blocked Supplier')
      await dialog.getByLabel('Unit Cost (USD)').fill('3')
      await dialog.getByLabel('Expected Delivery').fill('2027-04-01')
      await dialog.getByRole('button', { name: 'Create Purchase Order' }).click()

      await expect(dialog.locator('.form-error')).toHaveText('Supplier is blacklisted')
      await expect(dialog.getByLabel('Supplier Name')).toHaveValue('Blocked Supplier')
      await dialog.getByRole('button', { name: 'Cancel' }).click()
      await expect(row.getByRole('button', { name: 'Create PO' })).toBeVisible()
      expect((await api.getRaw(`/api/purchase-orders/${item.id}`)).status()).toBe(404)
    })

    test('viewing a purchase order that fails to load shows an error', async ({ page, api }) => {
      const backlog = await api.get('/api/backlog?page=1&page_size=10')
      const withPo = backlog.items.find((i) => i.has_purchase_order)
      test.skip(!withPo, 'requires a backlog item with a purchase order (created by the previous test)')
      await failRoute(page, /\/api\/purchase-orders\/[^/]+$/)
      await openShortages(page, api)
      await shortageRow(page, withPo).getByRole('button', { name: 'View PO' }).click()
      const view = modal(page, 'Purchase Order')
      await expect(view.locator('.form-error')).toHaveText('Failed to load purchase order')
    })
  })
})
