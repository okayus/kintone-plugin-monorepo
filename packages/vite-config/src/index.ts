import path from 'path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';

import type { UserConfig } from 'vite';

export interface KintonePluginViteOptions {
  root: string;
  entry: 'config' | 'desktop';
  entryPath?: string;
}

export function createKintonePluginViteConfig(
  options: KintonePluginViteOptions
): UserConfig {
  const { root, entry, entryPath } = options;
  const defaultEntryPath =
    entry === 'config' ? 'src/config/index.tsx' : 'src/desktop/index.tsx';
  const resolvedEntryPath = entryPath ?? defaultEntryPath;

  return defineConfig({
    root,
    publicDir: 'plugin',
    build: {
      target: 'es2015',
      outDir: path.resolve(root, `dist/${entry}`),
      emptyOutDir: false,
      sourcemap: true,
      minify: 'esbuild',
      chunkSizeWarningLimit: 1000,
      reportCompressedSize: true,
      rollupOptions: {
        input: {
          [entry]: path.resolve(root, resolvedEntryPath),
        },
        output: {
          format: 'iife',
          entryFileNames: 'js/[name].js',
          chunkFileNames: 'js/[name]-chunk.js',
        },
      },
    },
    plugins: [react(), tsconfigPaths()],
  }) as UserConfig;
}

export function createConfigViteConfig(
  root: string,
  entryPath?: string
): UserConfig {
  return createKintonePluginViteConfig({ root, entry: 'config', entryPath });
}

export function createDesktopViteConfig(
  root: string,
  entryPath?: string
): UserConfig {
  return createKintonePluginViteConfig({ root, entry: 'desktop', entryPath });
}
