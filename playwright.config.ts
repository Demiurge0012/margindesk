import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', timeout: 30000, fullyParallel: false, workers: 1,
  use: { baseURL: process.env.MARGINDESK_BASE_URL || 'http://127.0.0.1:5191', viewport: { width: 1440, height: 1000 }, trace: 'retain-on-failure' },
  webServer: process.env.MARGINDESK_BASE_URL ? undefined : { command: 'npm run dev', url: 'http://127.0.0.1:5191', reuseExistingServer: !process.env.CI },
});
