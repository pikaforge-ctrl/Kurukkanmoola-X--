import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const game=read('src/game.js')
test('missing physical codes still activate map and interaction keys',()=>{
 const code=Function(game.slice(game.indexOf('function gameCode('),game.indexOf('const mapPanel='))+';return gameCode')()
 assert.equal(code({key:'e',code:'Unidentified'}),'KeyE')
 assert.equal(code({key:'M'}),'KeyM')
 assert.equal(code({key:'m',code:'KeyZ'}),'KeyZ')
})
test('resume restores focus and discards elapsed pause time only after the last dialog closes',()=>{
 const dialog={open:true}
 let focused=0
 const sync=Function('dialogs','viewport','document',`
 let paused=true,started=true,previous=99,dragging=true,keys=new Set(['KeyW'])
 const touchCabin=()=>{}
 ${game.slice(game.indexOf('function syncPause()'),game.indexOf('function openDialog('))}
 return ()=>{syncPause();return [paused,previous,keys.size]}
 `)([dialog],{focus(){focused++}},{hidden:false,getElementById:()=>null})
 assert.deepEqual(sync(),[true,99,0])
 assert.equal(focused,0)
 dialog.open=false
 assert.deepEqual(sync(),[false,null,0])
 assert.equal(focused,1)
})
test('world construction reports ordered stages before entering the game',()=>{
 const stages=[...read('src/world.js').matchAll(/await progress\?\.\((\d+)\)/g)].map(m=>Number(m[1]))
 assert.ok(stages.length>=10)
 assert.ok(stages.every((n,i)=>n>(stages[i-1]||72)&&n<92))
})
