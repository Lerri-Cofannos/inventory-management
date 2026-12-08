import { defineConfig, devices } from '@playwright/test'
import { fileURLToPath } from 'node:url'

// WARNING: dedicated ports so the suite never runs against (or collides with) dev servers on 3000/8001
const API_PORT = 8101
const CLIENT_PORT = 3100
const API_URL = `http://localhost:${API_PORT}`
const CLIENT_URL = `http://localhost:${CLIENT_PORT}`

const repoPath = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))

export default defineConfig({
  testDir: './specs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  metadata: { apiUrl: API_URL },
  use: {
    baseURL: CLIENT_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } }
  ],
  webServer: [
    {
      command: `uv run uvicorn main:app --port ${API_PORT}`,
      cwd: repoPath('server'),
      url: `${API_URL}/api/inventory`,
      reuseExistingServer: false,
      timeout: 120_000
    },
    {
      // WARNING: --bypass-lock lets the suite start its own Vite instance while a dev server is already running on 3000
      command: `npm run dev -- --port ${CLIENT_PORT} --strictPort --bypass-lock`,
      cwd: repoPath('client'),
      url: CLIENT_URL,
      env: { VITE_API_BASE_URL: `${API_URL}/api` },
      reuseExistingServer: false,
      timeout: 120_000
    }
  ]
})
