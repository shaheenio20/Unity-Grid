import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import process from 'node:process'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  ...(process.env.VITE_DEMO_MODE === 'true' ? { cacheDir: 'node_modules/.vite-demo' } : {}),
})
