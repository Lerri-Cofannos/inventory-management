import {
  test,
  expect,
  money,
  statValue,
  filterSelect,
  pageHeading,
  expandCard,
  failRoute,
  trimmed,
  API_FAILURE_ALLOWLIST
} from '../support/fixtures.js'

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const financeCard = (page, label) =>
  page.locator('.stat-card').filter({ has: page.getByText(label, { exact: true }) })

const expectInfoTip = async (page, card, text) => {
  await card.getByRole('button', { name: 'More information' }).hover()
  await expect(page.getByRole('tooltip')).toHaveText(text)
  await page.mouse.move(0, 0)
  await expect(page.getByRole('tooltip')).toHaveCount(0)
}

const expectFinance = async (page, api, month) => {
  const orders = (await api.get('/api/orders')).filter((o) => !month || o.order_date.startsWith(month))
  const monthly = await api.get('/api/spending/monthly')
  const months = month ? monthly.filter((m) => m.month === MONTH_ABBR[Number(month.slice(5)) - 1]) : monthly
  expect(months.length).toBeGreaterThan(0)

  const revenue = orders.reduce((sum, o) => sum + o.total_value, 0)
  const costs = months.reduce((sum, m) => sum + m.procurement + m.operational + m.labor + m.overhead, 0)
  const net = revenue - costs

  await expect(statValue(page, 'Total Revenue')).toHaveText(money(revenue))
  await expect(statValue(page, 'Total Costs')).toHaveText(money(costs))
  await expect(statValue(page, 'Net Profit')).toHaveText(money(net))
  await expect(statValue(page, 'Avg Order Value')).toHaveText(money(revenue / orders.length))
  await expectInfoTip(page, financeCard(page, 'Total Revenue'), `From ${orders.length} orders`)
  await expectInfoTip(page, financeCard(page, 'Net Profit'), `${((net / revenue) * 100).toFixed(1)}% margin`)
}

test.describe('finance', () => {
  test('KPIs match orders and monthly spending, and follow the time period', async ({ page, api }) => {
    await page.goto('/spending')
    await expect(pageHeading(page, 'Finance Dashboard')).toBeVisible()
    await expectFinance(page, api, null)

    await filterSelect(page, 'Time Period').selectOption('2025-03')
    await expectFinance(page, api, '2025-03')
  })

  test('transactions list matches the API and filters by month', async ({ page, api }) => {
    const all = await api.get('/api/spending/transactions')
    const firstPage = await api.get('/api/spending/transactions?page=1&page_size=10')
    await page.goto('/spending')
    await expandCard(page, 'Recent Transactions')

    const rows = page.locator('.transactions-table tbody tr.clickable-row')
    await expect(rows).toHaveCount(firstPage.items.length)
    for (const [index, tx] of firstPage.items.entries()) {
      await expect(rows.nth(index).locator('.transaction-amount')).toHaveText(money(tx.amount))
      await expect(rows.nth(index)).toContainText(tx.vendor)
    }
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText(
      `Showing 1–${firstPage.items.length} of ${all.length}`
    )

    const months = new Set(all.map((tx) => tx.date.slice(0, 7)))
    expect(months.size).toBe(12)
    const january = all.filter((tx) => tx.date.startsWith('2025-01'))
    expect(january.length).toBeGreaterThan(0)
    await filterSelect(page, 'Time Period').selectOption('2025-01')
    await expect(rows).toHaveCount(january.length)
    for (const [index, tx] of january.entries()) {
      await expect(rows.nth(index).locator('.transaction-amount')).toHaveText(money(tx.amount))
      await expect(rows.nth(index)).toContainText(tx.vendor)
    }
    await expect(page.getByText('No transactions for this period')).toHaveCount(0)
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('shows an error when finance data fails to load', async ({ page }) => {
      await failRoute(page, /\/api\/spending\/summary/)
      await page.goto('/spending')
      await expect(page.locator('.main-content .error')).toContainText('Failed to load financial data')
    })
  })
})

