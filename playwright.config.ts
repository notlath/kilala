import { defineConfig } from '@playwright/test'

// Each worktree starts its own server, so set PORT when several run at once.
const port = Number(process.env.PORT ?? 5199)

export default defineConfig({
  testDir: 'tests',
  outputDir: 'node_modules/.tmp/playwright',
  forbidOnly: true,
  workers: 2,
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
  },
})
