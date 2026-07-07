import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // loadEnv reads frontend/.env (and .env.local, .env.[mode]) at config time.
  // The empty-string prefix loads all vars, not just VITE_ ones.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_API_URL || 'http://localhost:5432',
          changeOrigin: true,
        },
      },
    },
  }
})
