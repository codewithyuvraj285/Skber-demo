import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `base: './'` keeps every asset relative, so the app works both at
// https://user.github.io/<repo>/ and on a custom domain. HashRouter is used
// for navigation, which also makes deep links survive a page refresh on
// GitHub Pages without a 404.html fallback.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
})
