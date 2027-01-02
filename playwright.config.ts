import { defineConfig } from '@playwright/test'

// Each worktree starts its own server, so set PORT when several run at once.
const port = Number(process.env.PORT ?? 5199)

export default defineConfig({
  testDir: 'tests',
  outputDir: 'node_modules/.tmp/playwright',
  forbidOnly: true,
  workers: 2,
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' }, testMatch: 'plan-origin.spec.ts' },
  ],
  webServer: [{
    command: `npm run dev -- --port ${port} --strictPort`,
    env: { KILALA_FAKE_AI: '1' },
    port,
    reuseExistingServer: false,
  }, {
    command: `npm run build && npm run preview -- --port ${port + 10000} --strictPort`,
    port: port + 10000,
  }],
})
