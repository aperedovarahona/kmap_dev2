import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // xfwd: el backend recibe la IP real del cliente (necesaria para limitar intentos fallidos)
      '/api': { target: 'http://localhost:4000', xfwd: true },
      '/uploads': 'http://localhost:4000',
    },
  },
});
