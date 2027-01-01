import test from 'node:test';
import assert from 'node:assert/strict';
import {roadChains,surfaceHeight,terrainHeight} from '../src/world-layout.js';
import {Batcher} from '../src/kit/batcher.js';
import {buildRoadGraph,edgePoint} from '../src/systems/road-graph.js';
import {buildRoads} from '../src/systems/roads-core.js';
import {RoadField} from '../src/systems/road-field.js';
import {createRider,TWO_WHEELERS} from '../src/systems/riders.js';
test('dam crest clears the concrete across both lanes',()=>{
 for(let x=1330;x<=1870;x++)for(let z=2235;z<=2245;z++)assert.ok(surfaceHeight(x,z)>124.7);
});
test('roundabout is reserved between spokes',()=>{
 const field=new RoadField([],{minX:-100,maxX:100,minZ:-100,maxZ:100});
 field.hub={x:0,z:0};
 for(let i=0;i<96;i++)assert.equal(field.clearance(39*Math.cos(i),39*Math.sin(i)),0);
});
test('district bridge geometry builds with the production batcher',()=>{
 const graph=buildRoadGraph(roadChains),hub=graph.nodes.find(n=>Math.hypot(n.x,n.z)<2);
 const result=buildRoads({B:new Batcher(),K:{r:()=>[0,0,1,1]},graph,hub});
 assert.ok(result.bridgeDecks.length>0);
});
test('road crossings have continuous centre and lane heights',()=>{
 const graph=buildRoadGraph(roadChains),hub=graph.nodes.find(n=>Math.hypot(n.x,n.z)<2);
 const {pavementHeight}=buildRoads({B:new Batcher(),K:{r:()=>[0,0,1,1]},graph,hub});
 const routes=new Set(['Kannadikal Switchback','Tea Plantation Road','Village Lane','West River Road','Mountain Road']);
 for(const edge of graph.edges){
  if(!routes.has(edge.name))continue;
  for(const lateral of [-.23,0,.23]){
   let last;
   for(let s=0;s<=edge.len;s+=.5){
    const p=edgePoint(edge,s),x=p.x-lateral*edge.width*p.tz,z=p.z+lateral*edge.width*p.tx;
    const y=pavementHeight(x,z,terrainHeight(x,z));
    assert.ok(last===undefined||Math.abs(y-last)<1,edge.name+' at '+x+', '+z);
    last=y;
   }
  }
 }
});
test('all two-wheelers have finite rider geometry and a solo player',()=>{
 for(const kind of TWO_WHEELERS){
 const rider=(p,r)=>createRider(kind,{length:1.9},()=>r,p).geometry.attributes.position;
 assert.equal(rider(true,0).count,rider(true,.8).count);
 assert.ok(rider(false,0).array.every(Number.isFinite));
 }
});
import {reachable} from '../src/systems/road-graph.js';
import {nearestRoad} from '../src/world-layout.js';
test('district roads form one connected network',()=>{
 const g=buildRoadGraph(roadChains);
 assert.equal(reachable(g,0).size,g.nodes.length);
});
test('college field clears the highway',()=>{
 for(let x=997;x<=1063;x++)for(let z=62;z<=168;z++){
  const r=nearestRoad(x,z);
  assert.ok(r.distance>r.road.width/2+3);
 }
});

import {Group} from 'three';
import {lodVehicle} from '../src/systems/vehicle-lod.js';
test('distant motorcycles retain the rider silhouette only when occupied',()=>{
 const height=driver=>{
  const v={mesh:new Group(),visual:new Group(),kind:'bike',driver,spec:{length:2,width:.7,color:'#345678'}};
  lodVehicle(v,110);
  assert.ok(v.proxy.visible&&!v.visual.visible);
  v.proxy.geometry.computeBoundingBox();
  lodVehicle(v,10);
  assert.ok(!v.proxy.visible&&v.visual.visible);
  return v.proxy.geometry.boundingBox.max.y;
 };
 assert.ok(height(null)<1.2);
 assert.ok(height({})>1.65);
});
