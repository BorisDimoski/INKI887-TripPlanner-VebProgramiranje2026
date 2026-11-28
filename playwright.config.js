import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  timeout: 45000,
  workers: 1,
  // Тестовите секогаш стартуваат изолиран сервер за да не менуваат податоци во активниот localhost.
  webServer: {
    command: 'node server/test/preview.js',
    env: { PREVIEW_PORT: '15384', PREVIEW_CAPTURE_MAIL: 'true' },
    url: 'http://127.0.0.1:15384/api/health',
    reuseExistingServer: false,
  },
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:15384',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    // Playwright ја користи својата верзија на Chrome for Testing, дури и кога Chrome не е системски инсталиран.
    { name: 'Chrome', use: { browserName: 'chromium', channel: 'chromium' } },
    { name: 'Edge', use: { browserName: 'chromium', channel: 'msedge' } },
    { name: 'WebKit', use: { browserName: 'webkit' } },
    { name: 'Firefox', use: { browserName: 'firefox' } },
  ],
});
