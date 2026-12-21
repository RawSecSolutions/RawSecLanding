import { defineConfig, devices } from '@playwright/test'

/**
 * Pruebas en navegador, en computador y en celular: pnpm build && pnpm test:e2e
 *
 * Usan WebGL por software (SwiftShader), así corren en cualquier equipo, sin tarjeta de video.
 * Si no tienes los navegadores de Playwright, instala uno con `npx playwright install chromium`
 * o usa tu Chrome con CHROME_PATH=/ruta/a/chrome.
 */
const port = Number(process.env.PORT_PRUEBAS ?? 3210)

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  expect: { timeout: 45_000 },
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    launchOptions: {
      executablePath: process.env.CHROME_PATH || undefined,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  projects: [
    { name: 'computador', use: { viewport: { width: 1440, height: 900 } }, testMatch: /(computador|todos)\.spec\.ts/ },
    { name: 'celular', use: { ...devices['Pixel 7'] }, testMatch: /(celular|todos)\.spec\.ts/ },
  ],
  webServer: {
    command: `pnpm start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    timeout: 90_000,
  },
})
