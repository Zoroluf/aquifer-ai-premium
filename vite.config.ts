import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Configurable base path for GitHub Pages (e.g., VITE_BASE_PATH=/aquifer-ai/)
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Optional local dev proxy pointing to your Cloudflare Worker / server-side proxy
      '/api/aquifer': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:8787',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/aquifer/, ''),
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          charts: ['recharts'],
          leaflet: ['leaflet', 'react-leaflet'],
          motion: ['framer-motion', 'gsap', 'lenis'],
        },
      },
    },
  },
});
