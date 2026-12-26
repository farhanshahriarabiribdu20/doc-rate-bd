import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  // fn-admin.html = the admin panel shown inside the farmer app
  build: { rollupOptions: { input: { main: 'index.html', admin: 'fn-admin.html' } } },
})
