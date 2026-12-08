import { test, expect, usd, filterSelect, navLink, pageHeading, trimmed } from '../support/fixtures.js'

const query = (params) => {
  const search = new URLSearchParams(Object.entries(params).filter(([, value]) => value && value !== 'all'))
  const text = search.toString()
  return text ? `?${text}` : ''
}

const kpiValue = (page, label) =>
  page.locator('.kpi-card').filter({ has: page.getByText(label, { exact: true }) }).locator('.kpi-value')

const statValue = (page, label) =>
  page.locator('.stat-card').filter({ has: page.getByText(label, { exact: true }) }).locator('.stat-value')

const expectDashboardMatches = async (page, api, params) => {
  const summary = await api.get(`/api/dashboard/summary${query(params)}`)
  const orders = await api.get(`/api/orders${query(params)}`)
  const label = params.month && params.month !== 'all' ? 'Revenue (Orders) MTD' : 'Revenue (Orders) YTD'
  await expect(kpiValue(page, label)).toHaveText(usd(Math.round(summary.total_orders_value)))
  await expect(page.locator('.donut-center-value')).toHaveText(String(orders.length))
  const revenue = orders.reduce((sum, order) => sum + order.total_value, 0)
  await expect(
    page.locator('.health-metric').filter({ hasText: 'Revenue' }).first().locator('.health-metric-value')
  ).toHaveText(usd(revenue))
  return { summary, orders }
}

const expectOrdersMatch = async (page, api, params) => {
  const orders = await api.get(`/api/orders${query(params)}`)
  const firstPage = await api.get(`/api/orders${query({ ...params, page: '1', page_size: '10' })}`)
  await expect(page.getByRole('heading', { name: `All Orders (${orders.length})` })).toBeVisible()
  for (const status of ['Delivered', 'Shipped', 'Processing', 'Backordered']) {
    await expect(statValue(page, status)).toHaveText(String(orders.filter((o) => o.status === status).length))
  }
  const rows = page.locator('.orders-table tbody tr:not(.row-detail)').filter({ has: page.locator('.col-order-number') })
  await expect(rows).toHaveCount(firstPage.items.length)
  const numbers = trimmed(await rows.locator('.col-order-number').allTextContents())
  expect(numbers.sort()).toEqual(firstPage.items.map((o) => o.order_number).sort())
  return orders
}

const expectInventoryMatches = async (page, api, params) => {
  const all = await api.get(`/api/inventory${query(params)}`)
  const firstPage = await api.get(`/api/inventory${query({ ...params, page: '1', page_size: '10' })}`)
  await expect(page.getByRole('heading', { name: `Stock Levels (${all.length} SKUs)` })).toBeVisible()
  const rows = page.locator('.inventory tbody tr.clickable-row')
  await expect(rows).toHaveCount(firstPage.items.length)
  const skus = trimmed(await rows.locator('td:first-child').allTextContents())
  expect(skus.sort()).toEqual(firstPage.items.map((i) => i.sku).sort())
  return all
}

