import {buildCity} from '../../src/new-city.js'
import {places} from '../../src/new-plan.js'
// Builds roads + roadside + town exactly as createWorld does (no renderer needed). Used by tests and debugging.
import * as L from '../../src/world-layout.js';
import {Batcher} from '../../src/kit/batcher.js';
import {Kit} from '../../src/kit/kit.js';
import {createBuildings} from '../../src/kit/buildings.js';
import {mulberry32} from '../../src/kit/util.js';
import {CollisionWorld} from '../../src/systems/collision.js';
import {buildRoadGraph} from '../../src/systems/road-graph.js';
import {RoadField} from '../../src/systems/road-field.js';
import {buildRoads} from '../../src/systems/roads-core.js';
import {buildRoadside} from '../../src/systems/roadside.js';
import {buildTown} from '../../src/systems/town.js';
import {stubAssets} from './stub-assets.mjs';
import {LightRegistry} from '../../src/systems/night-lights.js';
import {installBuildingLights} from '../../src/systems/building-lights.js';

export function buildTownHeadless() {
  const assets = stubAssets(), B = new Batcher(320), K = new Kit(B, assets, mulberry32(5150)), bk = createBuildings(K), collision = new CollisionWorld(32);
  const lights = new LightRegistry(); K.lights = lights; const bLights = installBuildingLights({bk, K, B, L: lights, collision});
  const graph = buildRoadGraph(L.roadChains), hub = graph.nodes.find(n => Math.hypot(n.x, n.z) < 2);
  const field = new RoadField(L.roads, {minX: -6150, maxX: 6150, minZ: -4300, maxZ: 4300});
  const roadVis = buildRoads({B, K, graph, hub, field});
  buildCity(K,collision); const roadside = buildRoadside({B, K, graph, roads: roadVis, buildings: bk, collision, M: {}, field, lights});
  const W = {terrainHeight: L.terrainHeight, isWater: L.isWater, waterInfo: L.waterInfo, nearestRoad: L.nearestRoad, PLAYER_SPAWN: L.PLAYER_SPAWN, townKeepClear: L.townKeepClear, forestZone: L.forestZone, lakes: L.lakes, watercourses: L.watercourses};
  const town = buildTown({B, K, bk, graph, roads: roadVis, roadside, collision, field, assets, W, lights}); bLights.afterTown(town); K.lights = null;
  return {B, K, bk, graph, field, roadVis, roadside, town, collision, L, lights};
}

import {createMahadeva} from '../../src/mahadeva.js'
import {Scene} from 'three'
const {collision}=buildTownHeadless()
createMahadeva(new Scene(),collision)
for(const p of places){
 let hits=[]
 for(let j=p.i===8?7:0;j<=43;j++){
  const x=p.x+(p.x<2800?j:-j)
  if(collision.circleHits(x,p.z,.45))hits.push(j)
 }
 if(hits.length||L.terrainHeight(p.x,p.z)!==85)throw Error(p.name+" blocked or uneven "+hits)
}
console.log('checked',places.length)


import {gallery,halls} from '../../src/new-plan.js'
for(const s of halls){
 if(s.i===8){assert.equal(gallery(s.x,s.z+8,85),-Infinity);continue}
 let y=85
 const d=s.x<2800?1:-1
 for(const dir of [1,-1])for(let j=0;j<=160;j++){
  const b=dir===1?-3+j/10:13-j/10,x=s.x+d*b,z=s.z+d*8.24
  const h=gallery(x,z,y)
  if(!Number.isFinite(h)||Math.abs(h-y)>.25||collision.circleHits(x,z,.33,h,h+1.75))throw Error(s.name+' stair '+b+' '+h)
  y=h
 }
 console.log(s.name,'stairs clear')
}
import {towers,towerAt,towerWall,deck} from '../../src/city-towers.js'
import {timetable,scheduled} from '../../src/city-calendar.js'
import assert from 'node:assert/strict'
assert.equal(towers.length,7)
let levels=0
for(const tower of towers){
 const {x,z}=tower
 assert.equal(L.terrainHeight(x,z),85)
 for(const dx of [-2.53,2.53])for(const dz of [-2.53,2.53]){
  assert.ok(collision.circleHits(x+dx,z+dz,.12,86,87),tower.label+' missing column')
 }
 for(const h of tower.floors){
  levels++
  const p={x,z,y:85.09+h}
  assert.equal(towerAt(p),tower)
  assert.equal(deck(p),p.y)
  assert.equal(towerWall(p,x+2.55,z),h>0)
  for(const dx of [-1.8,0,1.8])for(const dz of [-1.8,0,1.8]){
   assert.equal(towerWall(p,x+dx,z+dz),false)
   assert.ok(!collision.circleHits(x+dx,z+dz,.32,p.y,p.y+1.75),tower.label+' occupied deck '+h)
  }
 }
}
for(const [a,b,i,n] of timetable){
 assert.equal(scheduled(a)[3],n)
 assert.equal(scheduled(b-.001)[3],n)
 assert.notEqual(scheduled(b)?.[3],n)
}
console.log('Verified',levels,'tower floors and',timetable.length,'festival windows')
