import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeRailRoute,stationNames,metroService,METRO_FARE,DWELL_SECONDS} from '../src/systems/railway.js';
import {createMetroInterior} from '../src/systems/metro-interior.js';

test('KMMR loop has 18 stations spaced 1 km by track distance and a limited grade',()=>{
 const r=makeRailRoute((x,z)=>90+45*Math.sin(x/400),()=>0,()=>false);
 assert.equal(r.length,21600);assert.equal(r.stops.length,18);
 assert.equal(new Set(stationNames).size,18);
 for(let i=0;i<18;i++){const gap=(i===17?r.length:r.stops[i+1].distance)-r.stops[i].distance;assert.ok(gap>=1000&&gap<=2000);}
 assert.ok(r.at(0).distanceTo(r.at(r.length))<.001);
 for(let d=0;d<r.length;d+=8){
  const a=r.at(d),b=r.at(d+8);
  assert.ok(Math.abs(a.y-b.y)<=8*.045+.01);
  const f=r.frame(d);assert.ok(Math.abs(f.forward.dot(f.right))<1e-6);
 }
});
test('opposing services dwell and obey speed limits',()=>{
 assert.equal(DWELL_SECONDS,30);assert.equal(METRO_FARE,5);
 assert.equal(metroService(0,0).direction,1);
 assert.equal(metroService(0,1).direction,-1);
 assert.equal(metroService(29.9,0).stopped,true);
 assert.equal(metroService(30,0).stopped,false);
 for(let t=0;t<3000;t+=2)for(const train of [0,1]){
  const s=metroService(t,train);assert.ok(s.speed>=0&&s.speed<=70/3.6+.001);
 }
});

