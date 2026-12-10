import { defineConfig } from '@playwright/test'

// One browser, one worker (machine rules). Uses a locally cached headless shell when PW_CHROMIUM_PATH is set.
const executablePath = process.env.PW_CHROMIUM_PATH || undefined
const PORT = 3417

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  // The main server runs with live conversion off. Two more run live with a fake token and limits set so the gate
  // refuses before any request to X: one with no budget, one with a per-address limit of zero.
  webServer: [
    { command: 'node e2e/mock-x.mjs 3499', url: 'http://127.0.0.1:3499/health', reuseExistingServer: false },
    {
      command: `pnpm exec next start -H 127.0.0.1 -p ${PORT}`,
      url: `http://127.0.0.1:${PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `pnpm exec next start -H 127.0.0.1 -p ${PORT + 1}`,
      url: `http://127.0.0.1:${PORT + 1}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        LIVE_CONVERSION: 'on',
        X_BEARER_TOKEN: 'e2e-fake',
        LIVE_BUDGET_USD: '0',
        X_API_BASE_URL: 'http://127.0.0.1:9',
      },
    },
    {
      command: `pnpm exec next start -H 127.0.0.1 -p ${PORT + 2}`,
      url: `http://127.0.0.1:${PORT + 2}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        LIVE_CONVERSION: 'on',
        X_BEARER_TOKEN: 'e2e-fake',
        LIVE_PER_IP_PER_MIN: '0',
        LIVE_BUDGET_USD: '5',
        X_API_BASE_URL: 'http://127.0.0.1:9',
      },
    },
    {
      command: `pnpm exec next start -H 127.0.0.1 -p ${PORT + 3}`,
      url: `http://127.0.0.1:${PORT + 3}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        LIVE_CONVERSION: 'on',
        X_BEARER_TOKEN: 'e2e-fake',
        LIVE_BUDGET_USD: '5',
        LIVE_PER_IP_PER_MIN: '100',
        X_API_BASE_URL: 'http://127.0.0.1:3499',
      },
    },
  ],
})
