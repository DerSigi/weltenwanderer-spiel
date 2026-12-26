// Baut das Spiel (eine HTML-Datei) und den LAN-Server: node build.mjs
import * as esbuild from 'esbuild'; import fs from 'node:fs'; import { neues, neuesBilder } from './tools/neues.mjs';
const liste = neues();
const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', define: { __NEUES__: JSON.stringify(liste), __NEUES_BILDER__: JSON.stringify(neuesBilder(liste)) }, loader: { '.webp': 'dataurl', '.mp3': 'dataurl', '.opus': 'dataurl' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
// Schriften (Barlow Condensed und Archivo breit, SIL OFL, liegen beim Launcher in desktop/start/), Stil und Menü-Gestaltung stehen mit in der HTML-Datei
const schrift = [500, 600, 700].map(w => `@font-face{font-family:"Barlow Condensed";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`desktop/start/BarlowCondensed-${w}.woff2`, 'base64')}) format("woff2")}`).join('');
const titel = `@font-face{font-family:"Archivo Breit";font-weight:800;src:url(data:font/woff2;base64,${fs.readFileSync('desktop/start/ArchivoBreit-800.woff2', 'base64')}) format("woff2")}`;
const css = schrift + titel + (await esbuild.transform(['stil', 'hud', 'menue', 'hauptmenue'].map(n => fs.readFileSync(`src/ui/${n}.css`, 'utf8')).join('\n'), { loader: 'css', minify: true })).code;
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', fs.readFileSync('index.template.html', 'utf8').replace('/*STIL*/', () => css).replace('/*BUNDLE*/', () => js));
await esbuild.build({ entryPoints: ['src/net/start.js'], bundle: true, platform: 'node', format: 'cjs', outfile: 'dist/weltenwanderer-server.cjs', minify: true, logLevel: 'warning' });
console.log('dist/index.html', (fs.statSync('dist/index.html').size / 1024).toFixed(0), 'KB · dist/weltenwanderer-server.cjs', (fs.statSync('dist/weltenwanderer-server.cjs').size / 1024).toFixed(0), 'KB');
