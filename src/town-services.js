// Assign temporary journeys to vehicles already following the traffic graph.
export function townServices({world,sim,all,sign}){
 const fleet=world.traffic||[],points=world.town.serviceStops||[]
 const school=all.find(v=>v.kind==='school'),clinic=all.find(v=>v.kind==='hospital')
 const active=new Map(),badges=new WeakMap()
 function nearest(p){
  let best=Infinity,result
  for(const s of points){
   const d=Math.hypot(s.x-p.x,s.z-p.z)
   if(d<best){best=d;result=s}
  }
  return result
 }
 function end(kind){
  const item=active.get(kind)
  if(!item)return
  const {v,line,destination}=item
  if(v.ai.service===kind){
   v.ai.line=line;v.ai.destination=destination;v.ai.next=null
   delete v.ai.service;delete v.ai.passengerCount
   const badge=badges.get(v)
   if(badge)badge.visible=false
  }
  active.delete(kind)
 }
 function assign(kind,from,to,vehicleKinds,count){
  const item=active.get(kind)
  if(item&&(!item.v.ai.active||item.from!==from||item.to!==to))end(kind)
  if(!from||!to||!points.length||active.has(kind))return
  const v=fleet.filter(o=>o.ai?.active&&!o.ai.service&&vehicleKinds.includes(o.kind)&&!o.cabinOpen&&!o.riders?.size)
   .sort((a,b)=>Math.hypot(a.mesh.position.x-from.x,a.mesh.position.z-from.z)-Math.hypot(b.mesh.position.x-from.x,b.mesh.position.z-from.z))[0]
  if(!v)return
  active.set(kind,{from,to,v,line:v.ai.line,destination:v.ai.destination})
  const first=nearest(from),last=nearest(to)
  v.ai.line={code:kind,path:first===last?[first]:[first,last],names:new Map([[first,'Pickup'],[last,to.name]])}
  v.ai.destination=0;v.ai.next=null;v.ai.service=kind;v.ai.passengerCount=count
  if(!badges.has(v)){
   const m=sign(kind,0,kind==='School bus'?3.1:2.45,-v.length*.5-.04,1.94,.44,kind==='School bus'?'#b35406':'#af2438',v.mesh)
   m.rotation.y=Math.PI;badges.set(v,m)
  }
  badges.get(v).visible=true
 }
 function update(hour){
  const family=world.households?.families.find(f=>f.children?.length)
  if(sim.busNow()&&family&&school){
   const am=hour<12
   assign('School bus',am?family.home:school,am?school:family.home,['private','swift','bus','ksrtc'],world.households.families.reduce((a,f)=>a+f.children.length,0))
  }else end('School bus')
  const patient=world.households?.families.find(f=>sim.stats(f).care==='Ambulance dispatched')
  if(patient&&clinic)assign('Ambulance',patient.home,clinic,['van'],1)
  else end('Ambulance')
 }
 return {update,active}
}
