import test from 'node:test';
import assert from 'node:assert/strict';
import {parkingMotion} from '../src/systems/metro-parking.js';
import {tripPhase} from '../src/systems/metro-commuters.js';

test('fleet cars park, remain at the station across a timetable wrap and drive away',()=>{
 const motion=t=>parkingMotion(t,980,50,1000);
 assert.equal(motion(979),null);
 assert.equal(motion(984.5).progress,.5);
 assert.equal(motion(0).progress,1);
 assert.equal(motion(0).moving,false);
 assert.equal(motion(54.5).inbound,false);
 assert.equal(motion(54.5).progress,.5);
 assert.equal(motion(60),null);
});
test('metro driver goes from the car to stairs and from destination stairs to a car',()=>{
 const trip={arrival:0,cycle:1850,purchase:-75,board:12,leave:120,parkingIn:{seconds:20},parkingOut:{seconds:30}};
 for(const [t,phase] of [[-208,'driveIn'],[-191,'walkIn'],[-180,'approach'],[-73,'pay'],[14,'board'],[55,'sit'],[121,'alight'],[139,'exit'],[232,'walkOut'],[261,'driveOut']]){
  assert.equal(tripPhase(trip,t)?.phase,phase);
  assert.equal(tripPhase(trip,t+1850)?.phase,phase);
 }
 assert.equal(tripPhase(trip,270),null);
});

import * as T from 'three';import * as w from '../src/world-layout.js';
import {parkingLocation} from '../src/systems/metro-parking.js';
import {makeRailRoute} from '../src/systems/railway.js';
import {buildMetroStation} from '../src/systems/metro-station.js';
test('shoreline stairs and parking use dry, reachable landings',t=>{
 t.after(()=>{delete globalThis.document;});
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
const route=makeRailRoute(w.surfaceHeight,w.waterLevelAt,w.isWater),collision={circleHits:()=>false,add(){}};
for(const s of route.stops.slice(5,7)){
 const f=route.frame(s.distance);
 const a=s.architecture=buildMetroStation({frame:f,station:s,collision,materials:{},surfaceHeight:w.surfaceHeight,instance(){},scene:{add(){}},person:()=>new T.Group()});
 const l=parkingLocation(s,{...w,collision},true);
 assert.ok(l?.valid);
 assert.ok(!w.isWater(l.center.x,l.center.z));
 assert.ok(!w.isWater(l.foot.x,l.foot.z));
 const b=a.access.get(1),v=a.pos(14,b.g,b.dir*(24+b.run));
 assert.ok(Math.abs(v.y-w.surfaceHeight(v.x,v.z))<.17);
}
});
