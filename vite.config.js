import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// The pages: the landing page, the app demo, the rider app and its screen gallery
export default defineConfig({
  base: '/evdrive/',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        demo: resolve(import.meta.dirname, 'demo.html'),
        app: resolve(import.meta.dirname, 'app.html'),
        screens: resolve(import.meta.dirname, 'screens.html')
      }
    }
  }
});
