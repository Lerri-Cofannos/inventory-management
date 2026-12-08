import { test, expect, modal, uniqueSuffix, API_FAILURE_ALLOWLIST } from '../support/fixtures.js'

const BUILT_IN_TITLES = [
  'Review Q4 inventory levels',
  'Approve Tokyo warehouse orders',
  'Update reorder points for Circuit Boards',
  'Review monthly spending report'
]

const isoInDays = (days) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const openTasks = async (page) => {
  await page.getByRole('button', { name: /John Doe/ }).click()
  await page.getByRole('button', { name: /^My Tasks/ }).click()
  const dialog = modal(page, 'My Tasks')
  await expect(dialog).toBeVisible()
  return dialog
}

const expectPendingBadge = async (page, count) => {
  await page.getByRole('button', { name: /John Doe/ }).click()
  await expect(page.locator('.profile-menu .task-badge')).toHaveText(String(count))
  await page.locator('.main-content').click({ position: { x: 5, y: 5 } })
  await expect(page.locator('.profile-menu .dropdown-menu')).toHaveCount(0)
}

const pendingFromApi = async (api) =>
  (await api.get('/api/tasks')).filter((t) => t.status === 'pending').length + BUILT_IN_TITLES.length

const taskItem = (dialog, title) => dialog.locator('.task-item').filter({ hasText: title })

