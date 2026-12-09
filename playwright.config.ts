import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.DAYLIST_TEST_URL ?? 'http://127.0.0.1:4180'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.DAYLIST_CHROME_PATH },
  },
  webServer: process.env.DAYLIST_TEST_URL ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4180 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
})
