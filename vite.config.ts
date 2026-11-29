import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ command, mode }) => ({
  base: command === 'serve' ? '/' : mode === 'capacitor' ? './' : '/purrnap/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      disable: mode === 'capacitor',
      registerType: 'prompt',
      includeAssets: ['icons/catnap.svg'],
      manifest: {
        name: 'Purrnap — Antigravity Limit Tracker',
        short_name: 'Purrnap',
        description: 'A cozy local tracker for Antigravity model resets.',
        start_url: './',
        scope: './',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'any',
        theme_color: '#FFF6E9',
        background_color: '#FFF6E9',
        icons: [
          {
            src: 'icons/catnap-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/catnap-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/catnap-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff,woff2,svg,png,webmanifest,ico}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
      },
    }),
  ],
}))
