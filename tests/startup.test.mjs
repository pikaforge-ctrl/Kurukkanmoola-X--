import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('startup and game load the same versioned account module',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const html=read('index.html')
 assert.match(html,/src="menu\.js(?:\?v=[\w-]+)?"/)
 const loader=read('menu.js')
 assert.match(loader,/import\('\.\/src\/game\.js\?v=[\w-]+'\)/)
 const url=loader.match(/import\('\.\/src\/(account\.js\?v=[\w-]+)'\)/)?.[1]
 assert.ok(url,'menu must import a versioned account module')
 assert.ok(read('src/game.js').includes("from './"+url+"'"))
 assert.match(read('src/account.js'),/export const secret=/)
})
