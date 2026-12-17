import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

// On GitHub Pages the app is served from /melting-dessert/
export default defineConfig(({ mode }) => ({
  base: process.env.GITHUB_PAGES ? '/melting-dessert/' : '/',
  // `npm run dev:phone` serves over https so phones on the Wi-Fi allow location access.
  plugins: [react(), tailwindcss(), ...(mode === 'phone' ? [basicSsl()] : [])],
}))
