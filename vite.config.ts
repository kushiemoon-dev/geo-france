import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        // Cache app shell only: rock images cached on-demand via runtime caching
        globPatterns: ['**/*.{js,css,html,svg,woff2,pbf}', 'og-image.png', 'favicon.svg'],
        globIgnores: ['**/data/*.pmtiles', '**/images/rocks/**'],
        runtimeCaching: [
          {
            // Rock images cached on first visit
            urlPattern: /\/images\/rocks\/.+\.jpg$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'rock-images',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 90 },
            },
          },
        ],
      },
      manifest: false, // We have our own manifest.webmanifest
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'maplibre', test: /node_modules[\\/]maplibre-gl[\\/]/ },
            { name: 'pmtiles', test: /node_modules[\\/]pmtiles[\\/]/ },
          ],
        },
      },
    },
  },
})
