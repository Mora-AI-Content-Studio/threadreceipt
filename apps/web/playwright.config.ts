import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { chromium, defineConfig } from '@playwright/test'

// One browser, one worker (machine rules).
// Browser: PW_CHROMIUM_PATH if set; else Playwright's pinned build; else, when that build isn't downloaded (the
// lockfile moved ahead of the local cache), the newest cached headless shell, so a run never downloads one.
function cachedHeadlessShell(): string | undefined {
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), 'Library', 'Caches', 'ms-playwright')
  if (!existsSync(cache)) return undefined
  const builds = readdirSync(cache)
    .filter((d) => /^chromium_headless_shell-\d+$/.test(d))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
  for (const b of builds) {
    for (const sub of [
      'chrome-headless-shell-mac-arm64',
      'chrome-headless-shell-mac-x64',
      'chrome-headless-shell-linux64',
    ]) {
      const exe = join(cache, b, sub, 'chrome-headless-shell')
      if (existsSync(exe)) return exe
    }
  }
  return undefined
}
const executablePath =
  process.env.PW_CHROMIUM_PATH || (existsSync(chromium.executablePath()) ? undefined : cachedHeadlessShell())

// Ports: E2E_PORT (default 3417) and the next three for the app servers, E2E_PORT + 82 for the X stand-in and
// E2E_PORT + 83 for the FxTwitter stand-in. Set a
// different base to run beside another session's e2e run.
const PORT = Number(process.env.E2E_PORT) || 3417
const MOCK_X = PORT + 82
const MOCK_FX = PORT + 83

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
    { command: `node e2e/mock-x.mjs ${MOCK_X}`, url: `http://127.0.0.1:${MOCK_X}/health`, reuseExistingServer: false },
    {
      command: `node e2e/mock-fx.mjs ${MOCK_FX}`,
      url: `http://127.0.0.1:${MOCK_FX}/health`,
      reuseExistingServer: false,
    },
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
        FXTWITTER_BASE_URL: 'http://127.0.0.1:9',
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
        FXTWITTER_BASE_URL: 'http://127.0.0.1:9',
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
        X_API_BASE_URL: `http://127.0.0.1:${MOCK_X}`,
        // FxTwitter answers its fixtures; any other post is its 404, which falls back to the X stand-in.
        FXTWITTER_BASE_URL: `http://127.0.0.1:${MOCK_FX}`,
      },
    },
  ],
})
