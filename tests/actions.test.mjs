import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {actions,pose} from '../src/actions.js'
test('procedural actions move joints and preserve finite transforms',()=>{
 for(const name of [...actions,'Jump','Crouch','Enter','Exit']){
  const pair=()=>[new Group(),new Group()]
  const p={visual:new Group(),wrap:new Group(),arms:pair(),elbows:pair(),legs:pair(),knees:pair()}
  pose(p,name,.35)
  const joints=Object.values(p).flat()
  for(const joint of joints){
   joint.updateMatrix()
   assert.ok(joint.matrix.elements.every(Number.isFinite),name)
  }
  assert.ok(joints.some(j=>!j.matrix.equals(new Group().matrix)),name)
  if(name==='Fold mundu')assert.ok(p.wrap.scale.y<1)
 }
})
