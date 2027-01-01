import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTownHeadless} from './support/build-town.mjs';
import {groundClearance, populateVegetation, vegetationRadius} from '../src/systems/veg-place.js';
import {GroundSurfaceIndex, fitGroundTriangle} from '../src/systems/ground-surface.js';
const w=buildTownHeadless(),{town,roadVis,field,collision,L,roadside}=w;
const context={town,roads:roadVis,field,collision,W:L};
test('radius-aware ground index includes road edges and leaves an unpaved gap usable',()=>{
 const s=new GroundSurfaceIndex();
 const a=[0,3,0],b=[10,3,0],c=[10,3,4],d=[0,3,4];s.add(a,b,c);s.add(a,c,d);
 assert.ok(s.overlaps(5,4.5,.6));assert.ok(!s.overlaps(5,5,.6));assert.equal(s.height(5,2),3);
});
test('rendered paved triangles cover terrain crests, including junctions and roundabout',()=>{
 const seen=new Set();let count=0;
 for(const cell of roadVis.pavedSurfaces.cells.values())for(const tri of cell){
  if(seen.has(tri))continue;seen.add(tri);
  const [a,b,c]=tri;
  for(const [u,v] of [[.33,.33],[.1,.7],[.7,.1],[.15,.15]]){
   const x=a[0]+u*(b[0]-a[0])+v*(c[0]-a[0]),z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
   assert.ok(y>=L.terrainHeight(x,z)-1e-5,'buried road at '+x+','+z);count++;
  }
 }
 assert.ok(count>10000);
 for(let i=0;i<96;i++)assert.ok(roadVis.paved(39*Math.cos(i*Math.PI/48),39*Math.sin(i*Math.PI/48)));
});
test('shop floors clear terrain and footprints remain reserved after shop colliders are removed',()=>{
 const shops=town.placed.filter(p=>p.type==='shopHouse');
 assert.ok(shops.length>100);
 for(const p of shops){
  const c=Math.cos(p.rot),s=Math.sin(p.rot);
  assert.ok(town.plantingBlocked(p.x,p.z,.01));
  for(let a=-1;a<=1;a+=.2)for(let b=-1;b<=1;b+=.2){
   const x=p.x+p.hw*a*c+p.hd*b*s,z=p.z-p.hw*a*s+p.hd*b*c;
   assert.ok(p.y+.101>=L.terrainHeight(x,z)-1e-5,'buried shop floor');
  }
 }
 const shop=shops[0],hit=collision.pointInside(shop.x,shop.z,null,['building']);if(hit)collision.remove(hit);
 assert.ok(!groundClearance(context)(shop.x,shop.z,.5));
 if(hit)collision.add({x:hit.cx,z:hit.cz,w:hit.hw*2,d:hit.hd*2,rot:shop.rot,baseY:hit.baseY,height:hit.height,kind:'building',ref:hit.ref});
});
test('every final static vegetation placement has full ground clearance',async()=>{
 let count=0;
 const clear=groundClearance(context);
 const veg={add(name,x,y,z,opts){const r=vegetationRadius(name,opts.scale);assert.ok(clear(x,z,r),name+' at '+x+','+z);count++;}};
 await populateVegetation({...context,veg,roadside,progress:async()=>{}});
 assert.ok(count>5000,'plant count '+count);
});
