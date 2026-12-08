import { test, expect, filterSelect, navLink, pageHeading, modal, expandCard, money } from '../support/fixtures.js'

const FILTER_LABELS = ['Time Period', 'Location', 'Category', 'Order Status']
const NOT_APPLICABLE = 'Not applicable on this page'

const filterGroup = (page, label) => page.locator('.filter-group', { hasText: label })

test.describe('filters in the URL', () => {
  test('filters survive a reload and are restored from a shared link', async ({ page }) => {
    await page.goto('/orders')
    await filterSelect(page, 'Time Period').selectOption('2025-05')
    await filterSelect(page, 'Location').selectOption('Tokyo')
    await filterSelect(page, 'Category').selectOption('Sensors')
    await filterSelect(page, 'Order Status').selectOption('shipped')
    await expect(page).toHaveURL(/period=2025-05/)
    await expect(page).toHaveURL(/warehouse=Tokyo/)
    await expect(page).toHaveURL(/category=Sensors/)
    await expect(page).toHaveURL(/status=shipped/)

    await page.reload()
    await expect(filterSelect(page, 'Time Period')).toHaveValue('2025-05')
    await expect(filterSelect(page, 'Location')).toHaveValue('Tokyo')
    await expect(filterSelect(page, 'Category')).toHaveValue('Sensors')
    await expect(filterSelect(page, 'Order Status')).toHaveValue('shipped')

    await page.goto('/reports?warehouse=London&status=delivered')
    await expect(filterSelect(page, 'Location')).toHaveValue('London')
    await expect(filterSelect(page, 'Order Status')).toHaveValue('delivered')
    await expect(filterSelect(page, 'Time Period')).toHaveValue('all')
  })

  test('the query follows sidebar navigation and drops on reset', async ({ page }) => {
    await page.goto('/')
    await filterSelect(page, 'Location').selectOption('London')
    await navLink(page, 'Inventory').click()
    await expect(page).toHaveURL(/\/inventory\?warehouse=London$/)
    await page.getByRole('button', { name: 'Reset all filters' }).click()
    await expect(page).toHaveURL(/\/inventory$/)
  })

  test('invalid values fall back to the defaults', async ({ page }) => {
    await page.goto('/orders?period=1999-01&warehouse=Paris&category=Nope&status=lost')
    for (const label of FILTER_LABELS) await expect(filterSelect(page, label)).toHaveValue('all')
    await expect(page).toHaveURL(/\/orders$/)
  })
})

test.describe('filters that do not apply', () => {
  const MATRIX = [
    { path: '/', enabled: FILTER_LABELS },
    { path: '/orders', enabled: FILTER_LABELS },
    { path: '/reports', enabled: FILTER_LABELS },
    { path: '/inventory', enabled: ['Location', 'Category'] },
    { path: '/categories', enabled: ['Location'] },
    { path: '/demand', enabled: ['Category'] },
    { path: '/spending', enabled: ['Time Period'] },
    { path: '/restocking', enabled: [] },
    { path: '/backlog', enabled: [] }
  ]

  for (const { path, enabled } of MATRIX) {
    test(`${path} enables ${enabled.length ? enabled.join(', ') : 'no filter'}`, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('.main-content .loading')).toHaveCount(0)
      for (const label of FILTER_LABELS) {
        const select = filterSelect(page, label)
        if (enabled.includes(label)) {
          await expect(select).toBeEnabled()
          await expect(filterGroup(page, label)).not.toHaveAttribute('title', NOT_APPLICABLE)
        } else {
          await expect(select).toBeDisabled()
          await expect(filterGroup(page, label)).toHaveAttribute('title', NOT_APPLICABLE)
        }
      }
    })
  }

  test('disabled filters keep their values', async ({ page }) => {
    await page.goto('/orders?period=2025-03&status=shipped')
    await navLink(page, 'Backlog').click()
    await expect(filterSelect(page, 'Time Period')).toBeDisabled()
    await expect(filterSelect(page, 'Time Period')).toHaveValue('2025-03')
    await expect(filterSelect(page, 'Order Status')).toHaveValue('shipped')
  })

  test('each filter label is associated with its select', async ({ page }) => {
    await page.goto('/')
    for (const label of FILTER_LABELS) {
      await expect(page.getByLabel(label, { exact: true })).toHaveCount(1)
      await expect(page.getByRole('combobox', { name: label, exact: true })).toBeVisible()
    }
  })
})

