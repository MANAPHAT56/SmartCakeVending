import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import tailwindcss from '@tailwindcss/vite' // 👈 1. เพิ่มบรรทัดนี้เข้ามา

export default defineConfig({
  plugins: [
    tanstackRouter(), 
    tailwindcss(), // 👈 2. เพิ่มตัวนี้เข้าไปในลิสต์ plugins
    tsconfigPaths()
  ],
  server: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 5173, 
    strictPort: true, 
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_API_TARGET || 'http://backend:3000',
        changeOrigin: true,
        ws: true,
      }
    }
  }
})