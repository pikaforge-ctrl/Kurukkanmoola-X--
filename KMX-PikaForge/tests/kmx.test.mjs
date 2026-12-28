import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {events,advance,pose,main,gate} from '../src/kmx-layout.js'
import {CollisionWorld} from '../src/systems/collision.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:30}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
test('KMX park geometry, gate safety, drivable routes and ordered finishes',async()=>{
 await (await import('../src/people-detail.js')).initializePeople(); const {buildPark}=await import('../src/kmx-park.js')
 let scene=new T.Scene(),collision=new CollisionWorld(),world={collision,parked:[]},park=buildPark(scene,world)
 verifySurfaces(park,collision)
 assert.equal(main.getLength().toFixed(1),'4500.0')
 assert.equal(events[1][1].getLength().toFixed(1),'402.0')
 const hit=(x,z)=>!!collision.circleHits(x,z,.85)
 assert.ok(hit(4100,1500))
 park.update(gate,1,false,false,'low')
 assert.ok(!hit(4100,1500))
 for(let i=0;i<=1400;i++){assert.ok(hit(4100+i,1350)&&hit(4100+i,2750)&&hit(5500,1350+i));if(Math.abs(i-150)>=10)assert.ok(hit(4100,1350+i))}
 let remote=new Map([[1,{position:gate}]])
 park.update({x:0,z:0},2,true,true,'medium',remote);assert.ok(!hit(4100,1500))
 park.update({x:0,z:0},2,false,false,'high');assert.ok(hit(4100,1500))
 for(let [name,c] of events){
 let n=0,len=c.getLength()
 for(let i=0;i<=Math.ceil(len);i++){let p=pose(c,Math.min(1,i/len));assert.ok(!hit(p.x,p.z),name+JSON.stringify(p));if(n<Math.ceil(len/25))n=advance(c,n,p)}
 assert.equal(n,Math.ceil(len/25),name)
 }
 console.log('park scene groups',park.root.children.length,'solids',collision.all.length)
})
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
GLTFLoader.prototype.loadAsync=async function(url){return this.parseAsync(Uint8Array.from(readFileSync(url)).buffer,'')}

test('race office starts a paid run, records the time and settles the reward',async()=>{
 const panels=[],ledger=[],messages=[]
 globalThis.window={}
 globalThis.localStorage={}
 globalThis.Option=class {}
 document.body={append:m=>panels.push(m)}
 document.createElement=()=>({children:[],style:{display:"none"},getContext:()=>ctx,append(b){this.children.push(b)},add(){}})
 const {motorsport}=await import('../src/kmx.js')
 const {createVehicle}=await import('../src/entities.js')
 let v=createVehicle('kart'),p=v.mesh.position;p.set(4215,85,1500)
 let game=motorsport({scene:new T.Scene(),world:{collision:new CollisionWorld(),parked:[]},car:()=>v,peers:new Map(),ready:()=>true,toast:s=>messages.push(s),pay:async n=>{ledger.push(n);return true},place:q=>p.set(q.x,85,q.z)})
 const step=dt=>game.update(p,dt,false,false,'low')
 step(.01);game.toggle()
 let buttons=panels[1].children;buttons[0].selectedIndex=1
 await buttons[2].onclick()
 step(1);assert.equal(p.x,4350);step(2.1)
 v.speed=23
 for(let i=1;i<=402;i++){p.x=4350+i;step(1/23)}
 assert.deepEqual(ledger,[-25,180])
 assert.ok(Number(localStorage.kmxBest1)>17)
 assert.ok(messages[0].includes('Quarter mile'))
})

import {terrainHeight} from '../src/world-layout.js'
function verifySurfaces(park,collision){
 let faces=0,maxError=0
 for(const m of park.root.children){
  let geo=m.geometry,lift=geo?.userData.kmxLift
  if(!lift)continue
  let pos=geo.attributes.position.array,idx=geo.index.array
  for(let i=0;i<idx.length;i+=3){
   let a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
   let x=(pos[a]+pos[b]+pos[c])/3,z=(pos[a+2]+pos[b+2]+pos[c+2])/3,y=(pos[a+1]+pos[b+1]+pos[c+1])/3
   maxError=Math.max(maxError,Math.abs(y-terrainHeight(x,z)-lift));faces++
  }
 }
 console.log({faces,maxError,trees:park.root.userData.kmxTrees.length})
 assert.ok(faces>10000&&maxError<.001)
 for(let [x,z] of park.root.userData.kmxTrees)assert.equal(park.roadAt(x,z,9),-1)
 for(let [name,c,w] of events){
  let failures=[]
  let n=Math.ceil(c.getLength())
  for(let i=0;i<=n;i++){
   let q=c.getPointAt(i/n),t=c.getTangentAt(i/n)
   for(let d=-w/2+.6;d<w/2;d+=.9){
    let x=q.x-t.z*d,z=q.z+t.x*d
    if(collision.circleHits(x,z,.5))failures.push([x,z])
   }
  }
  if(failures.length)console.log(name,failures.length,failures.slice(0,3))
  assert.equal(failures.length,0,name)
 }
}
test('KMX surface layers, flow animation and low preset',async()=>{
 const {parkMaterials,pavingMaps}=await import('../src/kmx-render.js')
 const maps=pavingMaps(false,64)
 for(let tex of Object.values(maps)){
  assert.equal(tex.wrapS,T.RepeatWrapping)
  assert.equal(tex.wrapT,T.RepeatWrapping)
  assert.ok(new Set(tex.image.data).size>20)
 }
 const kit=parkMaterials(),m=new T.MeshStandardMaterial(),d=new T.MeshStandardMaterial()
 kit.coat(m,false);kit.coat(d,true)
 for(let mat of [m,d]){
  assert.ok(mat.normalMap&&mat.roughnessMap&&mat.aoMap&&mat.displacementMap)
  assert.ok(mat.displacementScale*.5<.04)
 }
 let shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader}
 m.onBeforeCompile(shader)
 assert.match(shader.fragmentShader,/texture2D\(kmxFlow/)
 kit.update(.5,false,'high');let dry=m.roughness
 kit.update(.5,true,'medium')
 assert.equal(shader.uniforms.kmxTime.value,1)
 assert.equal(shader.uniforms.kmxRain.value,1)
 assert.ok(m.roughness<dry)
 kit.update(.5,true,'low')
 assert.equal(shader.uniforms.kmxRain.value,0)
 assert.equal(d.displacementScale,0)
})
test('KMX tyre particles stay bounded and expire',async()=>{
 const {tyreMist}=await import('../src/kmx-render.js')
 let group=new T.Group(),mist=tyreMist(group)
 for(let i=0;i<200;i++)mist.emit(1,2,3,false,true)
 assert.equal(group.children.length,32)
 mist.step(1.1);assert.ok(group.children.every(m=>!m.visible))
})
