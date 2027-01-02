import {townServices} from './town-services.js'
import {society} from './society.js'
import {societyPanel} from './society-panel.js'
import {households} from './households.js'
import * as T from 'three'
import {BAY} from './kit/kit.js'
const labels={school:'Kurukkanmoola Govt School',hospital:'Taluk Hospital',bank:'KSCB Bank',hut:'Family home',institution:'Community hall',shopHouse:'Local shop',closed:'Service centre',veg:'Vegetable market',super:'General store',petrol:'Fuel station',busStand:'Bus stand'}
const products={grocery:[4,6,7],veg:[12,13,14],super:[0,1,2],restaurant:[0,9,11],bakery:[9,2,0],tea:[10,9],stall:[8,9],hotel:[11,9]}
export function entrances(town){
 const list=[]
 for(const r of town.placed){
  if(!r.door||['villa','traditionalHouse','supermarket','teaShop','bike'].includes(r.type))continue
  const add=(kind,dx=0)=>list.push({kind,name:labels[kind]||kind[0].toUpperCase()+kind.slice(1),r,
   x:r.door.x+dx*Math.cos(r.rot),z:r.door.z-dx*Math.sin(r.rot),index:list.length})
  if(r.info?.units?.length)for(const u of r.info.units)add(u.kind,-r.info.hw+(u.i+u.n/2)*BAY)
  else add(r.service||r.type)
 }
 return list
}
export function venues({travel,saveId,world,scene,box,sign,person,p,hour,bank,goods,bag,save,page,btn,toast,route,close}){
 const all=entrances(world.town), civic=all.filter(v=>v.r.service)
 for(const v of civic){
  const g=new T.Group();scene.add(g);g.position.set(v.x,v.r.y,v.z);g.rotation.y=v.r.rot
  sign(v.name,0,3.45,.1,12,1.65,v.kind==='hospital'?'#a73342':'#105659',g)
 }
 const group=new T.Group(),actors=[],walls=[]
 let current=null,phase='',pending=false
 const pupils=['Anu','Nikhil','Maya','Ravi'].map((name,i)=>({
  name,age:9+i,home:all.filter(v=>v.kind==='hut')[i],school:civic.find(v=>v.kind==='school')
 }))
 let storage
 try{storage=globalThis.localStorage}catch{}
 const life=households(all,world.npcLife?.walkers??[],pupils,'kx-town-work-v2-'+(saveId||'guest'),storage)
 const sim=society({life,pupils,all,storage,key:'kx-town-life-v5-'+(saveId||'guest'),hour,notify:toast})
 const panel=societyPanel({sim,life,all,page,btn,toast,mark,travel})
 world.society=sim
 world.households=life
 const services=townServices({world,sim,all,sign})
 world.townServices=services
 let revision=-1
 const grid=new Map(),cell=(x,z)=>Math.floor(x/10)+','+Math.floor(z/10)
 for(const v of all){
  const key=cell(v.x,v.z)
  if(!grid.has(key))grid.set(key,[])
  grid.get(key).push(v)
 }
 function around(q){
  const out=[]
  for(const x of [-10,0,10])for(const z of [-10,0,10]){
   const bucket=grid.get(cell(q.x+x,q.z+z))
   if(bucket)out.push(...bucket)
  }
  return out
 }
 let clock=0,scan=0
 function visits(dt){
  if(!dt)return
  life.update(hour());sim.update()
  clock+=dt
  if(clock<scan)return
  scan=clock+.5
  services.update(hour())
  for(const n of world.npcLife?.walkers??[]){
   if(n.aboard)continue
   const duty=n.societyState?.care||n.workplace&&hour()>=8&&hour()<16
   if(duty&&!n.reaction&&!n.aboard&&!n.task){
    if(n.visiting){n.visiting.guest=null;n.visiting=null}
    n.onShift=true;n.active=false;n.mesh.visible=false
    continue
   }
   if(n.onShift)n.onShift=false
   if(n.visiting){
    if(clock<n.leaveAt)continue
    n.visiting.guest=null;n.visiting=null;n.asleep=false;n.mesh.visible=true;n.nextVisit=clock+80
    continue
   }
   if(current||!n.active||!n.mesh.visible||n.busy||n.task||n.reaction||n.aboard||n.asleep||clock<n.nextVisit)continue
   const q=n.mesh.position
   const v=around(q).find(a=>!a.guest&&!['hut','school'].includes(a.kind)&&Math.hypot(q.x-a.x,q.z-a.z)<3.6)
   if(!v)continue
   n.visiting=v;v.guest=n;n.leaveAt=clock+25;n.asleep=true;n.mesh.visible=false
  }
 }
 const nearest=()=>{
  let best=3.9,out
  for(const v of around(p)){
   if(['restaurant','tea'].includes(v.kind)||Math.abs(p.x-v.x)>best)continue
   const d=Math.hypot(p.x-v.x,p.z-v.z)
   if(d<best){best=d;out=v}
  }
  return out
 }
 function solid(x,y,z,w,h,d,c,block=true){
  box(x,y,z,w,h,d,c,group)
  if(block)walls.push([x,z,w/2+.28,d/2+.28])
 }
 function plaque(t,x,z,w=4){sign(t,x,2.45,z,w,.75,'#125952',group)}
 function cast(){
  const h=hour(),k=current.kind,day=h>=8&&h<16
  revision=life.version+sim.version
  phase=day?'day':'night'
  for(const a of actors)a.mesh.visible=false
  const roster=[]
  function add(role,x,z,child=false,female=false){
   const key=role+roster.length+female
   let a=actors.find(a=>a.castKey===key)
   if(!a){a=person(role,female);a.castKey=key;actors.push(a);group.add(a.mesh)}
   a.mesh.visible=true;a.mesh.position.set(x,0,z);a.mesh.rotation.y=Math.PI
   a.mesh.scale.setScalar(child?.71:1);roster.push(a)
  }
  if(k==='school'){
   if(sim.classNow()){
    add('worker',0,-4.8,false,true)
    for(let i=0;i<pupils.length;i++){
     add('student',i===4?4.8:i%2?3:-3,i===4?-2.8:i<2?-.55:2.45,true,i%2===0)
     roster.at(-1).profile=pupils[i]
    }
   }
  }else if(k==='hut'){
   const family=current.family
   const a=family&&sim.stats(family)
   if(!family||(!day&&!a.care)){
    add('resident',-3,1,false,family?!!family.parent.female:true)
    roster[0].profile=family?.parent.profile
   }
   if(a?.partner){add('resident',-1.6,1,false,!family.parent.female);roster.at(-1).profile={name:a.partner}}
   if(!sim.classNow()&&!sim.busNow())for(const child of pupils.filter(c=>c.home===current)){
    add('student',1.5+roster.length*.6,1,true,pupils.indexOf(child)%2===0);roster.at(-1).profile=child
   }
  }else if(k==='hospital'){
   add('doctor',0,-4.9,false,true)
   roster[0].profile={name:'Dr Meera'}
   const patients=life.families.filter(f=>['Admitted','Recovering'].includes(sim.stats(f).care))
   for(const [i,f] of patients.slice(0,2).entries()){
    add('resident',i===0?-2.4:2.4,-1.8,false,!!f.parent.female)
    roster.at(-1).profile=f.parent.profile
   }
  }else{
   add(k==='temple'?'priest':'worker',0,-4.9,false,day&&current.staff?!!current.staff.female:k==='hospital')
   roster[0].profile=day&&!current.staff?.societyState?.care?current.staff?.profile:null
   add('resident',k==='temple'?3:0,4,false,!!current.guest?.female)
   roster[1].profile=current.guest?.profile
  }
  current.roster=roster;current.lastGuest=current.guest
 }
 function enter(v){
  life.update(hour())
  current=v;const k=v.kind
  scene.add(group);group.position.set(-8200+(v.index%50)*20,2600,-8200+Math.floor(v.index/50)*20)
  const wood=0x885237,ivory=0xfff2d7,teal=0x226d66
  solid(0,-.1,0,12,.2,12,0xd5ccb6,false)
  solid(0,3.6,0,12,.2,12,ivory,false)
  for(const i of [-1,1]){
   if(i<0)solid(-6,1.75,0,.16,3.5,12,ivory,false)
   else{
    solid(6,1.75,-1.5,.16,3.5,9,ivory,false)
    solid(6,1.75,5.5,.16,3.5,1,ivory,false)
   }
   solid(0,1.75,6*i,12,3.5,.16,ivory,false)
   for(const z of [-3,2])solid(5.88*i,1.87,z,.06,1.45,2.4,0x9eced7,false)
   solid(i*1.1,1.35,5.85,.15,2.7,.16,wood,false)
  }
  solid(0,1.28,5.88,2,2.56,.07,teal,false)
  sign('EXIT',0,2.92,5.76,1.6,.45,'#185847',group).rotation.y=Math.PI
  plaque(v.name,0,-5.86,5)
  if(k!=='temple')solid(0,.51,-3.7,3,1.02,.8,wood)
  if(k==='school'){
   solid(0,1.6,-5.85,4.3,1.25,.06,0x19483c,false)
   for(const x of [-3,3])for(const z of [-1.5,1.5]){
    solid(x,.37,z,2,.74,.64,wood);solid(x,.21,z+.96,1.8,.42,.46,teal)
   }
  }else if(k==='hospital'||k==='hut'){
   for(const x of [-3.8,3.8]){
    solid(x,.35,-2,1.8,.7,3.3,teal);solid(x,.75,-2,1.8,.14,3.3,ivory,false)
    solid(x,.88,-3,1.24,.17,.6,0xe4eee5,false)
    plaque(k==='hospital'?(x<0?'WARD 01':'WARD 02'):'REST',x,-5.85,2.3)
    solid(x,.32,3,2.4,.64,.8,wood)
   }
  }else if(k==='bank'){
   for(const x of [-3.6,3.6]){
    solid(x,1.1,-4,1.5,2.2,1,teal);solid(x,1.4,-3.48,1,.7,.06,0xaadbe6,false)
    for(const z of [1,3])solid(x,.26,z,2.5,.52,.7,wood)
   }
  }else if(k==='temple'){
   const brass=0xd4a244, teak=0x552c1c
   solid(0,.012,1,2.2,.024,9,0x953522,false)
   for(const side of [-1,1]){
    solid(side*1.02,.03,1,.055,.014,9,brass,false)
    for(const z of [-3.4,0,3.4]){
     const x=side*3.95
     solid(x,1.73,z,.4,3.46,.4,teak)
     for(const y of [.2,3.15])solid(x,y,z,.66,.32,.66,brass,false)
    }
    const x=side*1.8
    solid(x,.55,-3,.16,1.1,.16,brass)
    for(const y of [.09,1.1])solid(x,y,-3,.58,.1,.58,brass,false)
    for(const dx of [-.2,0,.2])solid(x+dx,1.23,-3,.065,.16,.065,0xffc44b,false)
   }
   for(const z of [-3.4,0,3.4])solid(0,3.35,z,10,.28,.42,teak,false)
   solid(0,1.26,-5.78,3.2,2.52,.16,teak,false)
   solid(0,2.55,-5.6,3.6,.18,.48,brass,false)
  }else if(['church','mosque','institution','busStand'].includes(k)){
   for(const x of [-3,3])for(const z of [-1,1,3])solid(x,.25,z,3,.5,.78,wood)
  }else{
   for(const x of [-4.65,4.65]){
    solid(x,1,0,1.1,2,6,wood)
    for(let i=0;i<6;i++)for(let j=0;j<3;j++)solid(x*.86,.43+j*.62,i-2.5,.32,.44,.72,[teal,0xdb9d41,0x994238][(i+j)%3])
   }
  }
  // A connected side room. The opening is at local z=3..5.
  const wing=({hut:'Kitchen',hospital:'Consultation',school:'Library',bank:'Accounts',hotel:'Guest room',restaurant:'Kitchen',bakery:'Kitchen',tea:'Kitchen',workshop:'Tool room',church:'Meeting hall',temple:'Meeting hall',mosque:'Meeting hall',institution:'Office',busStand:'Ticket office'})[k]||'Stockroom'
  v.wing=wing
  solid(10,-.1,0,8,.2,12,0xc7b89e,false)
  solid(10,3.6,0,8,.2,12,ivory,false)
  solid(14,1.75,0,.16,3.5,12,ivory,false)
  for(const z of [-6,6])solid(10,1.75,z,8,3.5,.16,ivory,false)
  plaque(wing,10,-5.84,5)
  sign(wing,4.7,2.4,2.95,2.3,.52,'#125952',group)
  if(wing==='Kitchen'){
   solid(10,.46,-5,7,.92,1.45,wood)
   solid(10,.97,-5,7,.1,1.45,teal,false)
   for(const x of [8,9])solid(x,1.05,-5,.65,.08,.65,0x282b30,false)
   solid(12,1.08,-5,1.4,.15,.8,0x94c5cd,false)
   solid(10,.39,0,2.5,.78,1.3,wood)
   for(const z of [-1.2,1.2])solid(10,.23,z,2,.46,.52,teal)
  }else if(['Library','Stockroom','Tool room'].includes(wing)){
   for(const x of [7.1,12.9]){
    solid(x,1.1,-1,.8,2.2,7,wood)
    for(let j=0;j<3;j++)for(let i=0;i<7;i++)
     solid(x+(x<10?.47:-.47),.38+j*.72,i-4,.3,.55,.8,[teal,0xa1523d,0xd2ad56][(j+i)%3])
   }
   solid(10,.38,-2,1.9,.76,1.25,wood)
  }else{
   solid(10,.4,-1.8,3,.8,1.1,wood)
   for(const z of [-3,-.6])solid(10,.25,z,.85,.5,.78,teal)
   if(['Guest room','Consultation'].includes(wing)){
    solid(12.7,.35,2,1.65,.7,3.2,teal);solid(12.7,.76,2,1.65,.14,3.2,ivory,false)
   }
  }
  if(k==='hut'&&v.family){
   const items=sim.stats(v.family).items
   if(items.includes('Sofa')){
    solid(-4.98,.4,1,1,.8,2.1,teal);solid(-5.44,.89,1,.18,.4,2.1,teal,false)
   }
   if(items.includes('Bookshelf')){
    solid(5.32,1.05,-4.4,.72,2.1,2,wood)
    for(let j=0;j<3;j++)solid(4.94,.4+j*.62,-4.4,.16,.43,1.72,[teal,ivory,0xce7024][j],false)
   }
   if(items.includes('Dining table'))solid(8,.4,2.15,1.6,.8,1.2,wood)
  }
  cast();p.set(group.position.x,2600.18,group.position.z+4.7)
 }
 function exit(){
  scene.remove(group)
  for(const m of [...group.children]){
   if(actors.some(a=>a.mesh===m))continue
   if(m.material?.map){m.material.map.dispose();m.material.dispose();m.geometry.dispose()}
   group.remove(m)
  }
  walls.length=0;current.roster=[];current=null
 }
 function blocked(x,z){
  x-=group.position.x;z-=group.position.z
  return x< -5.56||x>13.56||(Math.abs(x-6)<.4&&Math.abs(z-4)>.64)||Math.abs(z)>5.56||walls.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
 }
 function tick(dt,t){
  if(!dt)return
  if(revision!==life.version+sim.version||current.lastGuest!==current.guest||(hour()>=8&&hour()<16)!==(phase==='day'))cast()
  current.roster.forEach((a,i)=>{
   const walk=i===1&&!['school','hut','hospital'].includes(current.kind)
   if(walk){
    const z=1+3.42*Math.cos(t*.32)
    a.mesh.rotation.y=z<a.mesh.position.z?Math.PI:0
    a.mesh.position.z=z
   }
   a.animate(walk?.75:0,t)
  })
 }
 function mark(v){route(v);close();toast(v.name+' marked on map')}
 function jobs(){
  page('Local hiring','Applications are matched by distance. Some shops hire automatically at noon.')
  for(const v of life.sites.filter(v=>v.candidate||v.staff)){
   const n=v.candidate||v.staff
   btn(v.name+' · '+n.profile.name+' · '+(v.staff?'Working 8–4':'Applicant'),()=>mark(v))
  }
  btn('Back to directory',directory)
 }
 function family(f){
  const a=f.parent.profile
  page(a.name+' · Household',a.job+' · '+life.activity(f.parent,hour()))
  btn('Family and finances',()=>panel.family(f))
  if(f.child)btn(f.child.name+' · Age '+f.child.age+' · '+sim.school(),()=>mark(f.child.school||f.home))
  btn('Find home',()=>mark(f.home))
  if(f.parent.workplace||f.parent.application)btn('Find workplace or interview',()=>mark(f.parent.workplace||f.parent.application))
  btn('Back to directory',directory)
 }
 function directory(){
  life.update(hour());sim.update()
  page('Town directory','Choose a destination')
  btn('Town life · Day '+sim.state.day+' · '+sim.event(),panel.main)
  btn('Applications and shifts',jobs)
  btn('Households',()=>{
   page('Households','Select a resident to see the family schedule')
   for(const f of life.families)btn(f.parent.profile.name+' · '+(f.child?'Parent of '+f.child.name:f.parent.profile.job),()=>family(f))
   btn('Back to directory',directory)
  })
  for(const v of civic)btn(v.name,()=>{route(v);close();toast(v.name+' marked on map')})
 }
 function service(){
  const v=current,k=v.kind
  if(k==='bank')return bank('sync').then(r=>{
   if(current===v){page(v.name,r.error||'Verified wallet balance ₹'+r.balance);btn('Town life · Household banking',panel.main)}
  })
  page(v.name,({school:phase==='day'?'Class in session · 8 am to 4 pm':'School is closed for the day',hospital:'Outpatient registration',hut:'Family residence'})[k]||'Visitor desk')
  if(k==='hospital')btn('Ambulances and admissions',panel.hospital)
  if(k==='school')btn('School timetable · '+sim.school(),panel.school)
  if(v.owner)btn('Owner · '+v.owner.parent.profile.name,()=>panel.business(v))
  if(v.family)btn('Meet household',()=>family(v.family))
  if(v.candidate){
   const n=v.candidate
   const f=life.families.find(f=>f.parent===n)
   if(f)btn('Interview '+n.profile.name,()=>panel.work(f))
   else btn('Hire '+n.profile.name+' · 8 am to 4 pm',()=>{
    if(current!==v||v.candidate!==n||!life.hire(n,v))return toast('Position already filled')
    cast();service()
   })
  }
  if(v.staff)btn(v.staff.profile.name+' · '+life.activity(v.staff,hour()),()=>page(v.name,v.staff.profile.job+' · 8 am to 4 pm'))
  if(k==='school'&&sim.classNow())btn('Class register',()=>page('Students',pupils.map(a=>a.name+' ('+a.age+')').join(' · ')))
  if(v.guest?.profile)btn('Meet '+v.guest.profile.name,()=>page(v.guest?.profile?.name||'Visitor',v.guest?.profile?.job||'Already left'))
  if(k==='hospital')btn('Join outpatient queue',()=>{v.ticket??=1;page('Registration','Your token is '+v.ticket)})
  for(const i of products[k]||[])btn(goods[i][0]+' · ₹'+goods[i][1],async()=>{
   if(pending)return
   if(sim.event()==='Power cut')return toast('Billing paused during power cut')
   if(v.owner&&sim.trading(v).stock<1)return toast('Out of stock')
   pending=true
   try{
    const cart=goods.map((_,j)=>Number(i===j))
    const r=await bank('checkout',{store:0,cart})
    if(r.error)return toast(r.error)
    if(v.owner){sim.sale(v,1,goods[i][1]);sim.save()}
    const name=goods[i][0];bag[name]=(bag[name]||0)+1;save();toast(name+' added to inventory')
   }finally{pending=false}
  })
  btn('Town directory',directory)
 }
 return {get room(){return current&&p.x-group.position.x>6?current.wing:current?.name},visits,nearest,enter,exit,blocked,tick,service,directory,get active(){return current},get atExit(){return p.z-group.position.z>3.8&&Math.abs(p.x-group.position.x)<1.6}}
}
