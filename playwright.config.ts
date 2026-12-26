import { defineConfig, devices } from '@playwright/test'

const port = 3210

// Runs against the production build, the same code that is deployed.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // No retries: a test that passes only sometimes should be fixed, not hidden.
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    // WebKit, the engine of Safari. Close to a real iPhone, but not the same.
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: {
    command: `npm start -- -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
})
