import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' — GitHub Pages'da istalgan repo nomi ostida ishlashi uchun
export default defineConfig({
  plugins: [react()],
  base: './',
})
