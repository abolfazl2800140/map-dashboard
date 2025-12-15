import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0', // این باعث میشه روی همه IP ها listen کنه
    port: 5173,
  },
});
