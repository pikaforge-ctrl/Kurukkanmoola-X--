import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {metroSchedule,metroService,makeRailRoute} from '../src/systems/railway.js';
import {createCommuters,planTrips,tripPhase,seats} from '../src/systems/metro-commuters.js';
import {createMetroJourney} from '../src/systems/metro-journey.js';

const route=makeRailRoute(()=>0,()=>0,()=>false);
const schedules=[0,1].map(i=>metroSchedule(i,route.stops));
const trips=planTrips(route,schedules);
test('every rider pays before boarding and leaves during a different station dwell',()=>{
 assert.equal(trips.length,216);
 for(const r of trips){
  for(const [offset,phase] of [[r.purchase+2,'pay'],[r.purchase+7,'platform'],[-1,'wait'],[r.board,'board'],[r.board+6,'sit'],[r.leave+4,'alight'],[r.leave+10,'exit']]){
   const e=tripPhase(r,r.arrival+offset);
   assert.equal(e?.phase,phase,r.id+' '+offset);
   if(phase==='board'||phase==='alight'){
    const f=metroService(r.arrival+offset,r.train,route.stops);
    assert.ok(e.ticket&&f.stopped);
    assert.equal(f.index,phase==='board'?r.from:r.to);
   }
  }
  assert.notEqual(r.from,r.to);
 }
});
test('seat assignments are unique over the whole service and both directions',()=>{
 for(let t=0;t<schedules[0].cycle;t+=.5){
  const used=new Set();
  for(const r of trips){
   const e=tripPhase(r,t);
   if(!e||e.t<r.board||e.t>=r.leave+5)continue;
   const key=[r.train,r.car,r.seat].join('/');
   assert.ok(!used.has(key),key+' at '+t);
   used.add(key);
  }
 }
});
test('passenger wallets, seated movement lock, stand and seated exit',()=>{
 const root=new T.Group(),trains=[0,1].map(()=>[0,1,2].map(()=>new T.Group()));
 const stations=route.stops.map(s=>({...s,architecture:{origin:new T.Vector3(),access:new Map([[-1,{dir:1,g:-18,run:23}],[1,{dir:-1,g:-18,run:23}]]),pos:(...xyz)=>new T.Vector3(...xyz)}}));
 const commuters=createCommuters({stations,root,route,trains,schedules,person:()=>new T.Group()});
 commuters.update(24);
 for(const [r,actor] of commuters.active)if(actor.mesh.userData.phase==='sit'){
  assert.equal(r.wallet,50-r.price);assert.equal(r.pass.to,r.to);
 }
 const service={index:0,stopped:true,remaining:20};
 const rail={route,commuters,trainFrame:()=>({service,center:new T.Vector3(),q:new T.Quaternion()})};
 const j=createMetroJourney(rail),p=new T.Vector3();
 j.purchase(stations[0],stations[1],()=>true);
 j.board({type:'board',train:0});assert.equal(j.sit(),false);
 j.state.local.z=4.7;assert.equal(j.context(p).type,'sit');assert.ok(j.sit());
 assert.ok(!commuters.occupied[0].has(seats.indexOf(j.state.seat)));
 j.update(1,p,new Set(['KeyW']));assert.equal(p.z,j.state.seat.z);
 assert.equal(j.context(p).type,'stand');j.stand();assert.equal(j.state.local.x,0);
 j.sit();service.index=1;assert.equal(j.context(p).type,'alight');
 assert.ok(j.alight(p));assert.equal(j.state.seat,null);
});
