import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
            {
              name: 'vendor-supabase',
              test: /node_modules[\\/]@supabase[\\/]/,
            },
            {
              name: 'vendor-charts',
              test: /node_modules[\\/]lightweight-charts[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    exclude: [...configDefaults.exclude, '.kilo/**'],
    isolate: false,
    environment: 'jsdom',
    pool: 'forks',
    maxWorkers: 2,
  },
})
