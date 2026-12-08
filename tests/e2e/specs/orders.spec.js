import {
  test,
  expect,
  money,
  pageHeading,
  expandCard,
  failRoute,
  API_FAILURE_ALLOWLIST
} from '../support/fixtures.js'

const orderRows = (page) =>
  page.locator('.orders-table tbody tr').filter({ has: page.locator('.col-order-number') })

const fmtDate = (value) =>
  new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

test.describe('orders', () => {
  test('rows display API values and expand to show line items', async ({ page, api }) => {
    const firstPage = await api.get('/api/orders?page=1&page_size=10')
    const order = firstPage.items[0]
    await page.goto('/orders')
    await expect(pageHeading(page, 'Orders')).toBeVisible()

    const row = orderRows(page).filter({ hasText: order.order_number })
    await expect(row).toHaveCount(1)
    await expect(row.locator('.col-customer')).toContainText(order.customer)
    await expect(row.locator('.col-status .badge')).toHaveText(order.status)
    await expect(row.locator('.col-value')).toHaveText(money(order.total_value))

    await row.locator('.expand-toggle').click()
    const detail = page.locator('.orders-table tr.row-detail')
    await expect(detail).toHaveCount(1)
    await expect(detail).toContainText(fmtDate(order.order_date))
    await expect(detail).toContainText(fmtDate(order.expected_delivery))
    for (const item of order.items) {
      await expect(detail).toContainText(item.name)
      await expect(detail).toContainText(
        new RegExp(`Qty: ${item.quantity} @ ${money(item.unit_price, { anchored: false }).source}`)
      )
    }
  })

  test('submitted orders card shows the empty state', async ({ page }) => {
    await page.route(/\/api\/restocking\/orders(\?.*)?$/, (route) => {
      const paged = new URL(route.request().url()).searchParams.has('page')
      return route.fulfill({
        json: paged ? { items: [], total: 0, page: 1, page_size: 10, total_pages: 1 } : []
      })
    })
    await page.goto('/orders')
    await expect(page.getByRole('heading', { name: 'Submitted Orders (0)' })).toBeVisible()
    await expandCard(page, 'Submitted Orders (0)')
    await expect(page.getByText('No submitted restocking orders yet.')).toBeVisible()
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('shows an error when orders fail to load', async ({ page }) => {
      await failRoute(page, /\/api\/orders(\?.*)?$/)
      await page.goto('/orders')
      await expect(page.locator('.main-content .error')).toContainText('Failed to load orders')
      await expect(page.locator('.orders-table')).toHaveCount(0)
    })

    test('shows an error inside the submitted orders card when restock orders fail', async ({ page }) => {
      await failRoute(page, /\/api\/restocking\/orders(\?.*)?$/)
      await page.goto('/orders')
      await expect(page.locator('.orders-table')).toBeVisible()
      await expandCard(page, /^Submitted Orders/)
      await expect(page.locator('.submitted-orders .error')).toContainText('Failed to load submitted orders')
    })
  })
})
