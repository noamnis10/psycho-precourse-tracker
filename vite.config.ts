/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const BASE = '/psycho-precourse-tracker/';

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'reminders.ics', 'splash.webp'],
      manifest: {
        name: 'מעקב טרום קורס פסיכומטרי',
        short_name: 'פסיכומטרי',
        description: 'לוח זמנים ומעקב התקדמות לטרום קורס',
        lang: 'he',
        dir: 'rtl',
        theme_color: '#f3f5fa',
        background_color: '#f3f5fa',
        display: 'standalone',
        start_url: BASE,
        scope: BASE,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,ics}'] },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
