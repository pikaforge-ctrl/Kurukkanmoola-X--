import test from 'node:test';
import assert from 'node:assert/strict';
import {FixedStepClock} from '../src/systems/fixed-step.js';
import {wheelContacts,stepChassis,roadGrip,contactSpeed} from '../src/systems/road-dynamics.js';
import {driveStep} from '../src/physics.js';
import {CollisionWorld} from '../src/systems/collision.js';
import {stepBoat,hullOverlap,canFloat} from '../src/systems/boat-physics.js';
import {createAquatics} from '../src/systems/aquatics.js';
import {RenderBudget,StaticCullTracker} from '../src/systems/render-budget.js';
import {installRoadWetness} from '../src/systems/road-wetness.js';
import {readFileSync} from 'node:fs';

test('60 Hz physics travels identically at 15, 30, 60 and 144 Hz presentation',()=>{
  const trace=hz=>{
    const clock=new FixedStepClock(),s={speed:0,steer:0,yaw:0,wheelbase:2.6};let z=0,ticks=0;
    for(let frame=0;frame<hz*5;frame++)clock.advance(1/hz,dt=>{ticks++;z+=driveStep(s,{forward:true},dt,28).dz;});
    assert.equal(ticks,300);return z;
  };
  for(const hz of [15,30,144])assert.ok(Math.abs(trace(hz)-trace(60))<1e-8);
});
test('long stalls are bounded and reset drops leftover pause time',()=>{
  const c=new FixedStepClock();let ticks=0;
  c.advance(9,()=>ticks++);assert.equal(ticks,15);assert.ok(c.dropped>8);
  c.advance(.008,()=>ticks++);c.reset();assert.equal(c.advance(.008,()=>ticks++).steps,0);
  assert.equal(c.advance(NaN,()=>ticks++).steps,0);
});
test('30 Hz actors advance once every two 60 Hz movement ticks',()=>{
  const physics=new FixedStepClock(),actors=new FixedStepClock(30);let p=0,a=0;
  for(let i=0;i<15;i++)physics.advance(1/15,dt=>{p++;actors.advance(dt,()=>a++);});
  assert.equal(p,60);assert.equal(a,30);
});
test('wheel contacts use oriented track and wheelbase',()=>{
  const spec={wheelbase:2.5,width:1.8,length:4.4};
  const flat=wheelContacts(0,0,0,spec,()=>10);
  assert.deepEqual(flat.wheels,[10,10,10,10]);assert.equal(flat.pitch,0);assert.equal(flat.roll,0);
  const grade=wheelContacts(0,0,0,spec,(x,z)=>10+x*.2-z*.1);
  assert.ok(grade.pitch>0&&grade.roll>0);
  const rotated=wheelContacts(0,0,Math.PI,spec,(x,z)=>10+x*.2-z*.1);
  assert.ok(rotated.pitch<0&&rotated.roll<0);
});
test('chassis stays above a crest, responds to weight transfer, and resets after teleport',()=>{
  const spec={wheelbase:2.5,width:1.8,length:4.4};
  const h=(x,z)=>10+Math.max(0,.18-Math.hypot(x,z)*.1);
  const c=wheelContacts(0,0,0,spec,h);let state=stepChassis(null,c,{x:0,z:0});
  assert.ok(state.y>=c.base+.08);
  state=stepChassis(state,c,{x:0,z:0,speed:4,steer:.2});
  assert.ok(state.pitch>0&&state.roll<0);
  for(let i=0;i<120;i++)state=stepChassis(state,c,{x:0,z:0,speed:4,steer:0});
  assert.ok(Math.abs(state.pitch)<.001&&Math.abs(state.roll)<.001);
  const shifted=wheelContacts(100,100,0,spec,()=>32);
  state=stepChassis(state,shifted,{x:100,z:100,speed:0});
  assert.ok(Math.abs(state.y-32.08)<1e-8);
});
test('wet roads and loose dirt reduce available grip and stopping force',()=>{
  assert.ok(roadGrip({wet:true}).grip<roadGrip().grip);
  assert.ok(roadGrip({onRoad:false,wet:true}).grip<roadGrip({onRoad:false,wet:true,offroad:true}).grip);
  const dry={speed:14,yaw:0,steer:0,wheelbase:2.5},wet={...dry};
  for(let i=0;i<20;i++){driveStep(dry,{brake:true,surfaceGrip:1},1/60,28);driveStep(wet,{brake:true,surfaceGrip:.55},1/60,28);}
  assert.ok(wet.speed>dry.speed);
});
test('collision response preserves glancing travel but stops a blocked head-on car',()=>{
  assert.equal(contactSpeed(20,1,0,0,0,true),0);
  assert.ok(contactSpeed(20,1,1,1,0,true)>0);
  assert.equal(contactSpeed(-10,0,1,0,1,false),-10);
});
test('continuous box ray sees thin walls and expanded camera volume',()=>{
  const w=new CollisionWorld();w.add({x:5.13,z:0,w:.02,d:4,baseY:0,height:2,kind:'wall'});
  assert.ok(Math.abs(w.rayDistance(0,1,0,1,0,0,10,.5,['wall'])-5.12)<1e-6);
  assert.equal(w.rayDistance(0,3,0,1,0,0,10,.5,['wall']),Infinity);
  assert.ok(w.rayDistance(0,2.1,0,1,0,0,10,.5,['wall'],.2)<5.12);
});
test('boat hulls avoid collisions and stay within navigable water',()=>{
  const water={sample:()=>({surface:5,level:5,depth:5,flow:[0,0]})};
  const a={x:0,z:16,y:5,yaw:0,speed:0,turn:0,pitch:0,roll:0},b={...a,z:0};
  assert.equal(hullOverlap(a,b),0);
  let hit=false;for(let i=0;i<360;i++){
    stepBoat(a,{forward:true},water,1/60,()=>false,[a,b]);
    hit||=a.contact==='boat';assert.ok(hullOverlap(a,b)<.001);
  }
  assert.ok(hit&&canFloat(water,a.x,a.z,a.yaw));
  assert.ok(hullOverlap({...b,x:2.5,yaw:Math.PI/2},b)>0);
  assert.equal(hullOverlap({...b,y:10},b),0);
});
test('initial boat placement avoids overlapping hulls even at the same jetty',()=>{
  const boat=()=>({x:0,z:0,mesh:{rotation:{y:0,set(){}},position:{set(){}}}});
  const water={time:0,storm:1,sample:()=>({surface:5,level:5,depth:5,flow:[0,0]})};
  const a=createAquatics({boats:[boat(),boat()],water,watercourses:[],ground:()=>0,deck:()=>0});
  assert.equal(a.fleet.length,2);assert.equal(hullOverlap(a.fleet[0].state,a.fleet[1].state),0);
});
test('render budget responds only after sustained slow or fast frames',()=>{
  const b=new RenderBudget();
  let r=1;for(let i=0;i<2;i++)r=b.scale(20,r,1,'high');assert.equal(r,1);
  r=b.scale(20,r,1,'high');assert.ok(r<1);
  for(let i=0;i<90;i++)r=b.scale(15,r,1,'high');assert.ok(r>=.7);
  for(let i=0;i<160;i++)r=b.scale(60,r,1,'high');assert.equal(r,1);
});
test('static culling refreshes after movement, elapsed time and preset changes',()=>{
  const c=new StaticCullTracker(),p={x:0,y:0,z:0};
  assert.ok(c.shouldUpdate(p,0,'high'));assert.ok(!c.shouldUpdate(p,.1,'high'));
  assert.ok(c.shouldUpdate({...p,x:4},.12,'high'));assert.ok(c.shouldUpdate(p,.13,'low'));assert.ok(c.shouldUpdate(p,.4,'low'));
});
test('puddles preserve previous shader hooks; wetness fades and low quality skips detail',()=>{
  const m={customProgramCacheKey:()=> 'original',onBeforeCompile(s){s.uniforms.original={value:4};},metalness:.5};
  const wet=installRoadWetness([m,m]);
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <roughnessmap_fragment>'};
  m.onBeforeCompile(shader);
  assert.equal(shader.uniforms.original.value,4);assert.equal(m.metalness,0);
  assert.match(m.customProgramCacheKey(),/original-kmx-v28-puddles/);
  assert.match(shader.vertexShader,/kmxWetXZ/);assert.match(shader.fragmentShader,/roughnessFactor/);
  wet.update(4,true,'high');assert.ok(wet.wet.value>.8);assert.equal(wet.detail.value,1);
  const before=wet.wet.value;wet.update(10,false,'low');assert.ok(wet.wet.value<before);assert.equal(wet.detail.value,0);
});
test('V28 integrations use the clock, chassis, hull contacts and wetness in live game paths',()=>{
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),game=read('src/game.js');
  assert.match(game,/physicsClock\.advance\(rawDt,simulationTick\)/);
  assert.match(game,/wheelContacts\(q\.x,q\.z,a/);
  assert.match(game,/roadWetness\.update\(dt,atmosphere/);
  assert.match(game,/contactSpeed\(state\.speed/);
  assert.match(read('src/systems/aquatics.js'),/stepBoat\(b\.state[^\n]+hulls\)/);
  assert.match(read('src/world.js'),/staticCull\.shouldUpdate/);
  assert.match(read('menu.js'),/game\.js\?v=28/);
});

test('wetness hook composes with the repository Three.js r180 standard shader',async()=>{
  const T=await import('three'),m=new T.MeshStandardMaterial();
  const original=m.onBeforeCompile;m.onBeforeCompile=(shader,renderer)=>{original.call(m,shader,renderer);shader.uniforms.existing={value:1};};
  const shader={uniforms:T.UniformsUtils.clone(T.ShaderLib.standard.uniforms),vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  installRoadWetness([m]);m.onBeforeCompile(shader);
  assert.equal(T.REVISION,'180');
  assert.equal(shader.uniforms.existing.value,1);
  assert.equal(shader.vertexShader.split('kmxWetXZ=(modelMatrix').length,2);
  assert.equal(shader.fragmentShader.split('if(kmxWet>.001)').length,2);
  assert.ok(shader.uniforms.kmxWet&&shader.uniforms.kmxWetClock&&shader.uniforms.kmxWetDetail);
});

test('V28 keeps the independently added RAW lighting preset and time-of-day controls',()=>{
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),game=read('src/game.js'),html=read('index.html');
  assert.match(html,/value="raw"/);assert.match(html,/id="lightingTime"/);
  assert.match(game,/const q=renderTier\(label\)/);
  assert.match(game,/label==='ultra'\?THREE\.ACESFilmicToneMapping:THREE\.NeutralToneMapping/);
  assert.match(game,/realism\.update\(dt,\{quality,raw,/);
  assert.match(game,/roadWetness\.update\(dt,atmosphere==='rain',quality\)/);
});
