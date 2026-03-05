/**
 * Latch Extension — Build Script
 * Bundles content script (with all modules) and background service worker
 * into single files using esbuild.
 */

import * as esbuild from 'esbuild';

const isWatch = process.argv.includes('--watch');

const commonOptions = {
  bundle: true,
  minify: !isWatch,
  sourcemap: isWatch ? 'inline' : false,
  target: ['chrome120'],
  logLevel: 'info',
  drop: isWatch ? [] : ['console'],
};

async function build() {
  // Content script: bundles all modules into a single IIFE
  const contentBuild = esbuild.build({
    ...commonOptions,
    entryPoints: ['src/content.js'],
    outfile: 'dist/content.bundle.js',
    format: 'iife',
  });

  // Background service worker: single file, no module imports
  const backgroundBuild = esbuild.build({
    ...commonOptions,
    entryPoints: ['src/background.js'],
    outfile: 'dist/background.bundle.js',
    format: 'iife',
  });

  await Promise.all([contentBuild, backgroundBuild]);
  console.log('Build complete: dist/content.bundle.js + dist/background.bundle.js');
}

if (isWatch) {
  // Watch mode: rebuild on file changes
  const ctx1 = await esbuild.context({
    ...commonOptions,
    entryPoints: ['src/content.js'],
    outfile: 'dist/content.bundle.js',
    format: 'iife',
  });
  const ctx2 = await esbuild.context({
    ...commonOptions,
    entryPoints: ['src/background.js'],
    outfile: 'dist/background.bundle.js',
    format: 'iife',
  });
  await Promise.all([ctx1.watch(), ctx2.watch()]);
  console.log('Watching for changes...');
} else {
  build().catch((err) => {
    console.error('Build failed:', err);
    process.exit(1);
  });
}