test.describe('sidebar', () => {
  test('backlog has a sidebar link that opens the page', async ({ page }) => {
    await page.goto('/')
    await navLink(page, 'Backlog').click()
    await expect(page).toHaveURL(/\/backlog$/)
    await expect(pageHeading(page, 'Backlog Management')).toBeVisible()
  })
})

test.describe('finance transactions month filter', () => {
  test('shows every transaction of the month, regardless of the page it falls on', async ({ page, api }) => {
    const all = await api.get('/api/spending/transactions')
    const firstPageDates = new Set(
      (await api.get('/api/spending/transactions?page=1&page_size=10')).items.map((tx) => tx.id)
    )
    const month = [...new Set(all.map((tx) => tx.date.slice(0, 7)))]
      .reverse()
      .find((m) => all.some((tx) => tx.date.startsWith(m) && !firstPageDates.has(tx.id)))
    expect(month, 'a month with transactions beyond the first page').toBeTruthy()
    const expected = all.filter((tx) => tx.date.startsWith(month))

    await page.goto('/spending')
    await expandCard(page, 'Recent Transactions')
    const requested = page.waitForRequest((r) => r.url().includes(`/api/spending/transactions?month=${month}`))
    await filterSelect(page, 'Time Period').selectOption(month)
    await requested

    const rows = page.locator('.transactions-table tbody tr.clickable-row')
    await expect(rows).toHaveCount(expected.length)
    for (const [index, tx] of expected.entries()) {
      await expect(rows.nth(index).locator('.transaction-amount')).toHaveText(money(tx.amount))
      await expect(rows.nth(index)).toContainText(tx.vendor)
    }
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText(
      `Showing 1–${expected.length} of ${expected.length}`
    )
  })
})

test.describe('no duplicate list requests', () => {
  const trackRequests = (page) => {
    const urls = []
    page.on('request', (request) => {
      const { pathname, search } = new URL(request.url())
      if (pathname.startsWith('/api/')) urls.push(pathname + search)
    })
    return urls
  }
  const count = (urls, pathname) => urls.filter((u) => u.split('?')[0] === pathname).length
  const paged = (urls) => urls.filter((u) => u.includes('page='))

  const ROUTES = [
    { path: '/inventory', lists: ['/api/inventory'] },
    { path: '/orders', lists: ['/api/orders'] },
    { path: '/backlog', lists: ['/api/backlog'] },
    { path: '/demand', lists: ['/api/demand'] },
    { path: '/reports', lists: ['/api/reports/quarterly', '/api/reports/monthly-trends'] },
    { path: '/', lists: ['/api/orders', '/api/inventory', '/api/backlog', '/api/dashboard/summary'] },
    { path: '/spending', lists: ['/api/orders', '/api/spending/transactions'] }
  ]

  for (const { path, lists } of ROUTES) {
    test(`${path} fetches each list once on load`, async ({ page }) => {
      const urls = trackRequests(page)
      await page.goto(path)
      await expect(page.locator('.main-content .loading')).toHaveCount(0)
      await page.waitForLoadState('networkidle')
      for (const list of lists) expect(count(urls, list), `${list} on ${path}`).toBe(1)
      if (path !== '/spending') expect(paged(urls).filter((u) => !u.includes('/restocking/orders'))).toEqual([])
    })
  }

  test('a filter change refetches each list once', async ({ page }) => {
    await page.goto('/orders')
    await page.waitForLoadState('networkidle')
    const urls = trackRequests(page)
    await filterSelect(page, 'Location').selectOption('Tokyo')
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('heading', { name: /^All Orders \(/ })).toBeVisible()
    expect(count(urls, '/api/orders')).toBe(1)
    expect(urls.find((u) => u.startsWith('/api/orders'))).toContain('warehouse=Tokyo')
  })

  test('paging a locally paginated list makes no request', async ({ page }) => {
    await page.goto('/orders')
    await page.waitForLoadState('networkidle')
    const urls = trackRequests(page)
    await page.getByRole('navigation', { name: 'Pagination' }).first().getByRole('button', { name: 'Next' }).click()
    await expect(page.getByRole('navigation', { name: 'Pagination' }).first()).toContainText('Showing 11–')
    expect(urls).toEqual([])
  })
})

