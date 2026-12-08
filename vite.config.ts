import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createBoardApiMiddleware } from './server/boardApi.mjs';

function dueTwinBoardApiPlugin() {
  const middleware = createBoardApiMiddleware();
  return {
    name: 'due-twin-board-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), dueTwinBoardApiPlugin()],
});
