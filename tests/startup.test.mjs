import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('startup and game load the same versioned account module',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const html=read('index.html')
 const version=html.match(/game\.js\?v=([\w-]+)/)[1]
 const url='account.js?v='+version
 assert.ok(html.includes("import('./src/"+url+"')"))
 assert.ok(read('src/game.js').includes("from './"+url+"'"))
 assert.match(read('src/account.js'),/export const secret=/)
})
