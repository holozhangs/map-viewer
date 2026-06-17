import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/map/viewer/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['devlocal.bitmappro.com', 'localhost'],
    proxy: {
      '/bac': {
        target: 'https://dev16.bitmappro.com',
        changeOrigin: true,
        secure: false,
        cookieDomainRewrite: { '*': '' },
      },
    },
  },
})
