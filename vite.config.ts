import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `vite build --mode gas` genera un único HTML (sin PWA) para pegarlo en Google Apps Script
export default defineConfig(({ mode }) => ({
  base: './',
  build: mode === 'gas' ? { outDir: 'dist-gas', chunkSizeWarningLimit: 5000 } : {},
  // En la versión de Apps Script se usa Preact (compatible con React) para que el archivo a pegar pese menos
  resolve: mode === 'gas'
    ? {
        alias: [
          { find: 'virtual:pwa-register', replacement: '/src/sw-vacio.ts' },
          { find: 'react-dom/client', replacement: 'preact/compat/client' },
          { find: 'react/jsx-runtime', replacement: 'preact/jsx-runtime' },
          { find: /^react(-dom)?$/, replacement: 'preact/compat' },
        ],
      }
    : {},
  plugins: [
    react(),
    tailwindcss(),
    mode === 'gas' && viteSingleFile({ removeViteModuleLoader: true }),
    mode !== 'gas' && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Proteína & Barriga Plana',
        short_name: 'Proteína',
        description: 'Control alimenticio personal: proteína, déficit moderado y menos hinchazón.',
        lang: 'es',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b0f0d',
        theme_color: '#059669',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
}))
