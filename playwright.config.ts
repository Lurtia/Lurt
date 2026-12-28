// Browser tests (*.e2e.ts) against Storybook. How to use them: docs/quality.md.
//
//   STORYBOOK_PORT=6123  build this checkout's Storybook and serve it there
//   STORYBOOK_URL=...    use a Storybook that is already running
//   neither              build and serve on a free port
import { execFileSync } from 'node:child_process';

import { defineConfig, devices } from '@playwright/test';

// The OS hands out the port, so parallel runs never share a server. The config
// is loaded again in each worker, which inherits the variable.
function freePort() {
  const script =
    "const s=require('net').createServer();s.listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})";
  return execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' }).trim();
}

const external = process.env.STORYBOOK_URL;
if (!external) process.env.STORYBOOK_PORT ||= freePort();
const port = process.env.STORYBOOK_PORT;
const baseURL = external ? `${external.replace(/\/+$/, '')}/` : `http://127.0.0.1:${port}/`;

export default defineConfig({
  testDir: './src',
  testMatch: '**/*.e2e.ts',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: Number(process.env.E2E_WORKERS || 2),
  timeout: 60_000,
  reporter: [['list']],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: external
    ? undefined
    : {
        command: `node scripts/serve-storybook.mjs --port ${port}${process.env.E2E_SKIP_BUILD ? ' --no-build' : ''}`,
        url: `${baseURL}index.json`,
        // A server already on the port may be another checkout's.
        reuseExistingServer: false,
        timeout: 180_000,
        stdout: 'ignore',
        stderr: 'pipe',
      },
});
