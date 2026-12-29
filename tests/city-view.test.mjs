import test from 'node:test'
import assert from 'node:assert/strict'
import {cityFar,cityView} from '../src/city-view.js'
test('New City street limits preserve high quality, aerial views and the rest of the map',()=>{
 for(const z of [1340,1480,1620]){
  const p={x:2800,y:85,z}
  assert.equal(cityFar(p,'medium'),720)
  assert.equal(cityFar(p,'low'),520)
  assert.equal(cityFar(p,'high'),16000)
  assert.equal(cityFar(p,'low',true),16000)
  assert.equal(cityFar({...p,y:110},'medium'),16000)
  assert.equal(cityFar({...p,x:0},'low'),16000)
  assert.equal(cityFar({...p,z:-1750},'medium'),16000)
 }
})
test('Street transition is monotone and projection updates only on change',()=>{
 let last=720,updates=0
 const camera={far:16000,updateProjectionMatrix(){updates++}},fog={density:.00006}
 for(let x=2800;x<3400;x++){
  const f=cityFar({x,y:85,z:1340},'medium')
  assert.ok(f>=last&&f<=16000);last=f
 }
 for(let i=0;i<3;i++)cityView(camera,fog,{x:2800,y:85,z:1340},'medium',false)
 assert.equal(updates,1);assert.ok(fog.density>.001)
 cityView(camera,fog,{x:0,y:85,z:0},'medium',false)
 assert.equal(camera.far,16000);assert.equal(updates,2)
})
test('Night monsoon limits distant geometry while driving and restores normal range',()=>{
 const camera={far:16000,updateProjectionMatrix(){}},fog={density:0}
 const p={x:-2400,y:380,z:2810}
 cityView(camera,fog,p,'low',false,true)
 assert.equal(camera.far,365)
 assert.ok(fog.density>.004)
 cityView(camera,fog,p,'low',false,false)
 assert.equal(camera.far,16000)
 cityView(camera,fog,p,'low',true,true)
 assert.equal(camera.far,16000)
})