test.describe('reports', () => {
  const query = (params) => {
    const search = new URLSearchParams(params).toString()
    return search ? `?${search}` : ''
  }

  const expectQuarterly = async (page, api, params = {}) => {
    const quarterly = await api.get(`/api/reports/quarterly${query(params)}`)
    const rows = page.locator('.reports-table').first().locator('tbody tr')
    await expect(rows).toHaveCount(quarterly.length)
    for (const [index, q] of quarterly.entries()) {
      const cells = rows.nth(index).locator('td')
      await expect(cells.nth(0)).toHaveText(q.quarter.replace(/^Q(\d)-(\d{4})$/, 'Q$1 $2'))
      await expect(cells.nth(1)).toHaveText(String(q.total_orders))
      await expect(cells.nth(2)).toHaveText(money(q.total_revenue))
      await expect(cells.nth(3)).toHaveText(money(q.avg_order_value))
      await expect(cells.nth(4)).toHaveText(`${q.fulfillment_rate.toFixed(1)}%`)
    }
    return quarterly
  }

  test('quarterly table matches the API and follows filters', async ({ page, api }) => {
    await page.goto('/reports')
    await expect(pageHeading(page, 'Performance Reports')).toBeVisible()
    const all = await expectQuarterly(page, api)
    expect(all.length).toBe(4)
    const orders = await api.get('/api/orders')
    expect(all.reduce((sum, q) => sum + q.total_orders, 0)).toBe(orders.length)

    await filterSelect(page, 'Location').selectOption('Tokyo')
    await expectQuarterly(page, api, { warehouse: 'Tokyo' })

    await filterSelect(page, 'Time Period').selectOption('2025-11')
    const single = await expectQuarterly(page, api, { warehouse: 'Tokyo', month: '2025-11' })
    expect(single.map((q) => q.quarter)).toEqual(['Q4-2025'])
  })

  test('shows the empty state when no orders match', async ({ page }) => {
    await page.goto('/reports')
    await filterSelect(page, 'Time Period').selectOption('2025-01')
    await filterSelect(page, 'Location').selectOption('Tokyo')
    await filterSelect(page, 'Category').selectOption('Circuit Boards')
    await filterSelect(page, 'Order Status').selectOption('backordered')
    await expect(page.getByText('No data for the selected filters')).toBeVisible()
    await expect(page.locator('.reports-table')).toHaveCount(0)
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('shows an error when reports fail to load', async ({ page }) => {
      await failRoute(page, /\/api\/reports\/quarterly/)
      await page.goto('/reports')
      await expect(page.locator('.main-content .error')).toContainText('Failed to load reports')
    })
  })
})

test.describe('demand forecast', () => {
  test('forecast rows match the API', async ({ page, api }) => {
    const firstPage = await api.get('/api/demand?page=1&page_size=10')
    await page.goto('/demand')
    await expect(pageHeading(page, 'Demand Forecast')).toBeVisible()
    const rows = page.locator('.demand table tbody tr:not(.row-detail)').filter({ has: page.locator('.badge') })
    await expect(rows).toHaveCount(firstPage.items.length)
    const skus = trimmed(await rows.locator('td:first-child').allTextContents())
    expect(skus).toEqual(firstPage.items.map((f) => f.item_sku))
    for (const [index, f] of firstPage.items.entries()) {
      await expect(rows.nth(index).locator('td').nth(2)).toHaveText(String(f.forecasted_demand))
      await expect(rows.nth(index).locator('.badge')).toHaveText(f.trend.charAt(0).toUpperCase() + f.trend.slice(1))
    }
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('shows an error when forecasts fail to load', async ({ page }) => {
      await failRoute(page, /\/api\/demand/)
      await page.goto('/demand')
      await expect(page.locator('.main-content .error')).toContainText('Failed to load demand forecasts')
    })
  })
})

test.describe('categories', () => {
  test('summary and cards match category insights', async ({ page, api }) => {
    const insights = await api.get('/api/categories/insights')
    await page.goto('/categories')
    await expect(pageHeading(page, 'Categories')).toBeVisible()
    await expect(statValue(page, 'Total Stock Value')).toHaveText(money(insights.reduce((s, i) => s + i.stock_value, 0)))
    await expect(statValue(page, 'Critical Categories')).toHaveText(
      String(insights.filter((i) => i.health_status === 'critical').length)
    )
    await expect(page.locator('.category-card')).toHaveCount(insights.length)
    for (const ins of insights) {
      await expect(page.locator('.category-card').filter({ hasText: ins.category.name })).toHaveCount(1)
    }
  })

  test('warehouse filter recomputes insights', async ({ page, api }) => {
    const london = await api.get('/api/categories/insights?warehouse=London')
    await page.goto('/categories')
    await filterSelect(page, 'Location').selectOption('London')
    await expect(statValue(page, 'Total Stock Value')).toHaveText(money(london.reduce((s, i) => s + i.stock_value, 0)))
  })
})
