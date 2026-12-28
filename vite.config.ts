import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/nwdp-api': {
        target: 'https://nwdp.nwic.gov.in',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/nwdp-api/, ''),
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          'charts-vendor': ['recharts'],
          'three-vendor': ['three'],
          'motion-vendor': ['motion', 'lucide-react'],
        },
      },
    },
  },
});
