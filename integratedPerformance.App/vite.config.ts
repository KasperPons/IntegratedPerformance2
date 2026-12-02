import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5273,
    // Proxy every /api route to the local IntegratedPerformance.Api (dotnet run, http://localhost:5399), so a new
    // endpoint needs no entry here. Swagger is proxied too, so the header's Swagger link works same-origin.
    proxy: {
      '/api': 'http://localhost:5399',
      '/swagger': 'http://localhost:5399',
      '/openapi': 'http://localhost:5399',
    },
  },
})
