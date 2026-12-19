import * as T from 'three'
import {goods,types} from './catalog.js'
export {goods}
const names=['Dairy','Staples','Snacks','Fruit']
const total=b=>b.reduce((s,q,i)=>s+q*goods[i][1],0)
export function retail({world,scene,person,p,balance,bank,deeds,toast,open,close,net,id,job,route,camera}){
 const markets=world.town.placed.filter(r=>r.type==='supermarket')
 const doors=markets.map((r,i)=>({x:r.x+29*Math.sin(r.rot),z:r.z+29*Math.cos(r.rot),name:'Supermarket & Estates',i}))
 const room=new T.Group(),Y=2600
 scene.add(room);room.visible=false
 const dark=0x192831,blue=0x05788c,cream=0xfff4dc
 const cube=new T.BoxGeometry(),mats=new Map()
 function box(x,y,z,w,h,d,c,parent=room,geo=cube){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}))
  const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
 }
 function sign(text,x,y,z,w,h,bg='#006460',parent=room){
  const c=document.createElement('canvas');c.width=768;c.height=192
  const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,768,192);g.fillStyle='#fff7d7';g.font='bold 108px Arial';g.textAlign='center';g.fillText(text,384,133,715)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));parent.add(m);m.position.set(x,y,z);return m
 }
 doors.forEach((d,i)=>{
  const g=new T.Group();scene.add(g);g.position.set(d.x,markets[i].y,d.z);g.rotation.y=markets[i].rot
  sign('MARKET  /  ESTATES    [E]',0,3,0,6,.82,'#085552',g)
  for(const x of [-2,2])box(x,1.3,0,.12,2.6,.12,blue,g)
 })
 box(0,-.1,0,22,.2,20,0xd7dad4);box(0,5,0,22,.2,20,dark)
 for(const s of [-1,1]){box(11*s,2.5,0,.15,5,20,cream);box(0,2.5,10*s,22,5,.15,s<0?0xaac332:cream)}
 sign('KURU    /    family shopping',0,2.7,-9.88,11,1.45)
 sign('EXIT',0,2,9.88,2,.6).rotation.y=Math.PI
 const lamp=new T.CylinderGeometry(.16,.45,.36,16),ball=new T.SphereGeometry(.5,10,8)
 for(const x of [-8,-4,0,4,8]){
  box(x,4.65,0,.09,.09,20,0xbc3922)
  for(const z of [-6,0,6]){
   box(x,4.3,z,.035,.8,.035,dark);box(x,3.95,z,1,1,1,dark,room,lamp)
   box(x,3.76,z,.72,.06,.72,cream).material=new T.MeshBasicMaterial({color:0xffde88})
  }
 }
 room.add(new T.HemisphereLight(0xfffafa,0xffe1bc,1.65))
 const racks=[-7.5,-2.5,2.5,7.5],colors=[0x419ade,0xf9daa0,0xf65232,0x78ad38]
 racks.forEach((x,i)=>{
  sign('0'+(i+1)+'   '+names[i],x,2.65,2,2.45,.57)
  sign('BIG SALE',x,3.3,-5,1.8,.65,'#bf2941')
  box(x,1,-1,.14,2,6,dark)
  for(let k=0;k<4;k++){
   const y=.16+k*.46,j=i*4+k
   box(x,y,-1,1.54,.09,6,blue)
   sign(goods[j][0]+'   ₹'+goods[j][1],x,y+.21,2.02,1.46,.32,'#243746')
   const packs=new T.InstancedMesh(i===3?ball:cube,new T.MeshStandardMaterial({color:colors[(i+k)%4]}),40)
   for(let n=0;n<40;n++){
    const m=new T.Matrix4().makeScale(.39,.34,.255);m.setPosition(x+(n<20?.42:-.42),y+.22,-3.84+n%20*.296);packs.setMatrixAt(n,m)
   }
   room.add(packs)
  }
 })
 function actor(x,z,role,angle=Math.PI){
  const a=person(role,false);room.add(a.mesh);a.mesh.position.set(x,0,z);a.mesh.rotation.y=angle;return a
 }
 const clerk=actor(4,4.45,'worker'),buyer=actor(4,6.65,'resident',0),agent=actor(-7,4.4,'traveller'),shopper=actor(.3,0,'resident')
 for(const x of [4,-7]){
  box(x,.51,5.5,4,1,1,cream);box(x,1.04,5.5,4.1,.09,1.1,x>0?blue:0x935634)
  box(x+1,1.32,5.5,.7,.46,.12,dark)
  sign(x>0?'BILLING   /   JOBS':'REAL ESTATE',x,2.65,5.55,4,.65,x>0?'#056375':'#85462c')
 }
 box(-7,1.6,3.3,7,3.2,.15,0x305153)
 for(const x of [-10.5,-3.5])box(x,1.6,6,.12,3.2,5.5,0xb99364)
 box(-7,3.25,6,7,.15,5.5,0x305153)
 const d=document.createElement('dialog');d.id='market';document.body.append(d)
 d.style.cssText='width:min(440px,94vw);max-height:82vh;overflow:auto;background:#102e32;color:ivory;border:1px solid #65978a;border-radius:18px;padding:22px'
 let home,shift='',hours=0,order=0,pending=false,serial=0,store,cart=goods.map(()=>0)
 const saveKey='kuru-purchases-v1',bag=JSON.parse(localStorage.getItem(saveKey)||'{}')
 function save(){localStorage.setItem(saveKey,JSON.stringify(bag))}
 function btn(text,fn){
  const b=document.createElement('button');b.style.cssText='display:block;width:100%;margin:7px 0;padding:11px;color:white;background:#21605e;border-radius:8px';b.textContent=text;b.onclick=fn;d.append(b)
 }
 function page(title,info=''){
  d.replaceChildren();const h=document.createElement('h2');h.textContent=title;d.append(h)
  d.append('Wallet ₹'+balance()+'   •   Basket ₹'+total(cart)+'   '+info)
  btn('Back to floor',()=>close(d.id));open(d.id)
 }
 function shelf(i){
  page(names[i],'· MRP per unit')
  for(let j=i*4;j<i*4+4;j++){
   btn('+  '+goods[j][0]+'  ₹'+goods[j][1]+'   × '+cart[j],()=>{if(cart[j]<99)cart[j]++;shelf(i)})
   if(cart[j])btn('Remove one '+goods[j][0],()=>{cart[j]--;shelf(i)})
  }
 }

 const listings=world.town.placed.filter(r=>types[r.type]).flatMap(r=>{
  const [name,price]=types[r.type],loc=Math.round(r.x)+', '+Math.round(r.z)
  const item={name,price,loc,point:r.door}
  return r.type==='shopHouse'?[item,{...item,name:'Apartment',price:260000}]:[item]
 })
 async function office(){
  const result=await bank('sync');if(result.error)return page(result.error)
  page('Maya • Real Estate','Choose a property')
  for(const type of new Set(listings.map(l=>l.name)))btn(type,()=>list(type))
  btn('My properties',()=>list('Owned'))
 }
 function list(type){
  page(type)
  for(const l of listings){
   const key=l.name+' '+l.loc
   const title=deeds()[key],mine=title&&title!=='sold'
   if(type==='Owned'?!mine:l.name!==type)continue
   btn(key+' · '+(mine?'Owned':title?'Sold':'₹'+l.price.toLocaleString('en-IN')),()=>{
    page(key,mine&&l.name==='Supermarket'?'Sales ₹'+title.sales+' · Payroll ₹'+title.wages:'')
    btn('Mark on map',()=>{route({...l.point,name:key});close(d.id)})
    if(!title)btn('Confirm purchase ₹'+l.price,async()=>{
     page('Registering purchase…');const r=await bank('buy',{key});if(r.error)page(r.error);else list('Owned')
    })
   })
  }
 }
 function rpc(action,extra={}){return net('/api/billing',{method:'POST',body:JSON.stringify({action,id:id(),store,...extra})})}
 async function checkout(){
  if(!total(cart))return
  const basket=cart.slice();page('Processing payment…')
  const r=await bank('checkout',{store,cart:basket});if(r.error)return page(r.error)
  basket.forEach((q,i)=>{if(q)bag[goods[i][0]]=(bag[goods[i][0]]||0)+q})
  save();cart.fill(0);inventory()
 }
 function inventory(){
  page('My groceries')
  goods.forEach(([n])=>{if(bag[n])d.append(document.createElement('br'),n+' × '+bag[n])})
 }
 function voice(){close(d.id);document.querySelector('#micMenu').click()}
 function talk(){
  const j=order%goods.length,line='I need '+goods[j][0]+'. Which aisle?'
  page('Customer • '+line)
  if(window.speechSynthesis)btn('Hear customer',()=>speechSynthesis.speak(new SpeechSynthesisUtterance(line)))
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
  function answer(i){if(i===Math.floor(j/4)){order++;page('Thank you!')}else page('Please try again')}
  if(Speech)btn('Speak aisle name',()=>{const mic=new Speech();mic.lang='en-IN';mic.onresult=e=>answer(names.findIndex(n=>e.results[0][0].transcript.toLowerCase().includes(n.toLowerCase())));mic.start()})
  names.forEach((n,i)=>btn(n,()=>answer(i)));btn('Player voice chat',voice)
 }
 function counter(){
  page('Checkout',shift?'· '+shift+' · '+Math.floor(hours*60)+' min':'· ₹50 per game hour')
  cart.forEach((q,i)=>{if(q)d.append(document.createElement('br'),goods[i][0]+' × '+q+'   ₹'+q*goods[i][1])})
  if(total(cart)){
   btn('Pay NPC ₹'+total(cart),checkout)
   btn('Request player cashier',async()=>{
    const token=++serial
    pending=true;page('Waiting for cashier','Up to 30 seconds')
    const ticket=await rpc('send',{cart})
    for(let i=0;i<30&&ticket?.key&&token===serial&&d.open;i++){
     await new Promise(r=>setTimeout(r,1000))
     const result=await rpc('status',{key:ticket.key})
     if(token!==serial||!d.open)return
     if(result?.done){pending=false;return checkout()}
    }
    if(token===serial&&d.open){pending=false;page('No cashier available','Use NPC checkout')}
   })
  }
  btn('My groceries',inventory)
  if(!shift)for(const role of ['Billing','Sales'])btn('Start '+role+' · rotate every 8 h',async()=>{
   if(job())return page('Clock out of your other job first')
   page('Clocking in…')
   const r=await bank('start',{store,role});if(r.error)return page(r.error)
   shift=role;hours=0;close(d.id)
  })
  if(shift)btn('Clock out',()=>{bank('stop',{store});shift='';counter()})
  if(shift==='Billing'){
   const a=order%16,b=(order+5)%16
   btn('Bill NPC • '+goods[a][0]+' + '+goods[b][0]+' ₹'+(goods[a][1]+goods[b][1]),async()=>{page('Billing…');const r=await bank('npc',{store,item:a});if(r.error)return page(r.error);order++;buyer.mesh.position.z=9;page('NPC paid ₹'+(goods[a][1]+goods[b][1]))})
   btn('Player queue',async()=>{
    const t=await rpc('next');if(!d.open)return
    if(!t?.cart)return page('No customers waiting')
    page('Player order',t.cart.map((q,i)=>q?goods[i][0]+' × '+q:'').filter(Boolean).join(', '))
    btn('Bill ₹'+total(t.cart),async()=>{const r=await rpc('bill',{key:t.key});if(d.open)page(r?.done?'Bill sent':'Order expired')})
   })
  }
  btn('Player voice chat',voice)
 }
 d.onclose=()=>{serial++;pending=false}
 const dist=(x,z)=>Math.hypot(p.x-x,p.z-z)
 const door=()=>doors.find(d=>dist(d.x,d.z)<4)
 const X=()=>p.x-room.position.x,Z=()=>p.z-room.position.z
 function context(){
  const x=X(),z=Z()
  if(Math.hypot(x,z-9.5)<1.9)return ['Exit',exit]
  if(x<-3.5&&z>3)return ['Real estate office',office]
  if(Math.abs(x-4)<3&&Math.abs(z-5.5)<2.6)return ['Checkout / Jobs',counter]
  if(shift==='Sales'&&Math.hypot(x-.3,z)<2)return ['Help shopper',talk]
  const i=racks.findIndex(a=>Math.abs(x-a)<2.45)
  if(i>=0&&z>-5.4&&z<3.25)return [names[i],()=>shelf(i)]
 }
 function exit(){
  if(!home)return
  if(shift)bank('stop',{store});p.copy(home);home=null;room.visible=false;world.interiors.state.active=false;camera(false);shift='';cart.fill(0);serial++
 }
 return {exit,get active(){return !!home},get role(){return shift},
  navigate(){if(doors.length){route(doors[0]);toast('Market & Estates marked on map')}},
  blocked(x,z){
   x-=room.position.x;z-=room.position.z
   return Math.abs(x)>10.55||Math.abs(z)>9.55||racks.some(a=>Math.abs(x-a)<1.1&&Math.abs(z+1)<3.34)||
    [4,-7].some(a=>Math.abs(x-a)<2.35&&Math.abs(z-5.5)<.9)||x< -3.15&&(Math.abs(z-3.3)<.4||Math.abs(x+3.5)<.4&&z>3&&z<9)
  },
  prompt(){return home?'[E] '+(context()?.[0]||'Browse aisles · Jobs right · Estates left')+' · ₹'+total(cart)+(shift?' · '+shift:''):door()?'[E] Supermarket & Estates':''},
  use(){
   if(home){context()?.[1]();return true}
   const a=door();if(!a)return false
   store=a.i;home=p.clone();room.position.set(-5400+store*50,Y,-3800);room.visible=true
   world.interiors.state.active=true;p.set(room.position.x,Y+.18,room.position.z+7.45);camera(true);return true
  },
  tick(dt,t){
   if(!home)return
   clerk.mesh.visible=shift!=='Billing'
   buyer.mesh.position.z=Math.max(6.65,buyer.mesh.position.z-dt)
   for(const a of [clerk,buyer,agent,shopper])a.animate(0,t)
   if(!shift)return
   const old=Math.floor(hours);hours+=dt*.004
   if(Math.floor(hours)>old){bank('wage',{store}).then(r=>{if(r.error){shift='';toast(r.error)}else toast('Hourly wage +₹50')})}
   if(hours>=8){hours-=8;shift=shift==='Billing'?'Sales':'Billing';toast('Shift changed to '+shift)}
  }}
}
