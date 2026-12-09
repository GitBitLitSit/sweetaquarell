import { defineConfig, devices } from '@playwright/test';

// Runs against the real Worker (wrangler dev), so /api/checkout talks to Stripe with the test key from .dev.vars.
export default defineConfig({
  testDir: 'tests',
  use: { baseURL: 'http://localhost:8787/' },
  webServer: { command: 'npm run build && npx wrangler dev --port 8787', url: 'http://localhost:8787/', reuseExistingServer: !process.env.CI, timeout: 120000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'narrow', use: { ...devices['Desktop Chrome'], viewport: { width: 320, height: 640 }, hasTouch: true } },
  ],
});
