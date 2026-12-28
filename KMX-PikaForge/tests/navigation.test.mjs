import test from 'node:test';
import assert from 'node:assert/strict';
import {makeNavigator} from '../src/systems/navigation.js';
import {roadChains,landmarks,PLAYER_SPAWN} from '../src/world-layout.js';
test('road directions follow bends, reroute and support reverse travel',()=>{
 const nav=makeNavigator([{id:0,width:7,pts:[[0,0],[100,0],[100,100]],ys:[0,0,0]}]);
 const goal={x:101,z:70};
 assert.deepEqual(nav({x:10,z:1},goal).points,[[10,0],[100,0],[100,70]]);
 assert.ok(Math.abs(nav({x:100,z:90},goal).distance-20)<1e-6);
 assert.equal(nav({x:100,z:90},{x:50,z:0}).distance,140);
});
test('all landmarks have finite road routes',()=>{
 const nav=makeNavigator(roadChains);
 for(const l of landmarks){
  const r=nav(PLAYER_SPAWN,l);
  assert.ok(Number.isFinite(r.distance));
  assert.ok(Math.hypot(r.points[0][0],r.points[0][1]-650)<10,l.name);
 }
});

