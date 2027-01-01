import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {eastFloor} from '../src/east.js';
import {terrainHeight,isWater} from '../src/world-layout.js';
import {moveWithCollision,vehicleCircleHits} from '../src/physics.js';
import {createAquatics} from '../src/systems/aquatics.js';
import {stepSwim,newSwimState} from '../src/systems/swim.js';
import {shopAt,findShopEntry,shopWorld} from '../src/systems/shop-access.js';

test('unrelated scenery cannot raise the underwater bed to zero',()=>{
 const x=300,z=-3850,bed=terrainHeight(x,z);
 assert.ok(isWater(x,z)&&bed<0);
 assert.equal(Math.max(eastFloor(x,z),bed),bed);
});
test('stationary movement cannot report a phantom collision or poison position',()=>{
 const p={x:3,z:4};
 assert.equal(moveWithCollision(p,0,0,()=>true),false);
 assert.equal(moveWithCollision(p,NaN,2,()=>false),true);
 assert.deepEqual(p,{x:3,z:4});
});
test('vehicle collision respects elevation and rotated vehicle footprints',()=>{
 const mesh=new Group();mesh.position.set(0,2,0);mesh.rotation.y=Math.PI/2;
 const vehicle={mesh,length:6,spec:{width:2,height:2}};
 assert.ok(vehicleCircleHits(vehicle,2.8,0,.3,2));
 assert.ok(!vehicleCircleHits(vehicle,2.8,0,.3,8));
 assert.ok(!vehicleCircleHits(vehicle,0,0,.3,-4));
 assert.ok(!vehicleCircleHits(vehicle,0,2.8,.3,2));
 mesh.visible=false;assert.ok(!vehicleCircleHits(vehicle,0,0,.3,2));
});
const boat=(x,z)=>({x,z,mesh:new Group()});
function aquatic(opts={}){
 const boats=[boat(0,0),boat(6,0)],water={time:0,storm:1,sample(x,z){return x<14?{surface:5,level:5,depth:5,flow:[0,0]}:null;}};
 return createAquatics({boats,water,watercourses:[],ground:(x)=>x>=14?5:0,deck:(x)=>x>=14?5:0,...opts});
}
test('boat boarding chooses nearest reachable boat and refuses boarding from above it',()=>{
 const a=aquatic(),p={x:5,y:5,z:0};
 assert.equal(a.boardable(p),a.fleet[1]);
 assert.equal(a.boardable({...p,y:10}),null);
 a.fleet[1].remote={until:10};assert.equal(a.boardable(p),a.fleet[0]);
 const b=aquatic({boardClear:()=>false});assert.equal(b.boardable(p),null);
});
test('disembarking checks both sides and stays aboard when no landing is clear',()=>{
 let a=aquatic({exitClear:()=>false});
 a.board(a.fleet[0]);assert.equal(a.disembark(),null);assert.equal(a.boat,a.fleet[0]);
 a=aquatic({exitClear:(x,z,y,land)=>!land&&x>0});
 a.board(a.fleet[0]);const spot=a.disembark();assert.ok(spot.x>0&&!spot.land);assert.equal(a.boat,null);
});
test('shore exit prefers collision-free land rather than blocked first landing',()=>{
 const a=aquatic({exitClear:(x,z,y,land)=>land&&z>1});
 a.board(a.fleet[1]);const spot=a.disembark();assert.ok(spot?.land&&spot.z>1&&spot.x>=14);assert.equal(a.boat,null);
});
test('swim vertical momentum resets when leaving deep water',()=>{
 const s=newSwimState();s.mode='diving';s.vy=-8;
 stepSwim(s,{y:0,water:{surface:.6,floor:0}},.016);
 assert.equal(s.mode,'wading');assert.equal(s.vy,0);
});
test('shops ignore rooftop and basement positions; entry searches free spots at floor height',()=>{
 const r={x:40,z:50,y:10,rot:.8,info:{hw:4,hd:4}},u={x0:-2,x1:2};
 assert.equal(shopAt([r],40,50,11),r);
 assert.equal(shopAt([r],40,50,15),undefined);
 assert.equal(shopAt([r],40,50,7),undefined);
 const [cx,cz]=shopWorld(r,0,3.3);
 const entry=findShopEntry(r,u,(x,z,y)=>Math.hypot(x-cx,z-cz)>.2&&y===10.101);
 assert.ok(entry&&Math.hypot(entry.x-cx,entry.z-cz)>.2);
 assert.equal(findShopEntry(r,u,()=>false),null);
});
