import { defineConfig } from 'vite';
import { resolve } from 'node:path';

/**
 * Configuración principal de Vite para C-PRE Voltex.
 * Organizada por bloques para facilitar diagnósticos en logs de Render.
 */
export default defineConfig(({ mode }) => {
  const isProduction = mode === 'production';

  return {
    // 1. Raíz del proyecto web
    root: '.',

    // 2. Ruta base pública (compatible con despliegues directos en Render)
    base: '/',

    // 3. Alias de importación para mantener la arquitectura modular limpia
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@core': resolve(__dirname, 'src/core'),
        '@modules': resolve(__dirname, 'src/modules'),
        '@styles': resolve(__dirname, 'src/styles'),
        '@assets': resolve(__dirname, 'src/assets'),
      },
    },

    // 4. Servidor local de desarrollo
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: false,
      open: false,
    },

    // 5. Servidor de vista previa (útil para pruebas de build)
    preview: {
      host: '0.0.0.0',
      port: Number(process.env.PORT) || 4173,
      strictPort: false,
    },

    // 6. Compilación de producción para Render
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: !isProduction,
      target: 'es2022',
      assetsDir: 'assets',
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
        },
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              return 'vendor';
            }
            if (id.includes('/src/modules/')) {
              return 'voltex-modules';
            }
            return undefined;
          },
        },
      },
    },

    // 7. Constantes globales de entorno para telemetría y modo
    define: {
      __VOLTEX_APP_NAME__: JSON.stringify('C-PRE Voltex'),
      __VOLTEX_BUILD_MODE__: JSON.stringify(mode),
      __VOLTEX_SPLASH_LOCK_MS__: 30000,
    },

    // 8. Limpieza de logs en producción final
    esbuild: {
      drop: isProduction ? ['debugger'] : [],
    },
  };
});
