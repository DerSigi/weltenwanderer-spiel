// Baut das Spiel (eine HTML-Datei) und den LAN-Server: node build.mjs
import * as esbuild from 'esbuild'; import fs from 'node:fs';
const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', loader: { '.webp': 'dataurl', '.mp3': 'dataurl' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', fs.readFileSync('index.template.html', 'utf8').replace('/*BUNDLE*/', () => js));
await esbuild.build({ entryPoints: ['src/net/server.js'], bundle: true, platform: 'node', format: 'cjs', outfile: 'dist/weltenwanderer-server.cjs', minify: true, logLevel: 'warning' });
console.log('dist/index.html', (fs.statSync('dist/index.html').size / 1024).toFixed(0), 'KB · dist/weltenwanderer-server.cjs', (fs.statSync('dist/weltenwanderer-server.cjs').size / 1024).toFixed(0), 'KB');
