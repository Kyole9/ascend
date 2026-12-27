import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Default build: installable offline PWA. `--mode single`: one self-contained HTML file.
export default defineConfig(({ mode }) => ({
  base: './',
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', copyPublicDir: mode !== 'single' },
  define: { __SINGLE__: JSON.stringify(mode === 'single') },
  plugins: [
    react(),
    mode === 'single'
      ? viteSingleFile()
      : VitePWA({
          registerType: 'autoUpdate',
          injectRegister: 'script-defer',
          includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
          workbox: { globPatterns: ['**/*.{js,css,html,woff2,svg,png}'] },
          manifest: {
            name: 'ASCEND', short_name: 'ASCEND',
            description: 'The self-mastery system. Private, offline, yours.',
            theme_color: '#0e0e0f', background_color: '#0e0e0f', display: 'standalone', start_url: './', scope: './',
            icons: [
              { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
          },
        }),
  ],
}))
