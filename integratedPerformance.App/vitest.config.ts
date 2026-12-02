import { defineConfig } from 'vitest/config'

// `globals` lets tests use describe/it/expect without importing them, which avoids a duplicate-vitest problem on Windows
// drive-letter paths.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: true,
  },
})
