// Baut das Spiel (eine HTML-Datei) und den LAN-Server: node build.mjs
import * as esbuild from 'esbuild'; import fs from 'node:fs';
const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', loader: { '.webp': 'dataurl' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
fs.mkdirSync('dist', { recursive: true });
// Lobby-Schrift „Lilita One“ (SIL Open Font License, fonts/OFL-LilitaOne.txt) direkt in die HTML-Datei einbetten
const font = `@font-face{font-family:'Lilita One';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync('fonts/LilitaOne-latin.woff2').toString('base64')}) format('woff2')}`;
fs.writeFileSync('dist/index.html', fs.readFileSync('index.template.html', 'utf8').replace('/*FONT*/', () => font).replace('/*BUNDLE*/', () => js));
await esbuild.build({ entryPoints: ['src/net/server.js'], bundle: true, platform: 'node', format: 'cjs', outfile: 'dist/weltenwanderer-server.cjs', minify: true, logLevel: 'warning' });
console.log('dist/index.html', (fs.statSync('dist/index.html').size / 1024).toFixed(0), 'KB · dist/weltenwanderer-server.cjs', (fs.statSync('dist/weltenwanderer-server.cjs').size / 1024).toFixed(0), 'KB');
