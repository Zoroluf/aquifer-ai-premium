import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Configurable base path for GitHub Pages (e.g., VITE_BASE_PATH=/aquifer-ai-premium/)
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  server: {
    port: 5173,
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
