import { defineConfig } from '@playwright/test'

// The browser test clicks through the app as it is built for production, served by the
// preview, against a backend started with REFERENCE_SEED=true (see ../backend).
export default defineConfig({
  testDir: './e2e',
  // One database under all of them: the tests run one after another.
  workers: 1,
  use: { baseURL: 'http://localhost:5176', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:5176',
    reuseExistingServer: true,
  },
})
