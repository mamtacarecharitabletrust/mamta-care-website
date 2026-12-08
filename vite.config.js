import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: ['index.html', 'donation-guide.html', 'about.html'],
    },
  },
});
