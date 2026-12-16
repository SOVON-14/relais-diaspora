import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Proxy /api et /app(s) (Reverb WS) vers nginx local — permet un seul tunnel
// (ex. ngrok) pour servir front + API + websocket depuis le telephone.
const proxyLocal = {
  '/api': { target: 'http://localhost:8080', changeOrigin: true },
  '/app': { target: 'http://localhost:8080', changeOrigin: true, ws: true },
  '/apps': { target: 'http://localhost:8080', changeOrigin: true, ws: true },
}

export default defineConfig({
  server: { proxy: proxyLocal },
  preview: { proxy: proxyLocal },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Supprime les anciens caches Workbox à l'activation : évite qu'un
      // index.html périmé référence des assets hashés supprimés au rebuild.
      workbox: {
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'Relais Diaspora',
        short_name: 'Relais',
        description: 'Restez proche de vos proches, où que vous soyez',
        lang: 'fr',
        theme_color: '#07513F',
        background_color: '#F7F0E8',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
})