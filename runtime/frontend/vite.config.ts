import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// VITE_BASE sets the public path for static hosting, e.g. "/RE-Lore-RAG-System/"
// for GitHub Pages. Defaults to "/" for local dev and Docker.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
