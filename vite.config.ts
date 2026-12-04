import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor';
          }
          if (id.includes('src/data/studyData.json')) {
            return 'study-data';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5179,
    strictPort: true,
    watch: {
      ignored: ['**/public/materials/**'],
    },
  },
});
