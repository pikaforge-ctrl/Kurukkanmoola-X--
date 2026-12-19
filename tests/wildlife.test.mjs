import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWildlife} from '../src/systems/wildlife.js';
import {waterInfo,surfaceHeight,roads,terrainHeight} from '../src/world-layout.js';
import {RoadField} from '../src/systems/road-field.js';
import {CollisionWorld} from '../src/systems/collision.js';
const field=new RoadField(roads,{minX:-6150,maxX:6150,minZ:-4300,maxZ:4300});
function make(collision=new CollisionWorld()){
 return createWildlife({scene:new Scene(),field,collision,surfaceHeight});
}
for(const kind of ['deer','goat','boar'])test(kind+' flees and calms down',()=>{
 const w=make(),a=w.herd.find(b=>b.kind===kind);
 const p={x:a.x-3,y:a.y,z:a.z};
 w.update(.05,0,p);assert.equal(a.state,'flee');
 for(let i=1;i<41;i++)w.update(.05,i*.05,p);
 assert.ok(Math.hypot(a.x-p.x,a.z-p.z)>7);
 assert.ok(field.clearance(a.x,a.z)>.8);
 p.x+=80;
 for(let i=0;i<70;i++)w.update(.05,3+i*.05,p);
 assert.notEqual(a.state,'flee');
});
test('deer steers around a trunk',()=>{
 const c=new CollisionWorld(),w=make(c),a=w.herd[0],p={x:a.x-2,y:a.y,z:a.z};
 c.add({x:a.x+2,z:a.z,w:1,d:1,kind:'tree'});
 for(let i=0;i<30;i++){w.update(.05,i*.05,p);assert.ok(!c.circleHits(a.x,a.z,.77))}
 assert.ok(Math.hypot(a.x-p.x,a.z-p.z)>4);
});
test('crocodiles swim around the island and remain in backwaters',()=>{
 const w=make();assert.ok(w.crocs.length>10);
 for(const a of w.crocs){
  for(let i=0;i<120;i++){
   const t=i*Math.PI/60,x=a.cx+10*Math.cos(t),z=a.cz+8*Math.sin(t),b=waterInfo(x,z);
   assert.equal(b.name,'Backwaters');assert.ok(terrainHeight(x,z)<b.level-1);assert.ok(b.distance<-3);assert.ok(field.clearance(x,z)>2);
  }
 }
 const a=w.crocs[0],z=a.z;w.update(.1,1,a);assert.notEqual(a.z,z);assert.ok(w.mesh.count);
 w.update(.1,2,{x:0,y:85,z:0});assert.equal(w.mesh.count,0);
});
for(const kind of ['bear','tiger'])test(kind+' warns, chases, strikes, cools down and disengages',()=>{
 const w=make(),f=w.forest,a=f.predators.find(b=>b.kind===kind);
 let exposed=true,hits=0,warnings=0;
 Object.assign(f.player,{vulnerable:()=>exposed,hit:(k,d)=>{assert.equal(k,kind);assert.ok(d>0);hits++},warn:()=>warnings++});
 const p={x:a.x+4,y:a.y,z:a.z};
 for(let i=0;i<5;i++)w.update(.1,i*.1,p);
 assert.equal(hits,0);assert.equal(warnings,1);
 for(let i=0;i<12;i++)w.update(.1,i*.1,p);
 assert.equal(hits,1);
 exposed=false;
 for(let i=0;i<30;i++)w.update(.1,i*.1,p);
 assert.equal(hits,1);assert.equal(a.state,'patrol');
 exposed=true;p.x=a.x+1;p.z=a.z;w.update(.1,1,p);
 p.x+=35;w.update(.1,2,p);
 assert.equal(a.state,'patrol');assert.equal(hits,1);
});
test('elephants wade in, bathe, return and drink on the next visit',()=>{
 const w=make(),e=w.forest.elephants[0],states=new Set();
 assert.ok(w.forest.elephants.length>=2);
 for(let i=0;i<3000;i++){
  w.update(.1,i*.1,{x:0,y:0,z:0});
  states.add(e.state);
  if(e.state==='bathe')assert.ok(waterInfo(e.x,e.z).level-e.y>=1.1);
  if(e.state==='drink')assert.ok(Math.abs(waterInfo(e.x,e.z).level-e.y)<.55);
 }
 for(const state of ['graze','out','bathe','return','drink'])assert.ok(states.has(state),state);
});
