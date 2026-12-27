import { defineConfig } from '@playwright/test'

// The browser test clicks through the app as it is built for production, served by the
// preview, against the backend's app for it, app.e2e:app, which is seeded and shows what it
// mailed (see ../backend/app/e2e.py).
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
