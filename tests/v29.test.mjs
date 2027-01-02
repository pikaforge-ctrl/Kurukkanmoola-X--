import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildNow,buildInSlices,loadSegments} from '../src/systems/loading.js';
import {AutoQuality,FrameHistory,VehicleProbe} from '../src/systems/performance.js';
import {FixedStepClock} from '../src/systems/fixed-step.js';
import {nearbyLanding} from '../src/systems/recovery.js';
import {PlanarReflection} from '../src/systems/waterfall.js';
import {WaterSystem} from '../src/systems/water.js';
import {Group,MeshBasicMaterial,PerspectiveCamera} from 'three';
import * as W from '../src/world-layout.js';

test('slicing yields after budget, preserves order, return value and exceptions',async()=>{
 let time=0,pauses=[];
 function* tiles(){for(let i=0;i<5;i++){time+=3;yield;}return 42;}
 assert.equal(await buildInSlices(tiles(),{now:()=>time,pause:()=>pauses.push(time)}),42);
 assert.deepEqual(pauses,[9]);assert.equal(buildNow(tiles()),42);
 await assert.rejects(buildInSlices((function*(){yield;throw Error('tile')})()),/tile/);
});
test('segmented downloads bound concurrency, preserve byte order and reject corrupt lengths',async()=>{
 let active=0,peak=0;
 const data=await loadSegments(7,7,async i=>{
   peak=Math.max(peak,++active);await new Promise(r=>setTimeout(r,7-i));active--;
   return Uint8Array.of(i).buffer;
 });
 assert.equal(peak,3);assert.deepEqual([...new Uint8Array(data)],[0,1,2,3,4,5,6]);
 for(const size of [1,3])await assert.rejects(loadSegments(2,size,()=>Uint8Array.of(0).buffer),/geometry/);
});
test('full world water tiles are identical in sliced and synchronous builds',async()=>{
 function setup(){
   return Object.assign(Object.create(WaterSystem.prototype),{W,cascades:[],material:new MeshBasicMaterial(),root:new Group(),tiles:[],stats:{water:0}});
 }
 const sync=setup(),asyncWorld=setup();
 sync.buildBodies();
 let yielded=false;
 setTimeout(()=>yielded=true,0);
 await asyncWorld.buildBodiesAsync();
 assert.ok(yielded&&sync.stats.water>0);
 assert.deepEqual(asyncWorld.stats,sync.stats);
 assert.equal(asyncWorld.tiles.length,sync.tiles.length);
 for(const [i,tile] of sync.tiles.entries()){
   const other=asyncWorld.tiles[i].geometry;
   assert.deepEqual(other.index.array,tile.geometry.index.array);
   for(const [name,a] of Object.entries(tile.geometry.attributes))assert.deepEqual(other.attributes[name].array,a.array);
 }
});
test('low water uses the sky without a second scene render and releases the old target',()=>{
 const mirror=new PlanarReflection();
 mirror.target.setSize(600,300);mirror.uniforms.uReflectOn.value=1;mirror.setQuality('low');
 mirror.render(null,null,new PerspectiveCamera(),[]);
 assert.equal(mirror.uniforms.uReflectOn.value,0);assert.equal(mirror.target.width,4);
});
test('mirror failures restore render target, shadow state and hidden objects',()=>{
 const mirror=new PlanarReflection(),camera=new PerspectiveCamera();
 camera.position.set(1600,1500,2240);camera.updateMatrixWorld();
 const hide=[{visible:true},{visible:false}];
 const renderer={target:'main',shadowMap:{autoUpdate:true},state:{buffers:{depth:{setMask(){}}}},
  getDrawingBufferSize:v=>v.set(100,100),getRenderTarget(){return this.target},setRenderTarget(t){this.target=t},
  clear(){},render(){throw Error('mirror draw')}};
 assert.throws(()=>mirror.render(renderer,{},camera,hide),/mirror draw/);
 assert.equal(renderer.target,'main');assert.ok(renderer.shadowMap.autoUpdate);
 assert.deepEqual(hide,[{visible:true},{visible:false}]);
});
test('auto waits for sustained headroom and backs off after a failed promotion',()=>{
 const a=new AutoQuality(true),mobile=new AutoQuality(false);
 for(let i=0;i<60;i++){
  assert.equal(mobile.sample(60,'low',true),'low');
  assert.equal(a.sample(60,'low',false),'low');
 }
 for(let i=0;i<5;i++)assert.equal(a.sample(50,'low',true),'low');
 assert.equal(a.sample(50,'low',true),'medium');
 for(let i=0;i<2;i++)assert.equal(a.sample(20,'medium',true),'medium');
 assert.equal(a.sample(20,'medium',true),'low');
 for(let i=0;i<45;i++)assert.equal(a.sample(60,'low',true),'low');
});
test('rolling p95 is bounded and lifetime stalls survive wraparound',()=>{
 const f=new FrameHistory();
 for(let i=0;i<12;i++)f.add(.13);
 for(let i=0;i<168;i++)f.add(.016);
 assert.equal(f.report().p95ms,130);
 for(let i=0;i<180;i++)f.add(.02);
 f.add(NaN);f.add(0);
 assert.deepEqual(f.report(),{p95ms:20,stalls:12});assert.equal(f.count,180);
});
test('a one-second stall is limited to six physics and three actor updates',()=>{
 const clock=new FixedStepClock(60,.1),actors=new FixedStepClock(30);let n=0;
 assert.equal(clock.advance(1,dt=>actors.advance(dt,()=>n++)).steps,6);
 assert.equal(n,3);assert.equal(clock.dropped,.9);
 assert.equal(clock.advance(1/60,()=>{}).steps,1);
});
test('vehicle shortlist reuses storage and clears old contacts',()=>{
 const probe=new VehicleProbe(),car=x=>({mesh:{position:{x,z:0}}}),a=car(0),b=car(110);
 const first=probe.collect(0,0,[a],[null,b]).vehicles;
 assert.deepEqual(first,[a]);assert.equal(probe.collect(111,0,null,[a,b]).vehicles,first);
 assert.deepEqual(first,[b]);
});
const origin={x:0,z:0,y:10},ground={height:()=>10,dry:()=>true,blocked:()=>false};
test('nearby recovery rejects flooded, steep, blocked and vertically separated sites',()=>{
 for(const overrides of [{dry:()=>false},{height:()=>20},{height:()=>NaN},{height:x=>10+x*3},{blocked:()=>true}])
  assert.equal(nearbyLanding(origin,{...ground,...overrides}),null);
 assert.deepEqual(origin,{x:0,z:0,y:10});
});
test('recovery checks the full length and orientation of the vehicle',()=>{
 const opts={...ground,blocked:(x,z,r)=>Math.abs(x)<r&&Math.abs(z)<r};
 assert.deepEqual(nearbyLanding(origin,opts),{x:0,z:1.5,y:10});
 for(const yaw of [0,Math.PI/2]){
   const p=nearbyLanding(origin,{...opts,length:9,width:2,yaw});
   assert.ok(p&&Math.hypot(p.x,p.z)<=12.001);
   assert.ok(Math.abs(yaw?p.z:p.x)>1||Math.abs(yaw?p.x:p.z)>4.4);
 }
});
test('startup, rendering and the pause controls are wired to the new paths',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const game=read('src/game.js'),html=read('index.html'),world=read('src/world.js');
 for(const id of ['autoGraphics','unstick','reloadGraphics','graphicsError']){
   assert.ok(game.includes("$('#"+id+"')")&&html.includes('id="'+id+'"'));
 }
 assert.match(world,/await waterSys\.buildBodiesAsync\(\)/);
 assert.match(world,/await buildLandscapeAsync\(scene,colliders\)/);
 assert.match(game,/new FixedStepClock\(60,\.1\)/);
 assert.match(game,/if\(renderStopped\)return/);
 assert.match(game,/autoQuality=false;setQuality\(e.target.value\)/);
 assert.match(read('src/landscape.js'),/setAttribute\('groundWear',new THREE.Float32BufferAttribute\(wear,2\)\)/);
});
test('slow multiplayer polling never overlaps even across a vehicle switch',async()=>{
 const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 const make=Function('syncOnline','document','$',`
   let driving=null,gameReady=true,renderStopped=false;
   ${game.slice(game.indexOf('let pfNetworkBusy=false'),game.indexOf('setInterval(()=>pollPresence(true)'))}
   return {pollPresence,race(){driving={machine:true}}}
 `);
 const document={hidden:false};
 let release,calls=0;
 const context=make(async()=>{calls++;if(calls===1)await new Promise(resolve=>release=resolve)},document,()=>({open:false}));
 const first=context.pollPresence(false);
 await context.pollPresence(false);
 context.race();await context.pollPresence(true);
 assert.equal(calls,1);release();await first;
 await context.pollPresence(true);assert.equal(calls,2);
 document.hidden=true;await context.pollPresence(true);assert.equal(calls,2);
});
test('east scenery keeps one shared module for floor probes and vegetation',()=>{
 const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 assert.match(game,/import \{eastRoad,eastTick,eastFloor\} from '\.\/east\.js'/);
});
