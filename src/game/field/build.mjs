import {readFileSync,writeFileSync} from 'node:fs'
const load=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const dir='../../world/extra-maps/'
const flat=src=>src.replace(/^import .*$/gm,'').replace(/^export /gm,'')
const {maps}=await import(dir+'index.mjs')
const islands=maps.map(({id})=>'const '+id+'=(()=>{'+load(dir+id+'.mjs').replace('export default','return')+'})();')
const parts=[...islands,flat(load(dir+'index.mjs')),...['vitals','loot','tactics','arena'].map(m=>flat(load(m+'.mjs')))]
writeFileSync(process.argv[2]||'Inselkampf.html',load('arena.html.in').replace('/* MODULES */',()=>parts.join('\n')))
