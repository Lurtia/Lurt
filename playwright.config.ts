// Browser tests (*.e2e.ts) against Storybook. How to use them: docs/quality.md.
//
//   STORYBOOK_PORT=6123  serve this checkout's Storybook there
//   STORYBOOK_URL=...    use a Storybook that is already running
//   neither              serve it on a free port
//   E2E_WORKERS=4        parallel browsers, instead of as many as the machine has room for
import { execFileSync } from 'node:child_process';
import { availableParallelism, loadavg } from 'node:os';

import { defineConfig, devices } from '@playwright/test';

// The OS hands out the port, so parallel runs never share a server. The config
// is loaded again in each worker, which inherits the variable.
function freePort() {
  const script =
    "const s=require('net').createServer();s.listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})";
  return execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' }).trim();
}

// One worker for every two idle cores, from 2 to 6: more gains little and
// takes the machine from whatever else runs on it. Frame recordings of a starved
// browser are what turns flaky.
function idleWorkers() {
  const idle = availableParallelism() - loadavg()[0]!;
  return String(Math.min(6, Math.max(2, Math.floor(idle / 2))));
}
// Decided once, by the first load of the config.
process.env.E2E_WORKERS ||= idleWorkers();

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
  workers: Number(process.env.E2E_WORKERS),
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
        command: `node scripts/serve-storybook.mjs --port ${port}`,
        url: `${baseURL}index.json`,
        // A server already on the port may be another checkout's.
        reuseExistingServer: false,
        timeout: 180_000,
        stdout: 'ignore',
        stderr: 'pipe',
      },
});
