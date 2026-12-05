import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const extRoot = path.resolve('extension');
const distDir = path.join(extRoot, 'dist');

fs.mkdirSync(distDir, { recursive: true });
fs.copyFileSync(path.join(extRoot, 'manifest.json'), path.join(distDir, 'manifest.json'));
fs.copyFileSync(path.join(extRoot, 'popup.html'), path.join(distDir, 'popup.html'));
fs.copyFileSync(path.join(extRoot, 'popup.css'), path.join(distDir, 'popup.css'));

await build({
  entryPoints: [
    path.join(extRoot, 'src/popup.ts'),
    path.join(extRoot, 'src/background.ts'),
  ],
  outdir: distDir,
  bundle: true,
  format: 'esm',
  target: ['chrome120'],
  sourcemap: false,
});

console.log('Built Jevild Chrome Extension into extension/dist');
