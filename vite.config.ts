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
      includeAssets: ['icono-v3.svg', 'icono-180-v3.png'],
      manifest: {
        name: 'Proteína & Barriga Plana',
        short_name: 'Proteína',
        description: 'Control alimenticio personal: proteína, déficit moderado y menos hinchazón.',
        lang: 'es',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#111827',
        theme_color: '#111827',
        icons: [
          { src: 'icono-192-v3.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512-v3.png', sizes: '512x512', type: 'image/png' },
          // El dibujo cabe en la zona segura, así que el mismo PNG sirve como «maskable»
          { src: 'icono-512-v3.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
}))
