import * as T from 'three';
import {metroFare,issueTicket} from './metro-journey.js';

const wrap=(v,n)=>(v%n+n)%n;
const roles=['student','doctor','resident','worker','driver','traveller'];
// Two seats on each side of the centre pole at each end of a car.
export const seats=[-1,1].flatMap(end=>[-1,1].flatMap(side=>[4.52,5.48].map(z=>({x:side*.95,z:end*z}))));

export function poseRider(mesh,seated,stride=0,paying=false){
 const lap=mesh.getObjectByName('metro-lap');
 if(!lap)return;
 lap.visible=seated;
 for(let i=0;i<2;i++){
  const leg=mesh.getObjectByName('metro-leg'+i),arm=mesh.getObjectByName('metro-arm'+i);
  leg.visible=!seated;
  leg.rotation.x=i?-stride:stride;
  arm.rotation.x=seated ? .34 : paying&&i===1 ? 1.26 : -leg.rotation.x*.8;
 }
}

// One repeating itinerary per commuter. Time relative to the origin arrival
// lets an approaching player see an ongoing trip without spawning a new queue.
export function planTrips(route,schedules){
 const trips=[],n=route.stops.length;
 schedules.forEach(({dir,cycle,arrivals},train)=>{
  for(const from of route.stops)for(let k=0;k<6;k++){
   const car=Math.floor(k/2),lane=k%2,hops=1+(car+lane)%3;
   const to=route.stops[wrap(from.index+dir*hops,n)];
   const fare=metroFare(route,from,to);
   const arrival=arrivals[from.index],end=wrap(arrivals[to.index]-arrival,cycle);
   const board=12+lane*4,leave=end+lane*3;
   // A seat can be reused after three stops, once its previous rider has left.
   const seat=lane*4+from.index%3;
   const purchase=-[75,158,330,610,870,1160][k]-train*32;
   trips.push({train,car,from:from.index,to:to.index,dir,cycle,arrival,end,board,leave,
    seat,purchase,price:fare.price,role:(from.index+k+train)%roles.length,lane,
    id:train+'-'+from.index+'-'+k});
  }
 });
 return trips;
}

export function tripPhase(trip,time){
 const {arrival,cycle,purchase,board,leave}=trip;
 const early=trip.parkingIn?120+trip.parkingIn.seconds:120;
 const t=wrap(time-arrival-purchase+early,cycle)+purchase-early;
 if(t<purchase-108&&trip.parkingIn){
  const elapsed=t-purchase+108+trip.parkingIn.seconds;
  if(elapsed>=-9)return {t,phase:elapsed<0?'driveIn':'walkIn',elapsed,bay:trip.parkingIn};
 }
 if(t>=leave+108&&trip.parkingOut){
  const elapsed=t-leave-108;
  if(elapsed<=trip.parkingOut.seconds+9)return {t,phase:elapsed>trip.parkingOut.seconds?'driveOut':'walkOut',elapsed,bay:trip.parkingOut};
 }
 if(t<purchase-108||t>=leave+108)return null;
 const phase=t<purchase?'approach':t<purchase+4?'pay':
  t<purchase+60?'platform':t<board-2?'wait':t<board+5?'board':
  t<leave?'sit':t<leave+6?'alight':'exit';
 return {phase,t,ticket:t>=purchase+4&&t<leave+6};
}

function path(points,t){
 for(let i=1;i<points.length;i++){
  const [a,x,y,z]=points[i-1],[b,u,v,w]=points[i];
  if(t>b)continue;
  const f=T.MathUtils.clamp((t-a)/(b-a),0,1);
  return [x+(u-x)*f,y+(v-y)*f,z+(w-z)*f,Math.atan2(x-u,z-w),true];
 }
 const [,x,y,z]=points.at(-1);
 return [x,y,z,0,false];
}