test.describe('server order is rendered as is', () => {
  test('inventory rows follow the server stock status ordering across pages', async ({ page, api }) => {
    const all = await api.get('/api/inventory')
    await page.goto('/inventory')
    const nav = page.getByRole('navigation', { name: 'Pagination' })
    await expect(nav).toContainText(`of ${all.length}`)
    const expected = all.slice(0, 10).map((i) => i.sku)
    await expect
      .poll(async () => (await page.locator('.inventory tbody tr.clickable-row td:first-child').allTextContents()).map((t) => t.trim()))
      .toEqual(expected)
  })

  test('orders rows follow the server date ordering', async ({ page, api }) => {
    const all = await api.get('/api/orders')
    await page.goto('/orders')
    const expected = all.slice(0, 10).map((o) => o.order_number)
    await expect
      .poll(async () => (await page.locator('.orders-table .col-order-number').allTextContents()).slice(1).map((t) => t.trim()))
      .toEqual(expected)
    const dates = all.map((o) => o.order_date)
    expect(dates).toEqual([...dates].sort())
  })
})

test.describe('dialog accessibility', () => {
  test('inventory detail is a labelled modal dialog with a distinct close icon', async ({ page }) => {
    await page.goto('/inventory')
    await page.locator('.inventory tbody tr.clickable-row').first().click()
    const dialog = modal(page, 'Inventory Item Details')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(dialog.getByRole('button', { name: 'Close dialog' })).toHaveCount(1)
    await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toHaveCount(1)
  })

  test('shortage detail and purchase order dialogs expose roles and unique close buttons', async ({ page, api }) => {
    const backlog = await api.get('/api/backlog')
    const item = backlog.find((i) => !i.has_purchase_order)
    expect(item).toBeTruthy()
    await page.goto('/')
    await expandCard(page, `Inventory Shortages (${backlog.length})`)
    const row = page
      .locator('.dashboard tbody tr.clickable-row')
      .filter({ hasText: item.order_id })
      .filter({ hasText: item.item_sku })
    await row.locator('td').first().click()
    const shortage = modal(page, 'Inventory Shortage Details')
    await expect(shortage).toHaveAttribute('aria-modal', 'true')
    await expect(shortage.getByRole('button', { name: 'Close dialog' })).toHaveCount(1)
    await expect(shortage.getByRole('button', { name: 'Close', exact: true })).toHaveCount(1)
    await shortage.getByRole('button', { name: 'Close', exact: true }).click()

    await row.getByRole('button', { name: 'Create PO' }).click()
    const po = modal(page, 'Create Purchase Order')
    await expect(po).toHaveAttribute('aria-modal', 'true')
    await po.getByRole('button', { name: 'Close dialog' }).click()
    await expect(po).toHaveCount(0)
  })

  test('tasks dialog is labelled', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /John Doe/ }).click()
    await page.getByRole('button', { name: /^My Tasks/ }).click()
    const dialog = modal(page, 'My Tasks')
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(dialog.getByRole('button', { name: 'Close dialog' })).toHaveCount(1)
  })
})

test.describe('demand trend labels', () => {
  test('trend badges are capitalized', async ({ page }) => {
    await page.goto('/demand')
    const badges = page.locator('.demand table tbody tr:not(.row-detail) .badge')
    await expect(badges.first()).toHaveText(/^(Increasing|Stable|Decreasing)$/)
  })
})
