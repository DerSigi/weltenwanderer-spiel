import {readFileSync, writeFileSync} from 'node:fs'
import {maps} from './index.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const source=maps.map(({id})=>'const '+id+'=(()=>{'+read(id+'.mjs').replace('export default','return')+'})();').join('\n')
const api=read('index.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')
writeFileSync(process.argv[2]||'Inseltest.html',read('preview.html.in').replace('/* WORLDS */',()=>source+'\n'+api))