function stationPath(trip,station,phase,t){
 const {dir:s,car,lane,purchase,board,leave}=trip;
 const door=(1-car)*14*s,queue=door+(lane?1.65:-1.65);
 const access=station.architecture.access.get(s);
 const entry=access.dir*24,street=access.dir*(24+access.run);
 const window=s*1.48;
 if(phase==='approach'){
  const dt=t-purchase;
  if(dt<-52)return path([
   [-108,s*14,access.g,street],[-81,s*14,-6,entry],
   [-77,s*16,-6,access.dir*21],[-53,s*17.6,-6,10]
  ],dt);
  if(dt<-33)return [s*17.6,-6,10,s*Math.PI/2,false];
  return path([[-33,s*17.6,-6,10],[-24,s*16,-6,6],
   [-9,window,-6,6],[-4,window,-6,2.24]],dt);
 }
 if(phase==='pay')return [window,-6,2.24,0,false];
 if(phase==='platform')return path([
  [4,window,-6,2.24],[6,window,-6,5],[9,s*4.65,-6,5],[13,s*4.65,-6,-2],
  [20,s*6,-6,-16],[23,s*9.5,-6,-15],[42,s*9.5,.75,12.4],
  [44,s*6.6,.75,12.4],[60,s*5.52,.75,queue]
 ],t-purchase);
 if(phase==='wait'){
  // Stretch the legs occasionally, then return to the boarding mark.
  const elapsed=t-purchase-60,step=elapsed%48;
  if(elapsed-step+12<-purchase-60&&step<12){
   const away=queue+(Math.abs(queue)<3?Math.sign(queue):-Math.sign(queue))*4;
   return path([[0,s*5.52,.75,queue],[1.5,s*6.45,.75,queue],
    [6,s*6.45,.75,away],[10.5,s*6.45,.75,queue],[12,s*5.52,.75,queue]],step);
  }
  return [s*5.52,.75,queue,s*Math.PI/2,false];
 }
 if(phase==='board')return path([[-2,s*5.52,.75,queue],[-.65,s*4.5,.75,door],[0,s*3.55,1.13,door]],t-board);
 return path([
  [5,s*3.55,1.13,door],[6,s*4.8,.75,door],[8,s*7.23,.75,door],
  [27,s*7.23,.75,13],[29,s*9.15,.75,12.2],[49,s*9.15,-6,-15],
  [53,s*14,-6,-17],[81,s*14,-6,entry],[108,s*14,access.g,street]
 ],t-leave);
}

function coachPath(trip,phase,t){
 const {x,z}=seats[trip.seat];
 if(phase==='sit')return [x,.465,z,Math.sign(x)*Math.PI/2,false];
 const walk=[[0,1.35,.96,0],[1,0,.96,0],[4.4,0,.96,z],[5,x,.96,z]];
 return phase==='board'?path(walk,t-trip.board):path(walk.map(p=>[5-p[0],...p.slice(1)]).reverse(),t-trip.leave);
}

