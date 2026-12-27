import {itinerary} from './lines.js'
import * as T from 'three'
import {bus,supported,layout,clearExit,speed,boardNPC} from './seats.js'
import {poseRider} from './systems/metro-commuters.js'

export function cabins({scene,player,camera,person,toast,world,blocked,ground,keys,pay}){
 const cabin=new T.Group(),cube=new T.BoxGeometry(),materials=new Map(),actors=[]
 const wheel=new T.TorusGeometry(.18,.021,7,24)
 let v=null,plan,seat,driving=false,aisle=0,yaw=0,pitch=0,third=false,last,live=false,viewNear,anchor
 let ticket=null,trip=0,paying=false
 const busy=s=>s.fixed||v.riders?.get(s.id)?.aboard||v.guests?.has(s.id)||v.reserved?.includes(s.id)
 async function issue(){
  if(!plan.large||driving||!live)return toast('Tickets are for local service buses')
  if(ticket)return toast(ticket)
  if(paying)return
  const id=trip,route=itinerary(v.ai);paying=true
  try{
   if(!await pay(10))return toast('Ticket unavailable · check your wallet')
   const receipt='Conductor · ₹10 paid · '+route
   if(id===trip)ticket=receipt
   toast(receipt)
  }finally{paying=false}
 }
 const body=0x1b292d,fabric=0x186866,trim=0xe4c48a,light=0xf6eedb
 function part(x,y,z,a,b,c,color,geo=cube){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.76}))
  const m=new T.Mesh(geo,materials.get(color));m.position.set(x,y,z);m.scale.set(a,b,c);cabin.add(m);return m
 }
 function build(){
  const {half:h,w,large,seats,driver}=plan,H=large?2.22:1.51
  part(0,-.05,0,w*2,.1,h*2,0x343e41)
  part(0,H,0,w*2,.08,h*2,light)
  for(const i of [-1,1]){
   part(w*i,.38,0,.07,.76,h*2,body)
   part(w*i,.79,0,.08,.05,h*2,trim)
   part(w*i,H-.09,0,.08,.2,h*2,body)
   for(let j=0;j<=(large?8:2);j++)part(w*i,H/2,-h+2*h*j/(large?8:2),.085,H,.085,body)
   part(0,.38,i*h,w*2,.76,.07,body)
   if(large){
    part(i*.33,1.95,0,.034,.034,2*h-.4,trim)
    part(i*.88,1.85,.5,.62,.065,h*2-1.4,body)
    for(let j=0;j<plan.rows;j+=2)part(i*.31,.97,-h+2.25+j*1.03,.036,1.94,.036,trim)
   }
  }
  for(const s of [driver,...seats]){
   const color=s===driver?body:fabric
   part(s.x,.21,s.z,.32,.42,.31,body)
   part(s.x,.445,s.z,.46,.105,.47,color)
   part(s.x,.756,s.z+.218,.46,.65,.1,color)
   part(s.x,1.105,s.z+.218,.34,.085,.095,trim)
  }
  part(0,.68,driver.z-.65,w*1.92,.22,.35,body)
  part(0,.77,driver.z-.465,w*1.88,.026,.018,trim)
  part(0,.685,driver.z-.45,.29,.13,.04,0x304c54)
  for(let i=-1;i<=1;i++)part(i*.08,.70,driver.z-.427,.05,.027,.01,0x7fc7b1)
  for(const s of [-1,1])part(s*w*.7,.70,driver.z-.46,.18,.062,.035,0x101619)
  if(large){
   part(-.76,.445,-h+.81,.45,.105,.44,fabric)
   part(-.76,.76,-h+.6,.45,.6,.09,body)
   for(let j=0;j<3;j++)part(0,2.155,j*2.5,.23,.04,1.45,0xfff5d9)
  }
  part(driver.x,.84,driver.z-.59,.36,.108,.04,0x7fc7b1)
  part(driver.x,.84,driver.z-.43,1,1,1,body,wheel).rotation.x=-.43
  part(0,H-.18,driver.z-.7,.31,.115,.04,0x557581)
  cabin.add(new T.HemisphereLight(0xfff4d9,0x98988a,1.4))
 }
 function cast(){
  const list=[]
  if(live||v.remoteId)list.push([plan.driver,'driver',false])
  if(plan.large&&live)list.push([{id:'Conductor',x:-.76,z:-plan.half+.81},'worker',true])
  for(const s of plan.seats)if(v.guests?.has(s.id)||v.reserved?.includes(s.id))list.push([s,'resident',v.guests?.get(s.id)?.gender==='female'])
  for(const [id,n] of v.riders||[]){
   const s=plan.seats.find(q=>q.id===id)
   if(s&&n.aboard&&!v.guests?.has(s.id))list.push([s,'resident',!!n.female])
  }
  if(seat&&third)list.push([seat,'traveller',false])
  const signature=list.map(([s,r,f])=>s.id+r+f).join('/')
  if(signature===last)return
  last=signature
  for(const a of actors)a.mesh.removeFromParent()
  const used=new Set()
  for(const [s,r,f] of list){
   let a=actors.find(a=>!used.has(a)&&a.key===r+f)
   if(!a){a=person(r,f);a.key=r+f;actors.push(a);poseRider(a.mesh,true)}
   used.add(a);a.mesh.rotation.y=s.id==="Conductor"?Math.PI:0;a.mesh.scale.setScalar(.88);a.mesh.position.set(s.x,-.31,s.z)
   cabin.add(a.mesh)
  }
 }
 function reset(){
  if(!v)return
  if(driving&&v.driver)v.driver.visible=true
  trip++;ticket=null;delete v.cabinOpen;delete v.playerSeat
  cabin.removeFromParent();cabin.clear();last=null
  camera.near=viewNear;camera.updateProjectionMatrix()
  if(!driving)player.visible=true
  v=null;seat=null;driving=false;keys.clear()
 }
 function choose(s){
  if(!s||busy(s)){toast('Seat occupied');return false}
  seat=s;v.playerSeat=s.id;aisle=s.z;yaw=0;pitch=v.cabin?(s.driver?-.16:-.06):plan.large?-.09:-.37;third=false;return true
 }
 function start(vehicle,driver=false){
  if(!supported(vehicle))return toast('Choose an enclosed vehicle')
  if(!driver&&speed(vehicle)>.35)return toast('Wait for the vehicle to stop')
  v=vehicle;v.cabinOpen=true;plan=layout(v);live=!!v.ai?.active;driving=driver;viewNear=camera.near
  anchor=player.position.clone();yaw=0;pitch=-.1;third=false;aisle=-plan.half+1.4
  if(v.cabin?.walk)aisle=v.cabin.maxZ-.49
  if(driver)choose(plan.driver)
  else if(!plan.large&&!v.cabin?.walk&&!choose(plan.seats.find(s=>!busy(s)))){reset();return}
  keys.clear();player.visible=false;camera.near=.045;camera.updateProjectionMatrix()
  if(!v.cabin)build()
  scene.add(cabin);sync(0)
 }
 function leave(){
  if(driving)return reset()
  if(speed(v)>.35)return toast('Wait for a complete stop')
  const at=clearExit(v,blocked)
  if(!at)return toast('No clear exit. Try at the next stop.')
  reset();player.position.set(at.x,ground(at.x,at.z)+.18,at.z)
 }
 function invite(now){
  if(speed(v)>.35)return toast('Stop first')
  const n=world.npcLife.walkers.find(a=>a.active&&a.mesh.visible&&!a.reaction&&!a.task&&!a.aboard&&!a.visiting&&!a.onShift&&a.mesh.position.distanceTo(v.mesh.position)<8)
  if(!n||!boardNPC(v,n))return toast('No nearby passenger or free seat')
  n.aboard=now+90;n.mesh.visible=false
  toast((n.profile?.name||'Passenger')+' boarded')
 }
 function key(k,now){
  if(k==='KeyT'&&!driving){issue();return true}
  if(k==='KeyC'){third=!!seat&&!third;return true}
  if(!driving&&v.cabin&&(k==='ArrowLeft'||k==='ArrowRight')){
   const free=plan.seats.filter(s=>!busy(s)),d=k==='ArrowLeft'?-1:1
   const i=free.indexOf(seat)
   choose(free[i<0?0:(i+d+free.length)%free.length]);return true
  }
  if(k==='KeyZ'||k==='KeyE'&&!driving){leave();return true}
  if(k==='KeyR'&&live){
   v.ai.stopUntil=Math.max(v.ai.stopUntil||0,now+11)
   toast('Stop requested · wait for the vehicle to halt');return true
  }
  if(k==='KeyJ'){if(v.remoteId)toast('Only the driver can invite NPCs');else invite(now);return true}
  if(driving)return false
  if((k==='KeyQ'||k==='KeyF')&&(plan.large||v.cabin?.walk)){
   if(seat){aisle=seat.z;seat=null;third=false;delete v.playerSeat}
   else choose(row().find(s=>!busy(s)))
  }
  if(/^Digit[1-4]$/.test(k))choose(row()[Number(k.slice(-1))-1])
  if(!seat&&['KeyW','KeyS','ArrowUp','ArrowDown'].includes(k))keys.add(k)
  return true
 }
 function row(){
  if(v.cabin?.walk){
   const closest=plan.seats.reduce((a,b)=>Math.abs(b.z-aisle)<Math.abs(a.z-aisle)?b:a)
   return plan.seats.filter(s=>s.row===closest.row)
  }
  if(!plan.large)return plan.seats
  const index=Math.max(0,Math.min(plan.rows-1,Math.round((aisle+plan.half-2)/1.03)))
  return plan.seats.filter(s=>s.row===index)
 }
 function sync(dt){
  if(!v)return
  if(live&&(!v.ai.active||v.mesh.position.distanceTo(anchor)>45)){
   const back=clearExit({...v,mesh:{position:anchor,rotation:v.mesh.rotation}},(x,z,r)=>blocked(x,z,r,v))
   reset();player.position.copy(anchor)
   if(back)player.position.set(back.x,ground(back.x,back.z)+.18,back.z)
   toast('Ride ended · vehicle left the simulation');return
  }
  anchor.copy(v.mesh.position)
  if(!driving)player.position.copy(anchor)
  if(!seat){
   const dir=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
   aisle=Math.min(v.cabin?.maxZ??plan.half-.48,Math.max(v.cabin?.minZ??-plan.half+1,aisle+dir*dt*1.95))
  }
  if(v.cabin){
   v.visual.getWorldPosition(cabin.position);v.visual.getWorldQuaternion(cabin.quaternion)
   if(driving&&v.driver)v.driver.visible=third
   if(!driving&&seat&&third){
    let a=actors.find(a=>a.key==='local')
    if(!a){a=person('traveller',false);a.key='local';actors.push(a);poseRider(a.mesh,true)}
    const scale=v.cabin.small?.74:.84
    a.mesh.scale.setScalar(scale);a.mesh.position.set(seat.x,seat.y-.93*scale,seat.z)
    cabin.add(a.mesh)
   }else if(cabin.children.length)cabin.clear()
   return
  }
  cabin.position.copy(anchor);cabin.position.y+=plan.large?.8:.16
  cabin.quaternion.copy(v.mesh.quaternion)
  if(v.visual)cabin.quaternion.multiply(v.visual.quaternion)
  cast()
 }
 function view(){
  if(v.cabin){
   const c=v.cabin
   const eye=seat?new T.Vector3(seat.x,seat.y+(c.small?.575:.639),seat.z-.093):new T.Vector3(0,c.eye,aisle)
   const target=eye.clone().add(new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)))
   if(third&&seat){
    eye.set(0,Math.min(c.ceiling-.13,seat.y+.73),seat.z-(c.bus?.72:.44))
    target.set(seat.x,seat.y+.37,seat.z)
   }
   camera.position.copy(eye.applyQuaternion(cabin.quaternion).add(cabin.position))
   camera.lookAt(target.applyQuaternion(cabin.quaternion).add(cabin.position))
   return
  }
  const eye=new T.Vector3(seat?.x||0,seat?1.235:1.66,seat?seat.z-.085:aisle)
  const direction=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
  const target=eye.clone().add(direction)
  if(third&&seat){
   target.set(seat.x,.97,seat.z)
   eye.set(plan.large?0:seat.x*.16,plan.large?1.58:1.27,seat.z-(plan.large?.68:.62))
  }
  camera.position.copy(eye.applyQuaternion(cabin.quaternion).add(cabin.position))
  camera.lookAt(target.applyQuaternion(cabin.quaternion).add(cabin.position))
 }
 function prompt(){
  if(driving)return 'Driver · Z exterior · J invite passenger · C view'
  const seats=row().map((s,i)=>(i+1)+' '+s.id+(busy(s)?' ×':'')).join(' · ')
  return (plan.large&&live?itinerary(v.ai)+(ticket?' · Ticket ✓ · ':' · T ₹10 ticket · '):'')+(seat?'Seat '+seat.id+' · C view':'W/S aisle')+(plan.large||v.cabin?.walk?' · Q/F sit/stand':'')+' · ← → seats'+' · '+seats+(live?' · R stop':'')+' · E exit'
 }
 function request(){
  if(v?.remoteId)return {driver:v.remoteId,seat:seat?.id||'aisle'}
 }
 function confirm(reply,sent){
  if(!sent||v?.remoteId!==sent.driver||request().seat!==sent.seat)return
  if(!reply||reply.driver!==sent.driver){
   const back=clearExit(v,blocked)
   reset()
   if(back)player.position.set(back.x,ground(back.x,back.z)+.18,back.z)
   toast('Shared ride unavailable');return
  }
  if(reply.seat===sent.seat)return
  if(reply.seat==='aisle'){seat=null;third=false;delete v.playerSeat}
  else{
   const s=plan.seats.find(q=>q.id===reply.seat)
   if(s){v.guests?.delete(s.id);choose(s)}
  }
  toast('Seat reassigned · '+reply.seat)
 }
 return {request,confirm,start,key,reset,sync,view,prompt,invite,get active(){return !!v},get riding(){return !!v&&!driving},get vehicle(){return v},
  look(dx,dy){yaw-=dx*.005;pitch=Math.max(-1,Math.min(1,pitch-dy*.004))}}
}
