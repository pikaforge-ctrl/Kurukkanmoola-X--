import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {itinerary} from '../src/lines.js'
import * as seats from '../src/seats.js'
const T=await import(process.argv[2]||'../vendor/build/three.core.js')
const source=readFileSync(new URL('../src/cabins.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export function','function')
const {bus,supported,layout,clearExit,speed,boardNPC}=seats
const make=Function('itinerary','T','bus','supported','layout','clearExit','speed','boardNPC','poseRider',source+';return cabins')(itinerary,T,bus,supported,layout,clearExit,speed,boardNPC,m=>m.userData.seated=true)
const player=new T.Group(),scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.15,16000),keys=new Set()
const npc={mesh:new T.Group(),active:true}
let block=false,charges=0
const cab=make({pay:async()=>{charges++;return true},scene,player,camera,keys,person:()=>({mesh:new T.Group()}),toast(){},world:{npcLife:{walkers:[npc]}},blocked:()=>block,ground:()=>0})
for(const kind of ['bus','swift','ksrtc','private','hatch','suv','jeep','taxi']){
 const large=bus({kind}),v={kind,mesh:new T.Group(),visual:new T.Group(),length:large?10:4,spec:{width:large?2.5:1.8},ai:{active:true,speed:3}}
 cab.start(v);assert(!cab.active)
 v.ai.speed=0;cab.start(v);assert(cab.riding);assert(!player.visible)
 if(large){
  const before=charges
  cab.key('KeyT');cab.key('KeyT');await Promise.resolve();cab.key('KeyT')
  assert.equal(charges,before+1)
 }
 const layout=seats.layout(v)
 cab.key('KeyR',30);assert.equal(v.ai.stopUntil,41)
 assert.equal(layout.seats.length,large?28:4)
 if(large){
  cab.key('KeyS');cab.sync(.9);keys.clear();cab.key('KeyQ')
  assert(v.playerSeat.startsWith('2'))
  cab.key('KeyQ');assert(!v.playerSeat)
 }
 cab.key('Digit1');const reserved=v.playerSeat;assert(reserved)
 npc.mesh.position.copy(v.mesh.position);npc.aboard=0;cab.key('KeyJ',5);assert(npc.aboard)
 assert(!v.riders.has(reserved))
 const occupied=[...v.riders.keys()][0]
 if(!large){cab.key('Digit2');assert.equal(v.playerSeat,reserved)}
 assert(occupied);cab.key('KeyC');cab.sync(.1);cab.view()
 assert(scene.children[0].children.filter(m=>m.userData.seated).length>=3)
 assert(camera.position.toArray().every(Number.isFinite))
 v.ai.speed=5;v.mesh.position.set(4,0,7);v.mesh.rotation.y=1;cab.sync(.1);cab.view()
 assert(player.position.equals(v.mesh.position));cab.key('KeyE');assert(cab.active)
 v.ai.speed=0;block=true;cab.key('KeyE');assert(cab.active)
 block=false;cab.key('KeyE');assert(!cab.active);assert(player.visible);assert(!v.playerSeat);assert.equal(camera.near,.15)
 assert.equal(scene.children.length,0)
 v.ai.active=false;cab.start(v,true);assert.equal(v.playerSeat,'Driver')
 assert.equal(cab.key('KeyW'),false);cab.key('KeyZ');assert(!cab.active)
 npc.mesh.visible=true;npc.mesh.position.copy(v.mesh.position)
}
console.log('Passed eight cabin types, seating, occupied seats, aisle, camera, moving/blocked exits and driver mode')
const shared={kind:'taxi',remoteId:'host',speed:0,length:4.6,spec:{width:1.9},mesh:new T.Group(),visual:new T.Group(),guests:new Map([['1A',{gender:'female'}]])}
cab.start(shared)
assert.deepEqual(cab.request(),{driver:'host',seat:'2A'})
cab.confirm({driver:'host',seat:'2B'},cab.request())
assert.equal(cab.request().seat,'2B')
cab.sync(.1);cab.view();cab.confirm(null,cab.request());assert(!cab.active)
console.log('Passed shared ride reassignment and disconnect tests')
