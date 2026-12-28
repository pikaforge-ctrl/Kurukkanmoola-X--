import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {lookup,tune} from './src/pf-fleet.js'
const routes=JSON.parse(readFileSync(new URL('./pf-routes.json',import.meta.url)))
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:0))
const within=({x,z})=>x>4100&&x<5500&&z>1350&&z<2750
export function raceDesk(now=Date.now){
 const leases=new Map(),heats=new Map(),results=new Map()
 function clean(){
  for(const [id,l] of leases)if(now()-l.t>1800000)leases.delete(id)
  for(const map of [heats,results])for(const [k,q] of map)if(now()-q.slot>1800000)map.delete(k)
 }
 function request(q,player){
  clean()
  let id=String(q.id),l=leases.get(id)
  if(!player)return {error:'Join the game before renting.'}
  if(q.op==='rent'){
   if(!within(player)||!Object.hasOwn(lookup,q.kind))return {error:'Enter KMX to collect a vehicle.'}
   if(l&&l.token!==q.token&&now()-l.t<20000)return {error:'This driver already has an active rental.'}
   const token=randomUUID()
   leases.set(id,{token,serial:randomUUID(),kind:q.kind,config:tune(lookup[q.kind],q.config),t:now(),pass:false})
   return {token}
  }
  if(!l||l.token!==q.token)return {error:'Rental expired. Collect a vehicle at KMX.'}
  l.t=now()
  if(q.op==='permit'){
   if(![1,4,5].includes(lookup[l.kind].cat)||Math.hypot(player.x-4100,player.z-1500)>42)return {error:'Stop an enduro, rally car or 4×4 at the main gate.'}
   l.pass=true;return {ok:true}
  }
  if(q.op==='join'){
   if(!Number.isInteger(q.event)||!routes[q.event]||!within(player))return {error:'Invalid event'}
   const ticket=randomUUID(),slot=Math.ceil((now()+4000)/30000)*30000
   heats.set(ticket,{id,serial:l.serial,slot,event:q.event,index:0,last:slot})
   return {ticket,slot,time:now()}
  }
  if(q.op==='split'){
   let h=heats.get(q.ticket)
   if(!h||h.id!==id||h.serial!==l.serial||h.index+1!==q.index||now()<h.slot)return {error:'Invalid race checkpoint'}
   const r=routes[h.event],point=r[q.index]
   if(!point||!Number.isFinite(q.x)||!Number.isFinite(q.z)||Math.hypot(point[0]-q.x,point[1]-q.z)>14.1)return {error:'Off course'}
   const [sx,sz]=r[0]
   if(Math.hypot(q.x-sx,q.z-sz)>(now()-h.slot)*.001*lookup[l.kind].max*1.35+18||now()-h.slot<((q.index-1)*21-15)*1000/(lookup[l.kind].max*1.35))return {error:'Invalid race pace'}
   h.index++;h.last=now()
   if(h.index===r.length-1){
    const key=h.slot+'/'+h.event,record=results.get(key)||{slot:h.slot,order:[]}
    if(record.order.includes(id))return {error:'Finish already recorded'}
    record.order.push(id);results.set(key,record);heats.delete(q.ticket)
    l.result={time:h.last-h.slot,place:record.order.length,slot:h.slot,event:h.event}
    return l.result
   }
   return {ok:true}
  }
  return {error:'Unknown rental action'}
 }
 function packet(id,v){
  let l=leases.get(String(id))
  if(!l||l.token!==v.token||l.kind!==v.kind||now()-l.t>1800000||!l.pass&&!within(v))return null
  l.t=now()
  const o={kind:l.kind,serial:l.serial,config:l.config,result:l.result}
  for(let [key,lo,hi] of [['x',-6000,6000],['z',-4150,4150],['y',-100,2000],['yaw',-1e7,1e7],['speed',-12,130],['steer',-.7,.7],['rpm',0,20000],['gear',1,6],['lights',0,3],['indicator',0,3],['spin',-1e9,1e9],['lean',-1.6,1.6],['mud',0,1],['damage',0,1],['pitch',-1,1]])o[key]=clamp(v[key],lo,hi)
  o.compression=Array.from({length:4},(_,i)=>clamp(v.compression?.[i],-.45,.45));o.braking=!!v.braking;o.puncture=!!v.puncture
  return o
 }
 return {request,packet}
}
