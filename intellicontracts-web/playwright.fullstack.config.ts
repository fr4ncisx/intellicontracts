import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/fullstack',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 60000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    viewport: { width: 1280, height: 900 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'bun dist/main.js',
      cwd: '../intellicontracts-api',
      url: 'http://localhost:3001/health/liveness',
      reuseExistingServer: true,
      timeout: 60000,
    },
    {
      command: 'bun run dev',
      cwd: '.',
      url: 'http://localhost:3000',
      reuseExistingServer: true,
      timeout: 60000,
      env: {
        NEXT_PUBLIC_API_URL: 'http://localhost:3001',
      },
    },
  ],
});
