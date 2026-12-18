import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/api/auth': {
        target: 'https://superapp.sga-cakrawala.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/auth/, '/auth/v1'),
      },
      '/api/cakfest': {
        target: 'https://superapp.sga-cakrawala.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/cakfest/, '/cakfest/v1'),
      },
    },
  },
})