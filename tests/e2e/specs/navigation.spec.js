import { test, expect, navLink, pageHeading } from '../support/fixtures.js'

const ACTIVE = /(^|\s)active(\s|$)/

const SIDEBAR_ROUTES = [
  { link: 'Overview', path: '/', heading: 'Overview' },
  { link: 'Inventory', path: '/inventory', heading: 'Inventory' },
  { link: 'Categories', path: '/categories', heading: 'Categories' },
  { link: 'Orders', path: '/orders', heading: 'Orders' },
  { link: 'Finance', path: '/spending', heading: 'Finance Dashboard' },
  { link: 'Demand Forecast', path: '/demand', heading: 'Demand Forecast' },
  { link: 'Restocking', path: '/restocking', heading: 'Restocking' },
  { link: 'Backlog', path: '/backlog', heading: 'Backlog Management' },
  { link: 'Reports', path: '/reports', heading: 'Performance Reports' }
]

const DIRECT_ROUTES = SIDEBAR_ROUTES

const pathRegex = (path) => new RegExp(`^[^?#]*://[^/]+${path === '/' ? '/' : path}$`)

test.describe('navigation', () => {
  test('app shell renders branding, sidebar links, filters and profile', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Catalyst Components' })).toBeVisible()
    await expect(page.getByText('Inventory Management System')).toBeVisible()
    for (const { link } of SIDEBAR_ROUTES) {
      await expect(navLink(page, link)).toBeVisible()
    }
    await expect(page.locator('.sidebar').getByRole('link')).toHaveCount(SIDEBAR_ROUTES.length)
    for (const label of ['Time Period', 'Location', 'Category', 'Order Status']) {
      await expect(page.locator('.filter-group', { hasText: label }).locator('select')).toBeVisible()
    }
    await expect(page.getByRole('button', { name: /John Doe/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /English/ })).toBeVisible()
  })

  test('sidebar navigates to every view and highlights the active link', async ({ page }) => {
    await page.goto('/')
    await expect(pageHeading(page, 'Overview')).toBeVisible()

    for (const route of [...SIDEBAR_ROUTES.slice(1), SIDEBAR_ROUTES[0]]) {
      await test.step(`${route.link} -> ${route.path}`, async () => {
        await navLink(page, route.link).click()
        await expect(page).toHaveURL(pathRegex(route.path))
        await expect(pageHeading(page, route.heading)).toBeVisible()
        await expect(navLink(page, route.link)).toHaveClass(ACTIVE)
        for (const other of SIDEBAR_ROUTES.filter((r) => r.link !== route.link)) {
          await expect(navLink(page, other.link)).not.toHaveClass(ACTIVE)
        }
        await expect(page.locator('.main-content .loading')).toHaveCount(0)
        await expect(page.locator('.main-content .error')).toHaveCount(0)
      })
    }
  })

  for (const route of DIRECT_ROUTES) {
    test(`deep link ${route.path} loads without errors`, async ({ page }) => {
      await page.goto(route.path)
      await expect(pageHeading(page, route.heading)).toBeVisible()
      await expect(page.locator('.main-content .loading')).toHaveCount(0)
      await expect(page.locator('.main-content .error')).toHaveCount(0)

      await page.reload()
      await expect(pageHeading(page, route.heading)).toBeVisible()
      await expect(page.locator('.main-content .error')).toHaveCount(0)
    })
  }

  test('browser back/forward keeps view and heading in sync', async ({ page }) => {
    await page.goto('/')
    await navLink(page, 'Inventory').click()
    await expect(pageHeading(page, 'Inventory')).toBeVisible()
    await navLink(page, 'Orders').click()
    await expect(pageHeading(page, 'Orders')).toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL(/\/inventory$/)
    await expect(pageHeading(page, 'Inventory')).toBeVisible()
    await page.goBack()
    await expect(pageHeading(page, 'Overview')).toBeVisible()
    await page.goForward()
    await expect(pageHeading(page, 'Inventory')).toBeVisible()
  })
})
