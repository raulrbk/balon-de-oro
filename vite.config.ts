import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // Los *.spec.ts de e2e/ son de Playwright, no de Vitest
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
