const { defineConfig, devices } = require('@playwright/test');
const buggy = process.env.BUGS === '1';
const folder = buggy ? 'reports/buggy' : 'reports/clean';

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Keep the commit author's name and email out of the public report.
  captureGitInfo: { commit: false, diff: false },
  // No retries: a test that only passes the second time should be looked at.
  retries: 0,
  outputDir: buggy ? 'test-results/buggy' : 'test-results/clean',
  expect: { timeout: 3000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: folder, open: 'never', title: buggy ? 'Tuckaway, buggy version' : 'Tuckaway, working version' }],
    ...(buggy ? [['json', { outputFile: 'reports/buggy-results.json' }]] : []),
  ],
  use: {
    baseURL: 'http://localhost:4173',
    timezoneId: 'America/Chicago',
    screenshot: 'on',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /phone/ },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'node scripts/serve.js', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
});
