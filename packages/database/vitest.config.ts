import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.test.ts'],
    // Cada prueba arranca un Postgres en WebAssembly: se da margen en CI.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