test.describe('global filters', () => {
  test('dashboard KPIs and order health follow every filter', async ({ page, api }) => {
    await page.goto('/')
    await expect(pageHeading(page, 'Overview')).toBeVisible()

    await test.step('no filters: YTD revenue over all orders', async () => {
      const { orders } = await expectDashboardMatches(page, api, {})
      expect(orders.length).toBeGreaterThan(0)
    })

    await test.step('time period switches the KPI to MTD and narrows the data', async () => {
      await filterSelect(page, 'Time Period').selectOption('2025-03')
      const { orders } = await expectDashboardMatches(page, api, { month: '2025-03' })
      expect(orders.every((o) => o.order_date.startsWith('2025-03'))).toBe(true)
    })

    await test.step('warehouse narrows further', async () => {
      await filterSelect(page, 'Location').selectOption('London')
      await expectDashboardMatches(page, api, { month: '2025-03', warehouse: 'London' })
    })

    await test.step('category narrows further', async () => {
      await filterSelect(page, 'Category').selectOption('Sensors')
      await expectDashboardMatches(page, api, { month: '2025-03', warehouse: 'London', category: 'Sensors' })
    })

    await test.step('order status narrows further', async () => {
      await filterSelect(page, 'Order Status').selectOption('delivered')
      await expectDashboardMatches(page, api, {
        month: '2025-03',
        warehouse: 'London',
        category: 'Sensors',
        status: 'delivered'
      })
    })
  })

  test('category options come from the categories API', async ({ page, api }) => {
    const categories = await api.get('/api/categories')
    await page.goto('/')
    const options = filterSelect(page, 'Category').locator('option')
    await expect(options).toHaveCount(categories.length + 1)
    await expect(options.first()).toHaveText('All')
    const values = await options.evaluateAll((nodes) => nodes.slice(1).map((n) => n.value))
    expect(values.sort()).toEqual(categories.map((c) => c.name).sort())
  })

  test('inventory reacts to warehouse and category, ignores month and status', async ({ page, api }) => {
    await page.goto('/inventory')
    await expect(pageHeading(page, 'Inventory')).toBeVisible()
    const all = await expectInventoryMatches(page, api, {})

    await filterSelect(page, 'Location').selectOption('San Francisco')
    const sf = await expectInventoryMatches(page, api, { warehouse: 'San Francisco' })
    expect(sf.length).toBeLessThan(all.length)

    await filterSelect(page, 'Category').selectOption('Sensors')
    const sfSensors = await expectInventoryMatches(page, api, { warehouse: 'San Francisco', category: 'Sensors' })
    expect(sfSensors.every((i) => i.warehouse === 'San Francisco' && i.category === 'Sensors')).toBe(true)

    await expect(filterSelect(page, 'Time Period')).toBeDisabled()
    await expect(filterSelect(page, 'Order Status')).toBeDisabled()
    await page.goto('/inventory?warehouse=San+Francisco&category=Sensors&period=2025-06&status=shipped')
    await expectInventoryMatches(page, api, { warehouse: 'San Francisco', category: 'Sensors' })
  })

  test('inventory shows the empty state when filters match nothing', async ({ page, api }) => {
    const none = await api.get('/api/inventory?warehouse=Tokyo&category=Circuit%20Boards')
    expect(none).toHaveLength(0)

    await page.goto('/inventory')
    await filterSelect(page, 'Location').selectOption('Tokyo')
    await filterSelect(page, 'Category').selectOption('Circuit Boards')
    await expect(page.getByRole('heading', { name: 'Stock Levels (0 SKUs)' })).toBeVisible()
    await expect(page.getByText('No items match your search or filters.')).toBeVisible()
    await expect(page.locator('.inventory tbody tr.clickable-row')).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Pagination' })).toHaveCount(0)
  })

  test('orders stats, count and rows follow all four filters', async ({ page, api }) => {
    await page.goto('/orders')
    await expect(pageHeading(page, 'Orders')).toBeVisible()
    await expectOrdersMatch(page, api, {})

    await filterSelect(page, 'Time Period').selectOption('2025-05')
    const may = await expectOrdersMatch(page, api, { month: '2025-05' })
    expect(may.every((o) => o.order_date.startsWith('2025-05'))).toBe(true)

    await filterSelect(page, 'Location').selectOption('Tokyo')
    await expectOrdersMatch(page, api, { month: '2025-05', warehouse: 'Tokyo' })

    await filterSelect(page, 'Order Status').selectOption('shipped')
    const shipped = await expectOrdersMatch(page, api, { month: '2025-05', warehouse: 'Tokyo', status: 'shipped' })
    expect(shipped.every((o) => o.status === 'Shipped')).toBe(true)
    await expect(
      page.locator('.orders-table .col-status .badge').filter({ hasNotText: 'Shipped' })
    ).toHaveCount(0)

    await filterSelect(page, 'Order Status').selectOption('all')
    await filterSelect(page, 'Category').selectOption('Sensors')
    await expectOrdersMatch(page, api, { month: '2025-05', warehouse: 'Tokyo', category: 'Sensors' })
  })

  test('orders show the empty state when filters match nothing', async ({ page, api }) => {
    const params = { month: '2025-01', warehouse: 'Tokyo', category: 'Circuit Boards', status: 'backordered' }
    expect(await api.get(`/api/orders${query(params)}`)).toHaveLength(0)

    await page.goto('/orders')
    await filterSelect(page, 'Time Period').selectOption(params.month)
    await filterSelect(page, 'Location').selectOption(params.warehouse)
    await filterSelect(page, 'Category').selectOption(params.category)
    await filterSelect(page, 'Order Status').selectOption(params.status)

    await expect(page.getByRole('heading', { name: 'All Orders (0)' })).toBeVisible()
    await expect(page.getByText('No orders match the selected filters')).toBeVisible()
    for (const status of ['Delivered', 'Shipped', 'Processing', 'Backordered']) {
      await expect(statValue(page, status)).toHaveText('0')
    }
  })

  test('filters persist across navigation and drive every filtered view', async ({ page, api }) => {
    const params = { month: '2025-08', warehouse: 'London', category: 'Sensors', status: 'delivered' }
    await page.goto('/')
    await filterSelect(page, 'Time Period').selectOption(params.month)
    await filterSelect(page, 'Location').selectOption(params.warehouse)
    await filterSelect(page, 'Category').selectOption(params.category)
    await filterSelect(page, 'Order Status').selectOption(params.status)
    await expectDashboardMatches(page, api, params)

    const expectFilterValues = async () => {
      await expect(filterSelect(page, 'Time Period')).toHaveValue(params.month)
      await expect(filterSelect(page, 'Location')).toHaveValue(params.warehouse)
      await expect(filterSelect(page, 'Category')).toHaveValue(params.category)
      await expect(filterSelect(page, 'Order Status')).toHaveValue(params.status)
    }

    await navLink(page, 'Inventory').click()
    await expectFilterValues()
    await expectInventoryMatches(page, api, { warehouse: params.warehouse, category: params.category })

    await navLink(page, 'Orders').click()
    await expectFilterValues()
    await expectOrdersMatch(page, api, params)

    await navLink(page, 'Reports').click()
    await expectFilterValues()
    const quarterly = await api.get(`/api/reports/quarterly${query(params)}`)
    await expect(page.locator('.reports-table').first().locator('tbody tr')).toHaveCount(quarterly.length)

    await navLink(page, 'Overview').click()
    await expectFilterValues()
    await expectDashboardMatches(page, api, params)
  })

  test('reset button clears every filter and restores unfiltered data', async ({ page, api }) => {
    await page.goto('/orders')
    const reset = page.getByRole('button', { name: 'Reset all filters' })
    await expect(reset).toBeDisabled()

    await filterSelect(page, 'Location').selectOption('Tokyo')
    await expect(reset).toBeEnabled()
    await filterSelect(page, 'Order Status').selectOption('processing')
    await filterSelect(page, 'Time Period').selectOption('2025-02')
    await filterSelect(page, 'Category').selectOption('Actuators')
    await expectOrdersMatch(page, api, {
      warehouse: 'Tokyo',
      status: 'processing',
      month: '2025-02',
      category: 'Actuators'
    })

    await reset.click()
    for (const label of ['Time Period', 'Location', 'Category', 'Order Status']) {
      await expect(filterSelect(page, label)).toHaveValue('all')
    }
    await expect(reset).toBeDisabled()
    await expectOrdersMatch(page, api, {})
  })
})
