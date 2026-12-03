import { defineConfig } from 'vite';

export default defineConfig({
  base: '/InvGE/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      input: './index.html'
    }
  }
});
