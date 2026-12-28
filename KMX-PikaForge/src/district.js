import * as T from 'three'
import {nearestRoad,surfaceHeight as height} from './world-layout.js'

export function district(g){
 const {scene,world,box,sign,combat,position,car,status,route,toast}=g
 const panel=document.querySelector('#districtPanel'),hud=document.querySelector('#districtKey')
 const stop=(name,x,z)=>{
  const {road:{a,b},t}=nearestRoad(x,z)
  return {name,x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])}
 }
 const start=stop('South ATM',0,650),town=stop('Town',0,0),east=stop('East checkpoint',510,0),south=stop('South checkpoint',0,340),
 cafe=stop('Padma Cafe',520,180),home=stop('Hill Road doorstep',-325,190),hospital=stop('District Hospital',-220,-210),
 college=stop('College',850,-250),ford=stop('Flood zone',-530,0),forest=stop('Forest crossing',-3600,-1300),
 depot=world.town.bus?stop('Bus stand',world.town.bus.door.x,world.town.bus.door.z):town
 const house=world.town.placed.find(r=>['villa','traditionalHouse'].includes(r.type)&&r.door&&r.x<0)
 if(house)Object.assign(home,{x:house.door.x,z:house.door.z})
 const restaurant=world.teaShops?.find(r=>r.x>0)
 const pickup=restaurant?{name:'Tea shop',x:restaurant.x,z:restaurant.z}:cafe
 const dist=p=>Math.hypot(position().x-p.x,position().z-p.z)
 const metal=new T.MeshStandardMaterial({color:0xe6edf1,metalness:.7}),red=new T.MeshStandardMaterial({color:0xe53d35})
 function site(p){
  const group=new T.Group()
  group.position.set(p.x,height(p.x,p.z),p.z);group.rotation.y=p.yaw;scene.add(group)
  return group
 }
 for(const p of [east,south,start,hospital,forest]){
  const s=site(p),cp=p===east||p===south
  for(const side of [-1,1]){
   box(s,.13,3,.13,side*4,1.5,0,metal)
   for(const d of [-1,1])sign(s,cp?'KERALA POLICE  •  40':p.name,3.6,.64,side*4,3,d*.05,cp?'#932c28':'#126454').rotation.y=d<0?Math.PI:0
   if(cp)for(let i=-2;i<=2;i++)box(s,.26,.75,.26,side*3.5,.38,i*1.6,i%2?metal:red)
  }
 }
 const medical=new T.Group()
 box(medical,1.2,.16,.28,0,2.35,0,red)
 for(const side of [-1,1])sign(medical,'+ AMBULANCE',2.6,.45,1.025*side,1.15,0,'#aa2323').rotation.y=side*Math.PI/2
 const pool=site(ford)
 box(pool,10,.18,32,0,.08,0,new T.MeshStandardMaterial({color:0x487d88,roughness:.15,transparent:true,opacity:.73}))
 const flash=new T.HemisphereLight(0xdceaff,0x738bff,0);scene.add(flash)
 const crossing=world.fauna.wildlife.forest.player
 const jobs=[
 ['Kerala Police · Patrol',[south,east],['Inspect south post','File patrol report'],120],
 ['KSRTC · College line',[depot,cafe,college],['Board passengers','Exchange passengers','Collect fares'],0],
 ['Food delivery',[pickup,home],['Pick up meals','Hand over meals'],95],
 ['Ambulance · Traveller van',[college,hospital],['Load patient','Admit patient'],180],
 ['Monsoon rescue',[ford,hospital],['Rescue stranded family','Reach shelter'],220],
 ['Rubber tapping',[stop('Rubber grove',-1150,480),town],['Tap rubber','Sell latex'],150],
 ['Coconut harvest',[stop('Coconut grove',-740,690),cafe],['Harvest coconuts','Sell coconuts'],130],
 ['Tea plantation',[stop('Tea estate',-3900,1100),depot],['Pick tea','Deliver tea'],310],
 ['Forest Department',[forest,south],['Watch crossing from 9–38 m','Submit survey'],320],
 ['KSRTC · Town loop',[depot,south,town,depot],['Board passengers','Exchange passengers','Exchange passengers','Collect fares'],0]]
 let lastGarage='',task=null,index=0,riders=0,fare=0,vehicle=null,clock=0,cycle=140,bolt=8,watch=0,busy=false,notice='',page=0,storm=false
 const bus=()=>task===1||task===9
 const target=()=>jobs[task]?.[1][index]
 const close=()=>g.closeDialog('districtPanel')
 const reset=()=>{task=null;index=riders=fare=watch=0;vehicle=null;route(null)}
 function need(){
  const v=car()
  if(!g.outside())return 'Return outdoors'
  if(vehicle&&vehicle!==v)return 'Return to your shift vehicle'
  if(bus()&&!['bus','swift'].includes(v?.kind))return 'Drive a KSRTC bus · V to locate'
  if(task===3&&v?.kind!=='van')return 'Drive a Traveller van · V to locate'
  if(task===0&&(combat.state.wanted||status()?.fine))return 'Clear wanted level and fines'
  if(task===4&&!index&&g.weather()!=='rain')return 'Wait for rain or use T'
  if(task===2&&dist(target())>6)return 'Walk within 6 m'
  if(dist(target())>38)return 'Follow waypoint'
  if(Math.abs(v?.speed||0)>1)return 'Stop vehicle'
  if(task===8&&!index&&watch<5)return 'Watch from 9–38 m for 5 seconds'
  return ''
 }
 function restore(v){
  for(const k of status()?.garage?.['vehicle-'+v.kind]||[])if(!v.fitted?.has(k))mod(v,k)
 }
 async function service(op,i){
  const r=await g.bank('district',{op,i})
  notice=r.error||'Transaction complete'
  return !r.error
 }
 async function step(n){
  if(need())return
  if(bus()){
   vehicle=car()
   const leaving=index===0?0:Math.ceil(riders/2)
   if(index<jobs[task][1].length-1){
    riders=riders-leaving+n;fare+=n*10
   }
  }
  if(task===3&&!index)vehicle=car()
  if(index+1<jobs[task][1].length){
   index++;route(target());close();toast(target().name);return
  }
  const amount=bus()?fare:jobs[task][3]
  if(task===0?await service('patrol'):await g.addMoney(amount)){
   toast(task===0?'Patrol credited':'Shift complete · +₹'+amount);reset();close()
  }else notice='Payment failed · try again'
 }
 function mod(v,k){
  const w=v.spec.width,l=v.length
  if(k===0)v.visual.traverse(o=>{
   if(o.isMesh&&!Array.isArray(o.material)&&o.material.color&&!o.material.transparent&&o.material.color.getHSL({}).l>.13){
    o.material=o.material.clone();o.material.color.set(0x008d85)
   }
  })
  if(k===1)for(const wheel of v.wheels||[]){
   const rim=new T.Mesh(new T.CylinderGeometry(.21,.21,.34,12),metal)
   rim.rotation.z=Math.PI/2;wheel.add(rim)
  }
  if(k===2)for(const side of [-1,1])box(v.visual,.13,.13,.48,side*w*.26,.36,l*.5,metal)
  if(k===3)v.visual.position.y+=.15
  if(k===4)for(const side of [-1,1])sign(v.visual,'K L   •   0 7',Math.min(1.5,l*.6),.26,side*(w/2+.03),.82,0,'#b23429').rotation.y=side*Math.PI/2
  ;(v.fitted??=new Set()).add(k)
 }
 const line=t=>{const el=document.createElement('p');el.textContent=t;panel.append(el)}
 function button(t,fn,disabled=false){
  const b=document.createElement('button');b.textContent=t;b.disabled=disabled;panel.append(b)
  b.onclick=async()=>{
   if(busy)return
   busy=true;notice=''
   try{await fn()}catch(e){notice='Service unavailable';console.error(e)}
   finally{busy=false;if(panel.open)render()}
  }
  return b
 }
 function render(){
  panel.replaceChildren()
  button('×',close).className='close'
  const s=status(),v=car()
  line('KURUKKANMOOLA   /   DAY '+(s?.day||1)+'     •     ₹'+g.balance())
  ;['Shifts','Bank & shops','Garage & care'].forEach((t,i)=>button(t,()=>page=i).className=i===page?'selected':'tab')
  if(notice)line(notice)
  if(!s){line('Waiting for economy server');button('Reconnect',()=>g.bank('sync'));return}
  if(page===0){
   line('Police · '+(s.rank>=6?'Inspector':s.rank>=3?'Senior officer':'Constable')+' · '+s.rank+' patrols   /   ₹'+s.fine+' fines')
   if(task!==null){
    line(jobs[task][0]+' → '+target().name+' · '+Math.round(dist(target()))+' m')
    if(bus())line(riders+' aboard · ₹'+fare+' fares')
    const reason=need()
    if(reason)line(reason)
    if(bus()&&index<jobs[task][1].length-1){
     for(const n of [3,6])button(jobs[task][2][index]+' · +'+n+' at ₹10',()=>step(n),!!reason)
    }else button(jobs[task][2][index],()=>step(0),!!reason)
    button('Show route',()=>{route(target());close()})
    button('End shift',reset)
   }else jobs.forEach(([name,points],i)=>button(name+'  ›',()=>{
    task=i;route(points[0]);close();toast(points[0].name+' · Stop and press L')
   }))
  }else if(page===1){
   line('ATM cash ₹'+s.cash+'  /  Loan ₹'+s.debt+'  /  Overdue ₹'+s.due)
   if(dist(start)<38&&g.outside()){
    button('Withdraw ₹50',()=>service('withdraw'));button('Deposit ₹50',()=>service('deposit'))
   }else button('Locate South ATM',()=>{route(start);close()})
   button(s.debt?'Pay EMI ₹110':'Borrow ₹500 · 5 × ₹110',()=>service(s.debt?'emi':'loan'))
   if(s.fine)button('UPI · Pay fine ₹'+s.fine,()=>service('fine'))
   line('Each business day lasts 10 online minutes. Income and one EMI settle automatically.')
   s.shops.forEach((level,i)=>button(['Tea stall','Fruit shop'][i]+' · '+['Buy ₹350','₹65/day · Hire ₹150','Staffed · ₹145/day'][level],()=>service('shop',i),level===2))
  }else{
   line('Hospital · '+combat.state.health+' HP')
   if(dist(hospital)<38&&g.outside())button('UPI · Treatment ₹30',async()=>{if(await g.addMoney(-30)){combat.state.health=100;notice='Health restored'}},combat.state.health===100)
   else button('Locate hospital',()=>{route(hospital);close()})
   line('Mobile garage · Stop in a vehicle. Saved by vehicle model.')
   ;['Lagoon paint','Alloys','Twin exhaust','Lift suspension','KL decals'].forEach((name,k)=>button(name+' · ₹25',async()=>{
    const r=await g.bank('district',{op:'fit',model:v.kind,i:k});notice=r.error||'Saved for '+v.spec.name;if(!r.error)restore(v)
   },!v||Math.abs(v.speed)>1||v.fitted?.has(k)||(k===1&&!v.wheels?.length)))
  }
 }
 function open(tab=0){page=typeof tab==='number'?tab:0;notice='';render();g.openDialog('districtPanel')}
 hud.onclick=open
 function tick(dt){
  if(status()?.garage){
   if(lastGarage!==JSON.stringify(status().garage)){
    for(const v of world.parked)restore(v)
    lastGarage=JSON.stringify(status().garage)
   }
   if(car())restore(car())
  }
  clock+=dt;cycle-=dt
  if(cycle<=0){storm=!storm;cycle=storm?95:240;g.setWeather(storm?'rain':'sun')}
  const wet=g.weather()==='rain',v=car()
  if(task===3&&v?.kind==='van'&&(!vehicle||vehicle===v)){
   if(medical.parent!==v.visual)v.visual.add(medical)
  }else if(task!==3)medical.removeFromParent()
  pool.visible=wet;flash.intensity*=Math.exp(-dt*13)
  if(wet&&(bolt-=dt)<0){
   bolt=12+Math.random()*16;flash.intensity=3
   const [ctx,out]=g.audio()
   if(ctx&&out){
    const o=ctx.createOscillator(),a=ctx.createGain(),t=ctx.currentTime+.45
    o.frequency.setValueAtTime(96,t);o.frequency.exponentialRampToValueAtTime(29,t+1.8)
    a.gain.setValueAtTime(.5,t);a.gain.exponentialRampToValueAtTime(.001,t+2)
    o.connect(a).connect(out);o.start(t);o.stop(t+2)
   }
  }
  if(v&&wet&&dist(ford)<16)v.speed*=Math.exp(-dt*2)
  for(const p of [south,east]){
   if(dist(p)>45)p.inside=false
   if(v&&dist(p)<17&&!p.inside){
    p.inside=true
    if(Math.abs(v.speed)*3.6>40){combat.report();g.bank('district',{op:'ticket'}).then(r=>toast(r.error||'Speeding · ₹60 fine · L for UPI'))}
    else toast('Checkpoint cleared')
   }
  }
  const d=dist(forest),u=10*Math.sin(clock*.24),x=forest.x+Math.cos(forest.yaw)*u,z=forest.z-Math.sin(forest.yaw)*u
  crossing.crossing={x,z,y:height(x,z),scale:1,yaw:forest.yaw+Math.sign(Math.cos(clock*.24))*Math.PI/2,phase:clock*4,state:'out'}
  if(v&&d<9&&Math.abs(u)<5)v.speed=Math.sign(v.speed)*Math.min(1,Math.abs(v.speed))
  if(task===8&&!index)watch=d>=9&&d<=38&&(!v||Math.abs(v.speed)<1)?watch+dt:0
  hud.hidden=false
  const label='L · '+(task!==null?target().name+' · '+Math.round(dist(target()))+' m'+(dist(target())<=38?' · '+(need()||jobs[task][2][index]):''):d<60?'Elephant crossing':[south,east].some(p=>dist(p)<95)?'Police · 40 km/h':wet?'District · Monsoon':'District')
  if(hud.textContent!==label)hud.textContent=label
 }
 return {open,tick}
}
