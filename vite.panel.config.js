import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Barista va admin paneli. Ikki xil yig'iladi:
//   npm run build        — mini-app bilan birga GitHub Pages'ga: dist/panel (rasmlar mini-app'nikidan, '../rasmlar/...')
//   npm run build:panel  — alohida sayt (Netlify): dist-panel, rasmlar o'zida
export default defineConfig(({ mode }) => {
  const pages = mode === 'pages'
  return {
    plugins: [react()],
    root: 'panel',
    base: './',
    publicDir: pages ? false : '../public',
    define: { 'import.meta.env.VITE_RASM_ASOS': JSON.stringify(pages ? '../' : '') },
    build: { outDir: pages ? '../dist/panel' : '../dist-panel', emptyOutDir: true },
  }
})
