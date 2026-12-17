import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// VITE_BASE sets the public path for static hosting, e.g. "/RE-Lore-RAG-System/"
// for GitHub Pages. Defaults to "/" for local dev and Docker.
const base = process.env.VITE_BASE || '/'
const isDemo = process.env.VITE_DEMO === 'true'
const SITE_URL = `https://premity.github.io${base}`

/** Link-preview (Open Graph / Twitter) tags, added to the static demo build only. */
function socialMeta(): Plugin {
  const title = 'RE Lore Oracle: graph-augmented RAG over Resident Evil lore'
  const description =
    'Interactive demo: knowledge graph + hybrid vector search + cross-encoder reranking + CLIP image retrieval, orchestrated with LangGraph.'
  return {
    name: 'social-meta',
    transformIndexHtml: () => [
      ['og:type', 'website'],
      ['og:url', SITE_URL],
      ['og:title', title],
      ['og:description', description],
      ['og:image', `${SITE_URL}og-image.png`],
    ]
      .map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const }))
      .concat(
        [
          ['twitter:card', 'summary_large_image'],
          ['twitter:title', title],
          ['twitter:description', description],
          ['twitter:image', `${SITE_URL}og-image.png`],
        ].map(([name, content]) => ({ tag: 'meta', attrs: { name, content }, injectTo: 'head' as const })),
      ),
  }
}

export default defineConfig({
  base,
  plugins: [react(), ...(isDemo ? [socialMeta()] : [])],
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
