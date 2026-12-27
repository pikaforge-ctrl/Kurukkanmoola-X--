import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {metroSchedule,metroService,departures,createRailway} from '../src/systems/railway.js';
import {createMetroJourney} from '../src/systems/metro-journey.js';

test('four services keep their headway and display every stop',()=>{
 const schedules=[0,1,2,3].map(t=>metroSchedule(t));
 for(const [t,s] of schedules.entries()){
  s.arrivals.forEach((time,i)=>{
   const row=departures(schedules,i,time+5).find(r=>r.train===t);
   assert.equal(row.boarding,true);assert.equal(row.seconds,25);
   assert.equal(metroService(time+5,t).index,i);
  });
 }
 for(let time=0;time<schedules[0].cycle;time++)for(const t of [0,1]){
  const gap=Math.abs(metroService(time,t).distance-metroService(time,t+2).distance);
  assert.ok(Math.min(gap,21600-gap)>9000);
 }
});

test('station deck, boarding, and locked passing tracks work for all four trains',()=>{
 globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
 const rail=createRailway({scene:new T.Scene(),surfaceHeight:()=>0,waterLevelAt:()=>0,isWater:()=>false,
  collision:{circleHits:()=>false,add(){}},createPerson:()=>({mesh:new T.Group()})});
 const a=rail.stations[0].architecture;
 for(let x=-6;x<=6;x+=.1){
  const p=a.pos(x,.75,0);
  assert.ok(rail.floorAt(p.x,p.z,p.y)>a.origin.y-.1);
 }
 for(const t of [0,1,2,3]){
  const s=metroSchedule(t,rail.route.stops),time=s.arrivals[0]+5;
  const f=rail.trainFrame(time,t);
  let clock=time;
  const j=createMetroJourney({...rail,trainFrame:(_,id)=>rail.trainFrame(clock,id)});
  j.purchase(rail.stations[0],rail.stations[t%2?17:1],()=>true);
  j.board(j.context(a.pos(4.6*s.dir,.75,0)));
  assert.equal(j.state.aboard,t);
  const mid=time+25+s.legs[0].seconds/2;
  const main=rail.trainFrame(mid,t);
  rail.switchTrack(time,t);
  assert.match(rail.switchTrack(mid,t),/locked/);
  const passing=rail.trainFrame(mid,t);
  assert.ok(Math.abs(main.center.distanceTo(passing.center)-3.8)<.001);
  rail.update(mid,passing.center);
  clock=mid;
  const rider=new T.Vector3();j.update(0,rider,new Set());
  assert.ok(Math.abs(rider.distanceTo(passing.center)-.97)<.001);
  assert.ok(f.center.distanceTo(passing.center)>400);
 }
});
