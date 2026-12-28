import {fleet,newState,impact,simulate,tune} from '../src/pf-fleet.js'
import {buildRacer} from '../src/pf-model.js'
import {CollisionWorld} from '../src/systems/collision.js'
import {moveWithCollision} from '../src/physics.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
test('35 distinct sizes and registrations',()=>{
 assert.equal(fleet.length,35);assert.equal(new Set(fleet.map(s=>s.id)).size,35)
 assert.equal(new Set(fleet.map(s=>[s.width,s.height,s.wheelbase].join())).size,35)
})
for(let s of fleet)test(s.name,()=>{
 const v=buildRacer(s.id,{},'high')
 let tris=0,draw=0
 v.mesh.traverse(o=>{if(o.isMesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;draw++;o.geometry.computeBoundingSphere();assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))}})
 assert.equal(v.wheels.length,s.bike?2:4)
 assert.ok(tris>2000)
 let st={speed:0,steer:0,yaw:0}
 const step=(args,n)=>{for(let i=0;i<n;i++){
 let d=simulate(v,st,{forward:false,backward:false,left:false,right:false,...args},1/60)
 assert.ok(Number.isFinite(d.dx+d.dz+st.speed+st.yaw))
 v.speed=st.speed;v.steer=st.steer;v.animate(1/60,{rain:true,night:true},()=>0)
 }}
 step({forward:true},360);let max=st.speed;assert.ok(max>10)
 step({forward:true,left:true,wet:true,surfaceGrip:.64},60)
 assert.ok(st.yaw>0&&v.machine.mud>0)
 step({brake:true},900);assert.ok(Math.abs(st.speed)<.2)
 step({backward:true},60);assert.ok(st.speed<0)
 v.mesh.updateMatrixWorld(true);for(let p of v.pods)assert.ok(Math.abs(p.getWorldPosition(new T.Vector3()).y-p.userData.r*p.scale.y)<.01)
 impact(v,40);assert.ok(v.machine.damage>0&&v.machine.puncture)
 let col=new CollisionWorld();col.add({x:0,z:0,w:40,d:.4,baseY:0,height:5})
 let pos={x:0,z:8}
 assert.ok(moveWithCollision(pos,0,-13,(x,z)=>col.circleHits(x,z-s.wheelbase*.5,s.width*.45)));assert.ok(pos.z>0)
 console.log(s.id,s.name,Math.round(tris),draw,Math.round(max*3.6))
 v.dispose()
})
