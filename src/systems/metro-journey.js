import * as T from 'three';
export function metroFare(route,from,to){
 const forward=(to.distance-from.distance+route.length)%route.length;
 const metres=Math.min(forward,route.length-forward);
 return {metres,direction:forward<=route.length/2?0:1,price:Math.round((metres/1000)*5*100)/100};
}
export function issueTicket(route,station,dest,spend){
 const fare=metroFare(route,station,dest);
 if(!fare.metres||!spend(fare.price))return null;
 return {from:station.index,to:dest.index,...fare};
}
export function createMetroJourney(rail){
 const state={ticket:null,seat:null,aboard:null,local:new T.Vector3(),lift:null};
 let offset=0;
 const now=()=>Date.now()/1000+offset;
 fetch('/api/metro-clock').then(r=>r.json()).then(d=>{offset=d.time-Date.now()/1000;}).catch(()=>{});
 function context(p){
  if(state.lift)return {type:'ridingLift'};
  if(state.aboard!==null){
   const f=rail.trainFrame(now(),state.aboard);
   if(f.service.stopped&&state.ticket.to===f.service.index)return {type:'alight',frame:f};
   if(state.seat)return {type:'stand'};
   const seat=rail.commuters?.nearest(state.aboard,state.local);
   return seat?{type:'sit',seat}:{type:'aboard'};
  }
  const lift=rail.liftAt(p);if(lift)return {type:'lift',lift};
  const station=rail.stationAt(p);
  if(station)return {type:'ticket',station};
  for(let t=0;t<4;t++){
   const f=rail.trainFrame(now(),t);
   if(!f.service.stopped)continue;
   const l=p.clone().sub(f.center).applyQuaternion(f.q.clone().invert());
   if(l.x>=-.65&&l.x<=4.2&&Math.abs(l.y-.55)<1.1&&Math.abs(l.z)<2.2)
    return {type:state.ticket?.direction===t%2&&state.ticket.from===f.service.index?'board':'needTicket',frame:f,train:t};
  }
  return null;
 }
 function purchase(station,dest,spend){
  const ticket=issueTicket(rail.route,station,dest,spend);
  if(!ticket)return false;
  state.ticket=ticket;
  return true;
 }
 function board(c){
  if(c.type!=='board')return;
  state.aboard=c.train;state.local.set(0,.97,0);
 }
 function sit(){
  if(state.aboard===null||state.seat)return false;
  const seat=rail.commuters.nearest(state.aboard,state.local);
  if(!seat)return false;
  state.seat=seat;state.local.set(seat.x,.465,seat.z);return true;
 }
 function stand(){
  if(!state.seat)return;
  state.seat=null;state.local.set(0,.97,state.local.z);
 }
 function alight(p,f=rail.trainFrame(now(),state.aboard)){
  if(!f.service.stopped||state.ticket?.to!==f.service.index)return false;
  p.copy(new T.Vector3(2.5,.72,0).applyQuaternion(f.q).add(f.center));
  stand();state.aboard=null;state.ticket=null;return true;
 }
 function startLift(lift,floor,p){
  if(floor===2&&!state.ticket)return false;
  state.lift={from:p.clone(),to:lift.position(lift.levels[floor]).add(new T.Vector3(0,.18,0)),elapsed:0};
  return true;
 }
 function update(dt,p,keys,orbit){
  if(state.lift){
   const l=state.lift;l.elapsed+=dt;
   const t=Math.min(1,l.elapsed/Math.max(2,l.from.distanceTo(l.to)/4));
   p.copy(l.from).lerp(l.to,t*t*(3-2*t));
   if(t===1)state.lift=null;
   return true;
  }
  if(state.aboard===null)return false;
  const f=rail.trainFrame(now(),state.aboard);
  if(f.service.stopped&&f.service.index===state.ticket.to&&f.service.remaining<=1){
   return alight(p,f);
  }
  if(state.seat){p.copy(state.local).applyQuaternion(f.q).add(f.center);return true;}
  const x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);
  const z=(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0);
  state.local.x=T.MathUtils.clamp(state.local.x+x*dt*2,-.39,.39);
  state.local.z=T.MathUtils.clamp(state.local.z+z*dt*2,-6,6);
  p.copy(state.local).applyQuaternion(f.q).add(f.center);return true;
 }
 return {state,now,context,purchase,board,sit,stand,alight,startLift,update};
}
