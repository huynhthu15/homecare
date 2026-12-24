import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

const API_PORT = 4098
const WEB_PORT = 3120
const DEMO_PORT = 3121
const vite = 'node node_modules/vite/bin/vite.js'

/** Runs the production build against the real API with a throwaway database. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 5,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  use: { baseURL: `http://127.0.0.1:${WEB_PORT}`, locale: 'vi-VN', trace: 'retain-on-failure' },
  projects: [
    { name: 'app', testIgnore: /demo\.spec/ },
    { name: 'demo', testMatch: /demo\.spec/, use: { baseURL: `http://127.0.0.1:${DEMO_PORT}` } },
  ],
  webServer: [
    {
      command: 'node backend/src/server.js',
      port: API_PORT,
      env: { PORT: String(API_PORT), DB_PATH: join(tmpdir(), `homecare-e2e-${process.pid}.json`) },
    },
    {
      command: `${vite} build --outDir node_modules/.e2e-site --emptyOutDir && ${vite} preview --outDir node_modules/.e2e-site --port ${WEB_PORT}`,
      port: WEB_PORT,
      env: { VITE_API_URL: `http://127.0.0.1:${API_PORT}` },
    },
    {
      command: `${vite} build --mode demo --outDir node_modules/.e2e-demo --emptyOutDir && ${vite} preview --outDir node_modules/.e2e-demo --port ${DEMO_PORT}`,
      port: DEMO_PORT,
    },
  ],
})
