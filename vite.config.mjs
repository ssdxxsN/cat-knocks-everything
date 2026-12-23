import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: false,
  server: {
    watch: {
      ignored: ['**/.layout-profile/**'],
    },
  },
});
