import test from 'node:test'
import assert from 'node:assert/strict'
import {alpine} from '../src/relief.js'
import {estateRoad,roadChains,nearestRoad,terrainHeight,surfaceHeight,harvest} from '../src/world-layout.js'
test('Perlin relief is deterministic and smooth across grid lines',()=>{
 const values=[]
 for(let i=-8;i<8;i++){
 const x=i/.0016
 const a=alpine(x,2831)
 assert.equal(a,alpine(x,2831))
 assert.ok(Math.abs(a-alpine(x+.0001,2831))<.001)
 values.push(a)
 }
 assert.ok(Math.max(...values)-Math.min(...values)>20)
})
test('Elamala joins the pass at both ends and has continuous ground at the shed',()=>{
 const pass=roadChains.find(c=>c.name==='High Range Pass')
 for(const [x,z] of [estateRoad.pts[0],estateRoad.pts.at(-1)]){
 assert.ok(pass.pts.some(([a,b])=>Math.hypot(a-x,b-z)<.001))
 }
 assert.ok(nearestRoad(...harvest,true).distance<.01)
 for(const c of [pass,estateRoad])for(const [x,z] of c.pts){
 assert.ok(Number.isFinite(surfaceHeight(x,z)))
 assert.ok(surfaceHeight(x,z)>=terrainHeight(x,z)-.01)
 }
})
test('F8 camera controls move, stay within streaming range and return input to walking',async()=>{
 const {cinema}=await import('../src/cinema.js')
 const T=await import('three')
 const camera=new T.PerspectiveCamera(),scene=new T.Scene(),origin=new T.Vector3(harvest[0],terrainHeight(...harvest)+12,harvest[1])
 camera.position.copy(origin)
 const events=new EventTarget(),keys=new Set(['KeyW'])
 const previous=globalThis.window
 try{
 globalThis.window=events
 const lens=cinema(scene,camera,{},{},{uniforms:{},render(){}})
 const key=code=>lens.control({code,preventDefault(){}},keys)
 assert.ok(key('F8'));assert.equal(keys.size,0)
 assert.ok(key('KeyW'));assert.ok(key('ShiftLeft'))
 for(let n=0;n<600;n++)lens.fly(1/60,origin)
 assert.ok(camera.position.distanceTo(origin)>100)
 assert.ok(camera.position.distanceTo(origin)<126)
 assert.ok(key('F8'));assert.equal(lens.free,false);assert.equal(key('KeyW'),false)
 }finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous}
})
test('Ultra near shadow map follows the camera and can be switched off',async()=>{
 const T=await import('three')
 const {shadowCascade}=await import('../src/cinema.js')
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),sun=new T.DirectionalLight()
 sun.position.set(32,80,41);cam.position.set(88,260,3300);scene.add(sun)
 const update=shadowCascade(scene,sun),near=scene.children.find(o=>o.isDirectionalLight&&o!==sun)
 update(cam,true)
 assert.ok(near.visible&&near.castShadow)
 assert.ok(near.target.position.equals(cam.position))
 assert.ok(near.position.clone().sub(cam.position).equals(sun.position))
 assert.ok(T.ShaderChunk.lights_fragment_begin.includes('ridgeSplit'))
 update(cam,false);assert.equal(near.visible,false)
})
