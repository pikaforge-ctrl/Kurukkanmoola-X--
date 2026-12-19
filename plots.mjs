import {readFileSync,writeFileSync} from 'node:fs'
// Export JSON.stringify(__PERUNNA__.world.town.placed.map(({type,x,z}) =>
//   [type, Math.round(x)+', '+Math.round(z)])) from the running debug build.
if(!process.argv[2]) throw Error('Pass the live browser plot export as a JSON file. Headless layouts can differ.')
const rows=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''))
if(!Array.isArray(rows)||!rows.every(r=>Array.isArray(r)&&r.length===2&&typeof r[0]==='string'&&/^-?\d+, -?\d+$/.test(r[1]))||!rows.some(([type])=>type==='supermarket'))throw Error('Invalid live plot export')
writeFileSync(new URL('./plots.json',import.meta.url),JSON.stringify(rows))
