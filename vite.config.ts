
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // 'base' thiết lập đường dẫn gốc. 
  // Sử dụng './' (relative path) giúp ứng dụng hoạt động dù bạn đặt tên repo là gì.
  base: './',
  server: {
    port: 3000
  },
  build: {
    outDir: 'dist',
  }
});
