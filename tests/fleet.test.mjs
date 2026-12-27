import assert from 'node:assert/strict';
import * as T from 'three';
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const {vehicleTypes,createVehicle}=await import('../src/entities.js');
for(const {id} of [...vehicleTypes,{id:'highrange'}]){
 const v=createVehicle(id),w=createVehicle(id);
 const bounds=new T.Box3().setFromObject(v.mesh);
 assert(Math.abs(bounds.min.y)<.001);
 assert(Number.isFinite(bounds.max.y)&&v.wheels.length>=2);
 if(v.roll){v.roll(1,.2);assert(v.wheels.at(-1).rotation.y===0);v.roll(-1,0);assert(v.wheels.every(t=>t.rotation.x===0));v.roll(1,.2);assert(w.wheels[0].rotation.x===0);assert.equal(v.wheels[0].rotation.y,.2)}
}


const {cabins}=await import('../src/cabins.js');
for(const kind of ['private','swift','bus']){
 const v=createVehicle(kind),camera=new T.PerspectiveCamera();
 const control=cabins({scene:new T.Scene(),player:new T.Group(),camera,keys:new Set(),
  toast:()=>{},blocked:()=>false,ground:()=>0});
 v.visual.updateMatrixWorld(true);
 const panes=v.visual.children.filter(o=>o.material?.transparent&&o.material.opacity<.4);
 const ray=new T.Raycaster(new T.Vector3(0,2.3,0),new T.Vector3(1,0,0));
 assert(!ray.intersectObjects(panes).length);
 ray.ray.direction.set(0,0,-1);assert(ray.intersectObjects(panes).length);
 control.start(v);assert(control.active);control.key('KeyF');assert(v.playerSeat);
 const first=v.playerSeat;control.key('ArrowRight');assert.notEqual(v.playerSeat,first);
 control.sync(0);control.view();const pt=camera.position.clone();
 v.mesh.position.x+=23;control.sync(0);control.view();
 assert(Math.abs(camera.position.x-pt.x-23)<1e-5);
 control.key('KeyF');assert(!v.playerSeat);
 control.key('KeyZ');assert(!control.active);
}
