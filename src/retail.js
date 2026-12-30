import {venues} from './venues.js'
import {furnish} from './homes.js'
import * as T from 'three'
import {goods,types,plan} from './catalog.js'
export {goods}
const icons=Array.from('🥛🥣🧈🧀🍚🌾🫘🧂🍟🍪🍵☕🍎🍊🥭🍈')
const names=['Dairy','Staples','Snacks','Fruit']
const total=b=>b.reduce((s,q,i)=>s+q*goods[i][1],0)
export function retail({travel,saveId,hour=()=>12,say=()=>{},status=()=>({agent:false,resale:[],reps:{},code:""}),track=()=>{},world,scene,person,p,balance,bank,deeds,toast,open,close,net,id,job,route,camera}){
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
  const b=document.createElement('button');b.style.cssText='display:block;width:100%;margin:7px 0;padding:11px;color:white;background:#21605e;border-radius:8px';b.textContent=text;b.onclick=fn;d.append(b);return b
 }
 function page(title,info=''){
  d.replaceChildren();const h=document.createElement('h2');h.textContent=title;d.append(h)
  d.append('Wallet ₹'+balance()+'   •   Basket ₹'+total(cart)+'   '+info)
  btn(home?'Back to floor':'Close',()=>close(d.id));open(d.id)
 }
 function shelf(i){
  page(names[i],'· MRP per unit')
  for(let j=i*4;j<i*4+4;j++){
   const product=btn('+  '+goods[j][0]+'  ₹'+goods[j][1]+'   × '+cart[j],()=>{if(cart[j]<99)cart[j]++;shelf(i)})
   product.className='product';product.datasetIcon=icons[j];product.setAttribute?.('data-icon',icons[j])
   if(cart[j])btn('Remove one '+goods[j][0],()=>{cart[j]--;shelf(i)})
  }
 }

 const listings=world.town.placed.filter(r=>types[r.type]).flatMap(r=>{
  const [name,price]=types[r.type],loc=Math.round(r.x)+', '+Math.round(r.z)
  const item={name,price,loc,point:r.door,...(name==="House"?plan(loc):{})}
  return r.type==='shopHouse'?[item,{...item,name:'Apartment',price:260000}]:[item]
 })

 for(let i=1;i<=16;i++)listings.push({name:'Land',loc:i*50+', -600',price:100000+i*5000,point:{x:i*50,z:-600}})
 const houses=listings.filter(l=>l.name==='House')
 const nearby=()=>houses.find(l=>dist(l.point.x,l.point.z)<3.6)
 let unit=null,flat=null,blocks=[]
 async function act(action,key,extra={}){
  page('Updating…')
  const r=await bank(action,{key,...extra})
  if(r.error)return page(r.error)
  if(action==='invite')return page('Viewing approved • 5 minutes')
  office()
 }
 async function office(){
  const result=await bank('sync');if(result.error)return page(result.error)
  page('Maya • Real Estate','Visitor ID '+status().code)
  btn(status().agent?'End agent shift':'Work as agent · ₹40/h + 45%',()=>job()&&!status().agent?page('Finish your job first'):act(status().agent?'leave':'agent'))
  btn('Player resales',()=>list('Resales'))
  btn('Represented listings',()=>list('Tours'))
  for(const type of new Set(listings.map(l=>l.name)))btn(type,()=>list(type))
  btn('My properties',()=>list('Owned'))
 }
 function list(type){
  page(type)
  for(const l of listings){
   const key=l.name+' '+l.loc
   const title=deeds()[key],mine=title&&title!=='sold'
   const sale=status().resale.includes(key),rep=status().reps[key]
   if(type==='Owned'?!mine:type==='Resales'?!sale:type==='Tours'?!rep:l.name!==type)continue
   btn(key+(l.sq?' · '+l.style+' '+l.sq+' ft²':'')+' · '+(mine?(title.shared?'Shared':'Owned'):title&&!sale?'Sold':'₹'+l.price.toLocaleString('en-IN')),()=>{
    page(key,mine&&l.name==='Supermarket'?'Sales ₹'+title.sales+' · Payroll ₹'+title.wages:'')
    if(l.sq)d.append(document.createElement('p'),l.style+' · '+l.sq+' sq ft × ₹300')
    d.append(document.createElement('br'),'Price ₹'+l.price+' · '+(rep?'Agent assigned: '+rep:'No agent'))
    if(mine&&!title.shared)btn(sale?'Withdraw listing':'List with agent · receive ₹'+l.price*55/100,()=>act(sale?'cancel':'list',key))
    if(!mine&&(!title||sale)&&status().agent&&!rep)btn('Represent · earn ₹'+l.price*45/100,()=>act('represent',key))
    if(rep==='You'&&l.sq)d.append(' · Press E inside to invite a guest')
    btn('Mark on map',()=>{route({...l.point,name:key});close(d.id)})
    if(!mine&&(!title||sale&&rep)&&rep!=='You')btn('Confirm purchase ₹'+l.price,async()=>{
     page('Registering purchase…');const r=await bank('buy',{key});if(r.error)page(r.error);else list('Owned')
    })
   }).className='property'
  }
 }
 function rpc(action,extra={}){return net('/api/billing',{method:'POST',body:JSON.stringify({action,id:id(),store,...extra})})}
 async function checkout(){
  if(!total(cart))return
  const basket=cart.slice();page('Processing payment…')
  const r=await bank('checkout',{store,cart:basket});if(r.error)return page(r.error)
  basket.forEach((q,i)=>{if(q)bag[goods[i][0]]=(bag[goods[i][0]]||0)+q})
  save();cart.fill(0);inventory()
  if(total(basket)===100)say('receipt')
 }
 const places=venues({travel,saveId,world,scene,box,sign,person,p,hour,bank,goods,bag,save,page,btn,toast,route,close:()=>close(d.id)})
 function inventory(){
  page('My groceries')
  if(!home)btn('Town directory',places.directory)
  const grid=document.createElement('section');grid.replaceChildren();grid.className='tiles';d.append(grid)
  goods.forEach(([n],i)=>{if(bag[n]){
   const card=document.createElement('div');card.textContent=icons[i]+'\n'+n+' × '+bag[n];grid.append(card)
  }})
  for(const [n,count] of Object.entries(bag))if(count&&!goods.some(([key])=>key===n)){const card=document.createElement('div');card.textContent=n+' × '+count;grid.append(card)}
  if(!grid.childElementCount)grid.textContent='Your bag is empty.'
 }
 function voice(){close(d.id);document.querySelector('#micMenu').click()}
 function talk(){
  const j=order%goods.length,line='I need '+goods[j][0]+'. Which aisle?'
  shopper.visual?.speak?.(3);page('Customer • '+line)
  if(window.speechSynthesis)btn('Hear customer',()=>speechSynthesis.speak(new SpeechSynthesisUtterance(line)))
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
  function answer(i){if(i===Math.floor(j/4)){order++;page('Thank you!')}else page('Please try again')}
  if(Speech)btn('Speak aisle name',()=>{const mic=new Speech();mic.lang='en-IN';mic.onresult=e=>answer(names.findIndex(n=>e.results[0][0].transcript.toLowerCase().includes(n.toLowerCase())));mic.start()})
  names.forEach((n,i)=>btn(n,()=>answer(i)));btn('Player voice chat',voice)
 }
 function counter(){
  clerk.visual?.speak?.(3);say('counter')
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
 function build(l){
  flat=new T.Group();scene.add(flat);flat.position.set(-6000+houses.indexOf(l)%50*30,Y,-6000+Math.floor(houses.indexOf(l)/50)*30)
  const A=l.w/2,B=l.d/2,C=A*.37,F=l.i%2?-1:1
  const wood=0x814729,oak=0xc68b56,linen=0xfff5de,accent=[0xc48a27,0x49726c,0x71834e,0x344255,0x537786,0x954933,0xad5837,0x723338][l.i]
  function put(x,y,z,w,h,d,c,solid=false,geo=cube){
   if(solid)blocks.push([F*x,z,w,d])
   return box(F*x,y,z,w,h,d,c,flat,geo)
  }
  function wall(x,z,w,d){put(x,1.6,z,w,3.2,d,linen,true);put(x,.09,z,w+.04,.18,d+.04,wood)}
  put(0,-.06,0,A*2,.12,B*2,0xdecbb2);put(0,3.24,0,A*2,.08,B*2,0xfaf5eb)
  flat.add(new T.HemisphereLight(0xfff6ea,0xfbd4af,1.8))
  for(let j=1;j<A*2;j++)put(j-A,.003,0,.012,.006,B*2,0xb8a38d)
  for(const s of [-1,1]){
   wall(s*A,0,.12,B*2);wall(0,s*B,A*2,.12)
   for(const z of [-B/2,B/2]){
    put(s*(A-.09),1.72,z,.09,1.65,2.5,wood)
    for(let k=-1;k<=1;k++)put(s*(A-.15),1.72,z+k*.78,.05,1.46,.7,0x9fcdd1)
    put(s*(A-.19),.86,z,.28,.09,2.7,oak)
   }
   wall(-C,s*(B+1.85)/2,.13,B-1.85)
   wall(-C,s*.22,.13,.44)
   const x=-(A+C)/2,z=s*(B-1.38)
   put(x,.015,z,A-C-.3,.025,2.65,accent)
   put(x,.26,z,1.9,.5,2.24,wood,true)
   put(x,.65,s*(B-.18),2,1.3,.12,wood)
   put(x,.61,z,1.86,.23,2.16,linen)
   put(x,.75,z-s*.36,1.89,.08,1.38,accent)
   for(const dx of [-.45,.45])put(x+dx,.79,z+s*.69,.78,.18,.42,cream)
  }
  wall(-(A+C)/2,0,A-C,.13)
  put(0,1.2,B-.09,1.65,2.4,.12,wood)
  sign('EXIT   /   E',0,2.65,B-.15,1.6,.36,'#473227',flat).rotation.y=Math.PI
  const R=(A+C)/2
  wall(R,-B+2.3,A-C,.12);wall(C,-B+.4,.12,.8)
  put(R,.4,-B+.55,.8,.8,.75,0xffffff,true);put(R,.83,-B+.54,.56,.03,.49,blue)
  put(A-.53,.48,-B+1.5,.7,.96,.56,cream,true)
  put(R,.46,-B+2.81,A-C-.2,.92,.8,oak,true)
  put(R,.95,-B+2.81,A-C-.15,.07,.84,dark)
  put(R,2.1,-B+2.58,A-C-.2,.83,.45,wood)
  for(let k=-1;k<=1;k++)put(R+k*.57,2.1,-B+2.34,.54,.77,.05,oak)
  put(A-.49,.47,-.69,.8,.94,1.85,wood,true)
  put(A-.49,.98,-.69,.84,.08,1.89,dark)
  const tz=-B*.52
  put(0,.79,tz,1.15,.09,1.85,oak,true)
  for(const i of [-1,1])for(const j of [-1,1]){
   put(i*.46,.38,tz+j*.8,.08,.76,.08,wood)
   put(i*.87,.25,tz+j*.48,.48,.5,.46,wood,true)
   put(i*1.08,.74,tz+j*.48,.07,.5,.46,accent)
  }
  put(0,2.95,tz,.04,.5,.04,dark);put(0,2.55,tz,.68,.36,.68,oak,false,lamp)
  put(R,.02,B*.55,A-C-.2,.03,3,accent)
  put(R,.35,B-.67,2.58,.7,.91,linen,true)
  put(R,.8,B-.27,2.58,.68,.22,oak)
  for(let k=-1;k<=1;k++)put(R+k*.8,.8,B-.54,.75,.32,.32,accent)
  put(R,.23,B-2,1.38,.46,.65,wood,true)
  if(l.i>=3){
   wall(R,.42,A-C,.13)
   put(R,1.53,.51,2,1.16,.06,wood);put(R,1.53,.56,1.86,1.02,.05,dark)
  }
  if(l.i>=4){
   put(0,.04,.65,2,.08,2,wood,true);put(0,.1,.65,1.8,.09,1.8,0x456844)
   put(0,1,.65,.18,2,.18,wood)
   for(let j=0;j<8;j++)put(Math.sin(j)*.52,2+j*.065,.65+Math.cos(j)*.52,.96,.68,.88,j%2?0x407543:0x739548,false,ball)
  }
  furnish({flat,A,B,C,R,F,put,accent,wood,oak,linen,cream,ball})
 }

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
  if(places.active)places.exit()
  if(unit){
   track('');bank('sync');unit=null;scene.remove(flat)
   flat.traverse(m=>{if(m.material?.map&&m.geometry.type==="PlaneGeometry"){m.material.map.dispose();m.material.dispose();m.geometry.dispose()}})
   flat=null;blocks=[]
  }
  if(!home)return
  if(shift)bank('stop',{store});p.copy(home);home=null;room.visible=false;world.interiors.state.active=false;camera(false);shift='';cart.fill(0);serial++
 }
 return {receive(names){for(const n of names)bag[n]=(bag[n]||0)+1;save()},visits:places.visits,directory:places.directory,office,inventory,exit,get active(){return !!home},get role(){return shift||(status().agent?'Real estate agent':'')},
  navigate(){if(doors.length){route(doors[0]);toast('Market & Estates marked on map')}},
  blocked(x,z){
   if(places.active)return places.blocked(x,z)
   if(unit){
    x-=flat.position.x;z-=flat.position.z
    return Math.abs(x)>unit.w/2-.32||Math.abs(z)>unit.d/2-.32||blocks.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.28&&Math.abs(z-b)<d/2+.28)
   }
   x-=room.position.x;z-=room.position.z
   return Math.abs(x)>10.55||Math.abs(z)>9.55||racks.some(a=>Math.abs(x-a)<1.1&&Math.abs(z+1)<3.34)||
    [4,-7].some(a=>Math.abs(x-a)<2.35&&Math.abs(z-5.5)<.9)||x< -3.15&&(Math.abs(z-3.3)<.4||Math.abs(x+3.5)<.4&&z>3&&z<9)
  },
  prompt(){
   if(places.active)return '[E] '+(places.atExit?'Exit':places.room+' · Services')
   if(!home&&!nearby()&&!door()){
    const v=places.nearest()
    if(v)return '[E] Enter '+v.name
   }
   if(unit)return unit.style+' · [E] Exit / viewing'
   if(!home&&nearby())return '[E] House · '+nearby().sq+' sq ft · ID '+status().code
   return home?'[E] '+(context()?.[0]||'Browse aisles · Jobs right · Estates left')+' · ₹'+total(cart)+(shift?' · '+shift:''):door()?'[E] Supermarket & Estates':''},
  use(){
   if(places.active){if(places.atExit)exit();else places.service();return true}
   if(!home&&!nearby()&&!door()){
    const v=places.nearest()
    if(v){home=p.clone();places.enter(v);world.interiors.state.active=true;camera(true);return true}
   }
   if(unit){
    const key='House '+unit.loc
    if(status().reps[key]!=='You'){exit();return true}
    page('Agent viewing','Leaving ends guest access')
    btn('Invite visitor · 5 min',async()=>{
     const code=window.prompt('Visitor ID shown at their front door')
     if(code){const r=await bank('invite',{key,code:code.trim()});page(r.error||'Visitor approved')}
    })
    btn('Leave house',()=>{close(d.id);exit()});return true
   }
   const l=!home&&nearby()
   if(l){
    const key='House '+l.loc
    bank('enter',{key}).then(r=>{
     if(r.error)return toast(r.error+' · ID '+status().code)
     if(home||world.interiors.state.active||nearby()!==l)return
     unit=l;home=p.clone();track(key);build(l)
     world.interiors.state.active=true;p.set(flat.position.x,Y+.18,flat.position.z+l.d/2-1);camera(true)
    });return true
   }
   if(home){context()?.[1]();return true}
   const a=door();if(!a)return false
   store=a.i;home=p.clone();room.position.set(-5400+store*50,Y,-3800);room.visible=true
   world.interiors.state.active=true;p.set(room.position.x,Y+.18,room.position.z+7.45);camera(true);return true
  },
  tick(dt,t){
   if(places.active)return places.tick(dt,t)
   if(!home||unit)return
   clerk.mesh.visible=shift!=='Billing'
   buyer.mesh.position.z=Math.max(6.65,buyer.mesh.position.z-dt)
   for(const a of [clerk,buyer,agent,shopper])a.animate(0,t)
   if(!shift)return
   const old=Math.floor(hours);hours+=dt*.004
   if(Math.floor(hours)>old){bank('wage',{store}).then(r=>{if(r.error){shift='';toast(r.error)}else toast('Hourly wage +₹50')})}
   if(hours>=8){hours-=8;shift=shift==='Billing'?'Sales':'Billing';toast('Shift changed to '+shift)}
  }}
}