test.describe('tasks', () => {
  // WARNING: tasks are shared in-memory server state and the pending badge counts all of them; keep this file in one worker, in order
  test.describe.configure({ mode: 'default' })

  test('profile menu badge counts pending API and built-in tasks', async ({ page, api }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 2, name: 'Overview' })).toBeVisible()
    const expected = await pendingFromApi(api)
    await page.getByRole('button', { name: /John Doe/ }).click()
    await expect(page.locator('.profile-menu .task-badge')).toHaveText(String(expected))
    await expect(page.getByText('john.doe@catalystcomponents.com')).toBeVisible()
  })

  test('modal lists built-in tasks and validates the add form', async ({ page }) => {
    await page.goto('/')
    const dialog = await openTasks(page)
    for (const title of BUILT_IN_TITLES) {
      await expect(taskItem(dialog, title)).toHaveCount(1)
    }

    const add = dialog.getByRole('button', { name: 'Add Task' })
    await expect(add).toBeDisabled()
    await dialog.getByLabel('Task Title').fill('Only a title')
    await expect(add).toBeDisabled()
    await dialog.getByLabel('Due Date').fill(isoInDays(2))
    await expect(add).toBeEnabled()
    await dialog.getByLabel('Task Title').fill('   ')
    await expect(add).toBeDisabled()

    await dialog.getByRole('button', { name: 'Close', exact: true }).last().click()
    await expect(dialog).toHaveCount(0)
  })

  test('create, toggle and delete a task end to end', async ({ page, api }, testInfo) => {
    const title = `E2E task ${uniqueSuffix(testInfo)}`
    const dueDate = isoInDays(3)
    await page.goto('/')
    const before = await pendingFromApi(api)
    await expectPendingBadge(page, before)
    const dialog = await openTasks(page)

    await test.step('create', async () => {
      await dialog.getByLabel('Task Title').fill(title)
      await dialog.getByLabel('Priority').selectOption('high')
      await dialog.getByLabel('Due Date').fill(dueDate)
      const created = page.waitForResponse((r) => r.url().endsWith('/api/tasks') && r.request().method() === 'POST')
      await dialog.getByRole('button', { name: 'Add Task' }).click()
      expect((await created).status()).toBe(201)

      const item = taskItem(dialog, title)
      await expect(item).toHaveCount(1)
      await expect(dialog.locator('.task-item').first()).toContainText(title)
      await expect(item.locator('.priority-badge')).toHaveText('High')
      await expect(item.locator('.task-due-date')).toHaveText('in 3 days')
      await expect(item.locator('.status-badge')).toHaveText('Upcoming')
      await expect(item.getByRole('checkbox')).not.toBeChecked()
      await expect(dialog.getByLabel('Task Title')).toHaveValue('')

      const stored = (await api.get('/api/tasks')).find((t) => t.title === title)
      expect(stored).toMatchObject({ title, priority: 'high', dueDate, status: 'pending' })
    })

    await test.step('toggle to completed and back', async () => {
      const item = taskItem(dialog, title)
      await item.getByRole('checkbox').check()
      await expect(item).toHaveClass(/completed/)
      await expect(item.locator('.status-badge')).toHaveText('Completed')
      await expect
        .poll(async () => (await api.get('/api/tasks')).find((t) => t.title === title)?.status)
        .toBe('completed')

      await item.locator('.task-title').click()
      await expect(item).not.toHaveClass(/completed/)
      await expect(item.getByRole('checkbox')).not.toBeChecked()
      await expect
        .poll(async () => (await api.get('/api/tasks')).find((t) => t.title === title)?.status)
        .toBe('pending')
    })

    await test.step('pending badge includes the new task', async () => {
      await dialog.getByRole('button', { name: 'Close', exact: true }).last().click()
      await expectPendingBadge(page, before + 1)
    })

    await test.step('delete', async () => {
      const reopened = await openTasks(page)
      await taskItem(reopened, title).getByRole('button', { name: 'Delete task' }).click()
      await expect(taskItem(reopened, title)).toHaveCount(0)
      await expect
        .poll(async () => (await api.get('/api/tasks')).some((t) => t.title === title))
        .toBe(false)
    })
  })

  test('pressing Enter in the title adds the task', async ({ page, api }, testInfo) => {
    const title = `E2E enter ${uniqueSuffix(testInfo)}`
    await page.goto('/')
    const dialog = await openTasks(page)
    await dialog.getByLabel('Due Date').fill(isoInDays(10))
    await dialog.getByLabel('Task Title').fill(title)
    await dialog.getByLabel('Task Title').press('Enter')
    await expect(taskItem(dialog, title)).toHaveCount(1)
    await expect(taskItem(dialog, title).locator('.priority-badge')).toHaveText('Medium')
    const stored = (await api.get('/api/tasks')).find((t) => t.title === title)
    expect(stored).toMatchObject({ priority: 'medium', status: 'pending' })

    await taskItem(dialog, title).getByRole('button', { name: 'Delete task' }).click()
    await expect(taskItem(dialog, title)).toHaveCount(0)
  })

  test('built-in tasks toggle locally and update the pending badge', async ({ page, api }) => {
    await page.goto('/')
    const before = await pendingFromApi(api)
    await expectPendingBadge(page, before)
    const dialog = await openTasks(page)
    const item = taskItem(dialog, BUILT_IN_TITLES[0])
    await item.getByRole('checkbox').check()
    await expect(item.locator('.status-badge')).toHaveText('Completed')
    await dialog.getByRole('button', { name: 'Close', exact: true }).last().click()
    await expectPendingBadge(page, before - 1)
  })

  test.describe('API failure', () => {
    test.use({ consoleErrorAllowlist: API_FAILURE_ALLOWLIST })

    test('a failed create shows an alert and keeps the input', async ({ page, api }, testInfo) => {
      const title = `E2E failing ${uniqueSuffix(testInfo)}`
      await page.route(/\/api\/tasks$/, (route) =>
        route.request().method() === 'POST' ? route.fulfill({ status: 500, json: { detail: 'boom' } }) : route.continue()
      )
      await page.goto('/')
      const dialog = await openTasks(page)
      await dialog.getByLabel('Task Title').fill(title)
      await dialog.getByLabel('Due Date').fill(isoInDays(1))
      await dialog.getByRole('button', { name: 'Add Task' }).click()
      await expect(dialog.getByRole('alert')).toHaveText('Could not add the task. Please try again.')
      await expect(dialog.getByLabel('Task Title')).toHaveValue(title)
      await expect(taskItem(dialog, title)).toHaveCount(0)
      expect((await api.get('/api/tasks')).some((t) => t.title === title)).toBe(false)
    })

    test('a failed delete shows an alert and keeps the task', async ({ page, api }, testInfo) => {
      const title = `E2E undeletable ${uniqueSuffix(testInfo)}`
      const response = await page.request.post(api.url('/api/tasks'), {
        data: { title, priority: 'low', dueDate: isoInDays(5) }
      })
      expect(response.status()).toBe(201)
      const task = await response.json()

      await page.route(/\/api\/tasks\/[^/]+$/, (route) =>
        route.request().method() === 'DELETE' ? route.fulfill({ status: 500, json: { detail: 'boom' } }) : route.continue()
      )
      await page.goto('/')
      const dialog = await openTasks(page)
      await taskItem(dialog, title).getByRole('button', { name: 'Delete task' }).click()
      await expect(dialog.getByRole('alert')).toHaveText('Could not delete the task. Please try again.')
      await expect(taskItem(dialog, title)).toHaveCount(1)

      await page.unroute(/\/api\/tasks\/[^/]+$/)
      expect((await page.request.delete(api.url(`/api/tasks/${task.id}`))).ok()).toBe(true)
    })
  })
})
