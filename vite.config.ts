import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
