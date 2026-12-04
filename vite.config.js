import { defineConfig } from 'vite';

// Tauri sirve el dev server en un puerto fijo y carga dist/ en producción.
export default defineConfig({
  clearScreen: false,
  server: { port: 1420, strictPort: true, host: process.env.TAURI_DEV_HOST || false },
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  build: { target: 'es2022', sourcemap: !!process.env.TAURI_ENV_DEBUG },
});
