import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createCombat,pickTarget} from '../src/systems/combat.js';
import {aspect,headlamps} from '../src/systems/street-lights.js';
import {createTraffic} from '../src/systems/traffic.js';
import {buildRoadGraph} from '../src/systems/road-graph.js';

const graph=buildRoadGraph([[[-100,0],[100,0]],[[0,-100],[0,100]]].map((pts,id)=>({id,pts,ys:[0,0],type:'primary',width:8})));
const group=()=>new THREE.Group();
const person=()=>({mesh:group(),visual:group(),arms:[group(),group()],legs:[group(),group()],animate(){}});
const car=()=>({mesh:group(),length:4,spec:{width:2},wheels:[]});
function setup(random=()=>0){
  const player=group(),n=person(),body=person(),world={npcs:[n],trafficSys:{drivable:graph.edges}};
  n.mesh.position.z=-1.1;
  let respawns=0;
  const combat=createCombat({scene:new THREE.Scene(),world,player,person:()=>body,createVehicle:car,createPerson:person,
    box:group,sign:group,height:()=>0,solid:()=>false,toast(){},respawn(){respawns++},random});
  return {player,world,n,body,combat,tick(count){for(let i=0;i<count;i++)combat.update(.05,true)},get respawns(){return respawns}};
}
test('Attacks miss behind, out of range and across floors',()=>{
  const {player,n}=setup();
  for(const [y,z] of [[0,1],[0,-3],[4,-1]]){
    n.mesh.position.set(0,y,z);
    assert.equal(pickTarget(player,[n],2),null);
  }
});
test('Two different people do not trigger the same-person threshold',()=>{
  const {combat,world,n,tick}=setup();
  combat.attack('punch');tick(9);
  assert.equal(n.reaction.mode,'flee');
  const b=person();b.mesh.position.z=-.8;world.npcs.push(b);
  combat.attack('kick');tick(5);
  assert.equal(b.reaction.hits,1);
  assert.equal(combat.state.wanted,0);
});
for(const combo of [['punch','punch'],['kick','punch'],['punch','kick']]){
  test(combo.join(' + ')+' dispatches a patrol and officers, defeat restores health',()=>{
    const sim=setup(),{combat,tick}=sim;
    combo.forEach(combat.attack);
    tick(6);assert.equal(combat.state.wanted,0);
    tick(14);assert.ok(combat.patrol.mesh.visible);
    tick(130);assert.ok(combat.officers.every(o=>o.mesh.visible));
    assert.ok(combat.state.health<100);
    tick(270);assert.equal(sim.respawns,1);
    assert.equal(combat.state.health,100);assert.equal(combat.state.wanted,0);
    assert.equal(combat.patrol.mesh.visible,false);
  });
}
test('NPCs can flee, punch or shoot',()=>{
  for(const [r,mode,health] of [[0,'flee',100],[.6,'fight',92],[.9,'fire',86]]){
    const {n,combat,tick}=setup(()=>r);
    combat.attack('punch');tick(32);
    assert.equal(n.reaction.mode,mode);assert.equal(combat.state.health,health);
  }
});
test('Cross traffic never gets simultaneous green and cars wait then restart',()=>{
  for(let t=0;t<52;t+=.25)assert.ok(aspect(t,0)==='red'||aspect(t,1)==='red');
  const traffic=createTraffic({scene:new THREE.Scene(),graph,createVehicle:car,surfaceHeight:()=>0,size:1});
  assert.equal(traffic.signals.heads.length,4);
  const [node,lines]=[...traffic.signals.junctions][0];
  const e=graph.edges[0],line=lines.get(0),v=traffic.vehicles[0],dir=e.b===node?1:-1;
  const player={x:0,z:0};
  Object.assign(v.ai,{active:true,e,dir,s:dir===1?e.len-22:22,speed:7,vmax:9});
  for(let i=0;i<110;i++)traffic.update(.05,player,[],{time:line.axis?1:14});
  const dist=()=>dir===1?e.len-v.ai.s:v.ai.s;
  assert.ok(dist()>=line.stop+2 && dist()<line.stop+2.3);
  assert.equal(v.ai.speed,0);
  for(let i=0;i<25;i++)traffic.update(.05,player,[],{time:line.axis?14:1});
  assert.ok(dist()<line.stop+2);
});
test('Player headlights turn with the vehicle and switch off in daylight',()=>{
  const scene=new THREE.Scene(),update=headlamps(scene),v=car();
  v.mesh.rotation.y=Math.PI/2;
  update(true,v,[],v.mesh.position);
  const lights=scene.children.filter(x=>x.isSpotLight);
  assert.equal(lights.filter(l=>l.intensity>0&&l.target.position.x<-10).length,2);
  update(false,v,[],v.mesh.position);assert.ok(lights.every(l=>!l.intensity));
});
test('A responding officer stops an armed attacker',()=>{
  const {combat,tick,n}=setup(()=>.9);
  combat.attack('punch');combat.attack('kick');tick(155);
  assert.ok(n.reaction.fired);
  assert.ok(n.reaction.down>0);
  assert.equal(n.gun.visible,false);
});
test('A player can sidestep an NPC punch after windup starts',()=>{
  const {combat,tick,n,player}=setup(()=>.6);
  combat.attack('punch');
  for(let i=0;i<40&&!n.reaction?.action;i++)tick(1);
  assert.equal(n.reaction.action.kind,'punch');
  player.position.x=2;
  tick(9);
  assert.equal(combat.state.health,100);
});
test('NPC follows a punch with a stronger kick and knockback',()=>{
  const {combat,tick,n,player}=setup(()=>.6);
  combat.attack('punch');
  for(let i=0;i<70&&n.reaction?.action?.kind!=='kick';i++)tick(1);
  assert.equal(n.reaction.action.kind,'kick');
  assert.equal(combat.state.health,92);
  const z=player.position.z;
  tick(8);
  assert.equal(combat.state.health,80);
  assert.ok(player.position.z>z);
});
test('Moving away during player kick windup avoids contact',()=>{
  const {combat,tick,n}=setup();
  combat.attack('kick');tick(3);
  n.mesh.position.z=-3;tick(12);
  assert.ok(!n.reaction);
});

for(const kind of ['punch','kick']){
  test(kind+' adjusts to range and locks extension at contact',()=>{
    const near=setup(),far=setup();
    far.n.mesh.position.z=kind==='kick'?-1.35:-1.2;
    for(const sim of [near,far]){
      sim.combat.attack(kind);
      sim.tick(kind==='kick'?5:4);
      assert.equal(sim.n.reaction.hits,1);
      const contact=sim.combat.state.attack.adjust;
      sim.n.mesh.position.z=-4;
      sim.tick(1);
      assert.equal(sim.combat.state.attack.adjust,contact);
      assert.ok(sim.n.arms[0].rotation.x>0);
    }
    assert.ok(far.body.visual.position.z<near.body.visual.position.z);
  });
}