export function createCommuters({stations,route,root,trains,person,schedules}){
 const trips=planTrips(route,schedules);
 const active=new Map(),pool=roles.map(()=>[]),occupied=trains.map(()=>new Set()),loads=trains.map(()=>0);
 const card=new T.BoxGeometry(.145,.09,.014),paper=new T.MeshBasicMaterial({color:'#ffdc64'});

 function create(trip){
  const mesh=person(roles[trip.role],trip.role===2||trip.role===5);
  const ticket=new T.Mesh(card,paper);ticket.position.set(.26,1.24,-.58);mesh.add(ticket);
  return {mesh,ticket};
 }
 function update(time,viewer){
  loads.fill(0);
  for(const set of occupied)set.clear();
  for(const trip of trips){
   const event=tripPhase(trip,time);
   // Settle once per departure, even when the station was outside render range.
   const t=event?.t;
   if(event?.ticket&&trip.departure!==Math.round(time-t)){
    trip.wallet=50;
    trip.pass=issueTicket(route,stations[trip.from],stations[trip.to],amount=>{
     if(amount>trip.wallet)return false;
     trip.wallet-=amount;return true;
    });
    trip.departure=Math.round(time-t);
   }
   const inCar=event&&trip.pass&&t>=trip.board&&t<trip.leave+5;
   const car=trains[trip.train][trip.car];
   const station=stations[t>=trip.leave?trip.to:trip.from],a=station.architecture;
   if(inCar&&t<trip.leave)loads[trip.train]++;
   if(inCar&&trip.car===1)occupied[trip.train].add(trip.seat);
   let actor=active.get(trip);
   // Render drivers relative to their car park, including hillside lots that
   // are outside the concourse render radius.
   const focus=inCar?car.position:event?.bay?.lot.center||a.origin;
   const radius=inCar?65:event?.bay?175:145;
   if(!event||viewer&&viewer.distanceToSquared(focus)>radius**2){
    if(actor){actor.mesh.removeFromParent();pool[trip.role].push(actor);active.delete(trip);}
    continue;
   }
   if(!actor){actor=pool[trip.role].pop()||create(trip);active.set(trip,actor);}
   const {mesh,ticket}=actor,{phase}=event;
   if(event.bay){
    const {bay,elapsed}=event;
    const driving=phase.startsWith('drive');
    ticket.visible=false;
    mesh.userData.phase=phase;mesh.userData.ticket=null;
    if(driving){
     if(mesh.parent!==bay.mesh)bay.mesh.add(mesh);
     mesh.position.set(.38,.04,-.04);mesh.rotation.set(0,0,0);
    }else{
     if(mesh.parent!==root)root.add(mesh);
     let d=1.65*(phase==='walkIn'?elapsed:bay.seconds-elapsed);
     for(let i=1;i<bay.route.length;i++){
      const len=bay.lengths[i];if(!len)continue;
      if(d>len&&i<bay.route.length-1){d-=len;continue;}
      const start=bay.route[i-1],end=bay.route[i];
      mesh.position.lerpVectors(start,end,Math.min(1,d/len));
      mesh.position.y=bay.ground(mesh.position.x,mesh.position.z)+.06;
      mesh.rotation.y=Math.atan2(start.x-end.x,start.z-end.z)+(phase==='walkOut'?Math.PI:0);
      break;
     }
    }
    poseRider(mesh,driving,driving?0:Math.sin(t*8)*.48);continue;
   }
   const parent=inCar?car:root;
   if(mesh.parent!==parent)parent.add(mesh);
   const [x,y,z,yaw,walking]=inCar?coachPath(trip,phase,t):stationPath(trip,station,phase,t);
   if(inCar){mesh.position.set(x,y,z);mesh.rotation.set(0,yaw,0);}
   else{
    mesh.position.copy(a.pos(x,y,z));
    const facing=a.pos(x-Math.sin(yaw),y,z-Math.cos(yaw));
    mesh.rotation.y=Math.atan2(mesh.position.x-facing.x,mesh.position.z-facing.z);
   }
   const paying=phase==='pay';
   ticket.visible=paying&&t>=trip.purchase+1.5;
   poseRider(mesh,phase==='sit',walking?Math.sin(t*8)*.48:0,paying);
   mesh.userData.phase=phase;
   mesh.userData.ticket=event.ticket?trip.pass:null;
  }
 }
 function nearest(train,local){
  let best=null,dist=Infinity;
  seats.forEach((seat,index)=>{
   // Hold back one spot per bench end for the player, even on a full service.
   if(index%4!==3||occupied[train].has(index))return;
   const d=Math.hypot(local.x-seat.x,local.z-seat.z);
   if(Math.abs(local.z-seat.z)<1.55&&d<dist){best=seat;dist=d;}
  });
  return best;
 }
 return {loads,update,nearest,active,occupied,trips};
}
