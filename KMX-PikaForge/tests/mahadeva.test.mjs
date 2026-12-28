import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {CollisionWorld} from '../src/systems/collision.js'
import {createMahadeva} from '../src/mahadeva.js'
import {atSite,gallery} from '../src/new-plan.js'
test('Mahadeva entrance, shrine circuit, lamps, rain and LOD',()=>{
 const scene=new Scene(),collision=new CollisionWorld(),update=createMahadeva(scene,collision)
 const p={x:2764,z:1340,y:85}
 assert.equal(atSite(p).i,8)
 assert.equal(gallery(2750,1348,85),-Infinity)
 const hit=(x,z)=>collision.circleHits(2750+z,1340-x,.32,85,86.75)
 for(let z=37;z>7;z-=.1)assert.ok(!hit(0,z))
 for(let x=0;x<4;x+=.1)assert.ok(!hit(x,7.8))
 for(let z=7.8;z>-.5;z-=.1)assert.ok(!hit(4,z))
 for(let a=0;a<6.29;a+=.01)assert.ok(!hit(6.8*Math.sin(a),-6+6.8*Math.cos(a)))
 for(const [x,z] of [[0,-6],[0,5],[10,19],[16,5],[12,25]])assert.ok(hit(x,z))
 const detail=scene.children[0].children[0],light=detail.children.find(o=>o.isPointLight),drops=detail.children.find(o=>o.isInstancedMesh&&o.material.opacity===.48)
 for(const [t,hour,wet,lit] of [[1,12,false,false],[2,19,false,true],[3,23,true,true],[4,10,true,false]]){
  update(p,t,'low',hour,wet)
  assert.equal(light.parent.children.some(o=>o.isPointLight&&o.visible),lit)
  assert.equal(drops.visible,wet)
 }
 update({x:2830,z:1340},5,'low',12,false)
 assert.equal(detail.visible,false)
})
