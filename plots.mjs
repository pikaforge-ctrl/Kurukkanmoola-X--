import {buildTownHeadless} from './tests/support/build-town.mjs'
import {writeFileSync} from 'node:fs'
const rows=buildTownHeadless().town.placed.map(({type,x,z})=>[type,Math.round(x)+', '+Math.round(z)])
console.log(rows.filter(r=>r[0]==='supermarket'))
writeFileSync('plots.json',JSON.stringify(rows))
