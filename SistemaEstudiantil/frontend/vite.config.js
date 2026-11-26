import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Todas las llamadas /api van al API Gateway, que las reparte entre los microservicios
    proxy: {
      '/api': 'http://localhost:9000',
    },
  },
})
