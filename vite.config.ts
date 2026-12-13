import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const hasLocalNtc = fs.existsSync(
    path.resolve(__dirname, 'public/jlassets/neural/ntc_weights.json'),
  );
  const hasLocalBakedGi = fs.existsSync(
    path.resolve(__dirname, 'public/jlassets/baked/baked_gi_meta.json'),
  );
  const customMocapSlots = [
    'crawler_ritual',
    'weird_touch_push',
    'weird_patti_rip',
    'finisher_gesture',
  ];
  const customMocapFiles = customMocapSlots.filter((name) =>
    fs.existsSync(path.resolve(__dirname, `public/jlassets/anims/${name}.fbx`)),
  );
  return {
    define: {
      __HAS_LOCAL_NTC__: JSON.stringify(hasLocalNtc),
      __HAS_LOCAL_BAKED_GI__: JSON.stringify(hasLocalBakedGi),
      __CUSTOM_MOCAP_FILES__: JSON.stringify(customMocapFiles),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
