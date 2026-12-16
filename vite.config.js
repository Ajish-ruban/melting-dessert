import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// On GitHub Pages the app is served from /melting-dessert/
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/melting-dessert/' : '/',
  plugins: [react(), tailwindcss()],
})
