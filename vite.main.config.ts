import { defineConfig } from 'vite';
import { pluginHotRestart } from './vite.base';

// https://vitejs.dev/config
export default defineConfig({
  build: {
    rollupOptions: {
      external: [
        "better-sqlite3",
        "faiss-node",
        "sharp"
      ],
    },
  },
  plugins: [
    pluginHotRestart('restart')
  ],
});
