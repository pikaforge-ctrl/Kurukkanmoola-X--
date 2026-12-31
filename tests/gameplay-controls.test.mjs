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

test('fallback controls use the same codes as physical keys',()=>{
 const code=Function(game.slice(game.indexOf('function gameCode('),game.indexOf('const mapPanel='))+';return gameCode')()
 for(const [key,expected] of [[' ','Space'],['0','Digit0'],['9','Digit9'],['Control','ControlLeft'],['Shift','ShiftLeft'],[']','BracketRight']]){
  assert.equal(code({key,code:'Unidentified'}),expected)
 }
 assert.equal(code({key:'Control',location:2}),'ControlRight')
})
test('plane and vehicle prompts share inclusive exit limits with the controls',()=>{
 const check=Function('planeSpeed','startupPlane','terrainHeight','isWater','waterLevelAt',game.slice(game.indexOf('function canExitPlane('),game.indexOf('function enterExit('))+';return [canExitPlane(),stoppedForExit]')
 const plane=(speed,y,water=false)=>check(speed,{position:{x:0,y,z:0}},()=>2,()=>water,()=>8)
 const [ok,stop]=plane(5.5,5.5)
 assert.ok(ok)
 assert.ok(!plane(5.51,5)[0]&&!plane(5,5.51)[0])
 assert.ok(plane(5,11.5,true)[0])
 for(const sign of [-1,1]){assert.ok(stop(sign*1.2));assert.ok(!stop(sign*1.201))}
 assert.match(game,/if\(!canExitPlane\(\)\)/)
 assert.match(game,/drivingPlane\?\(canExitPlane\(\)\?/)
 assert.match(game,/if\(!stoppedForExit\(driving.speed\)\)/)
 assert.match(game,/driving\?\(stoppedForExit\(driving.speed\)\?/)
})
