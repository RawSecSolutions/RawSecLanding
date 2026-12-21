import { defineConfig } from 'vitest/config'

// Pruebas de la lógica, sin navegador: pnpm test
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
})
