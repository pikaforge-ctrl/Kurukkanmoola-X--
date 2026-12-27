export function crewMenu({bank,open,close,toast,route,spawn,canOffer}){
 const box=document.querySelector('#crew'),key=document.querySelector('#crewKey')
 let page='Players',selected='',stop=0,amount=50,state,signature='',busy=false
 const carNames={hatch:'Alto 800',taxi:'Honda City',jeep:'Munnar Estate Jeep'}
 const node=(tag,parent,text,cls)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  parent.append(n);return n
 }
 const row=parent=>node('div',parent,null,'row')
 const button=(parent,text,fn,primary=false)=>{
  const b=node('button',parent,text,primary?'primary':'')
  b.onclick=fn;return b
 }
 async function send(op,params={},prompt){
  if(busy||prompt&&!confirm(prompt))return
  busy=true
  try{
   const r=await bank('multi',{op,...params})
   if(!r.error&&['accept','board'].includes(op)){close('crew');return}
   draw(r.error||'Done')
  }finally{busy=false}
 }
 function draw(message=''){
  if(!state)return
  const {multi:m,code,balance,deeds}=state,a=m.activity
  box.replaceChildren()
  button(box,'×',()=>close('crew')).className='close'
  node('small',box,'MULTIPLAYER  /  '+code+'  ·  ₹'+balance)
  node('h2',box,'Crew')
  const nav=node('nav',box)
  for(const tab of ['Players','Property','Vehicles'])button(nav,tab,()=>{page=tab;draw()},page===tab)
  const status=node('p',box,message);status.role='status'
  const people=node('select',box);people.ariaLabel='Online player'
  people.add(new Option('Select an online player',''))
  for(const p of m.peers)people.add(new Option(p.name+' · '+p.code+(p.vehicle?' · '+p.vehicle:''),p.code))
  people.value=m.peers.some(p=>p.code===selected)?selected:''
  selected=people.value
  people.onchange=()=>{selected=people.value}
  const target=()=>people.selectedOptions[0].text
  const price=parent=>{
   const field=node('input',parent);field.type='number';field.min=1;field.max=1000000;field.value=amount
   field.ariaLabel='Amount in rupees';field.oninput=()=>amount=field.valueAsNumber
  }
  if(page==='Players'){
   const cards=node('div',box,null,'tiles')
   if(!m.peers.length)cards.textContent='No other players online'
   for(const p of m.peers)button(cards,p.name+' · '+p.code+'\n● Online '+(p.vehicle||''),()=>{selected=p.code;draw()},p.code===selected)
   const pay=row(box);price(pay)
   button(pay,'Send ₹',()=>send('pay',{to:selected,amount},'Send ₹'+amount+' to '+target()+'?'),true)
   const section=node('section',box)
   if(a){
    node('h3',section,a.mode+' · '+a.other.name)
    node('p',section,describe(a))
    const actions=row(section)
    if(!a.active&&!a.first)button(actions,'Accept',()=>send('accept',{invite:a.id}),true)
    if(a.active&&a.first&&!a.riding&&['Auto','Taxi','Ride'].includes(a.mode))button(actions,'Board',()=>send('board'),true)
    if(a.active)button(actions,'Show route',()=>{navigate(a);close('crew')})
    button(actions,a.active?'Leave':'Cancel',()=>send('leave'))
   }else{
    node('h3',section,'Travel & jobs')
    const dest=node('select',section);dest.ariaLabel='Destination'
    m.stops.forEach((s,i)=>dest.add(new Option(s.name,i)))
    dest.value=stop;dest.onchange=()=>stop=Number(dest.value)
    const actions=row(section)
    for(const [mode,label] of Object.entries({Auto:'Order auto · ₹40',Taxi:'Book taxi · ₹40',Ride:'Ask to ride',Delivery:'Deliver together',Chase:'Police vs thieves'}))
     button(actions,label,()=>send('invite',{to:selected,mode,stop}))
    node('p',section,'Choose a driver for a ride or taxi. Deliveries start at South gate and pay ₹120 each. In a chase you play police. The thief gets a 10-second head start.')
   }
   button(section,'Nearby voice · 30 m',()=>{close('crew');document.querySelector('#micMenu').click()})
   button(section,'Refresh players',async()=>{await bank('sync');draw()})
  }
  if(page==='Property'){
   node('p',box,'Share access with one player. Supermarket partners split sales and wages. Only the owner can sell. Selling ends sharing.')
   const keys=Object.keys(deeds).filter(k=>deeds[k]!=='sold'&&/^(House|Apartment|Supermarket|Building|Shop) /.test(k))
   for(const share of m.shares.filter(s=>!s.mine&&!s.accepted)){
    const invite=node('section',box)
    node('b',invite,share.key+' · Invite from '+share.other)
    button(invite,'Accept share',()=>send('joinProperty',{key:share.key}),true)
    button(invite,'Decline',()=>send('leaveProperty',{key:share.key}))
   }
   if(!keys.length)node('p',box,'Buy a property from Estates to share it.')
   for(const key of keys){
    const section=node('section',box),share=m.shares.find(s=>s.key===key)
    node('b',section,key)
    if(share)node('p',section,(share.mine?(share.accepted?'Partner · ':'Invited · '):'Shared by ')+share.other)
    if(!share)button(row(section),'Share',()=>send('share',{key,to:selected},'Share '+key+' with '+target()+'?'))
    else if(share.mine)button(row(section),'Revoke',()=>send('revoke',{key}))
    else button(row(section),'Leave share',()=>send('leaveProperty',{key}))
   }
  }
  if(page==='Vehicles'){
   node('h3',box,'Dealership')
   const shop=row(box)
   for(const [model,cost] of Object.entries(m.stock))button(shop,carNames[model]+' · ₹'+cost,()=>send('dealer',{model},'Buy '+carNames[model]+' for ₹'+cost+'?'))
   node('h3',box,'My vehicles')
   node('p',box,'Set your asking price below. Listing parks the vehicle until sold or withdrawn.')
   price(box)
   for(const v of m.cars.filter(v=>v.mine)){
    const section=node('section',box),key=v.id
    node('b',section,carNames[v.model]+' · '+key.slice(0,6))
    const actions=row(section)
    if(v.price)button(actions,'Withdraw '+(v.direct?'offer':'listing')+' · ₹'+v.price,()=>send('cancel',{key}))
    else{
     button(actions,'Bring here',()=>spawn(v),true)
     for(const direct of [false,true])button(actions,direct?'Offer to player':'List for sale',()=>{
      if(!canOffer(v)){draw('Exit the vehicle first.');return}
      send('offer',{key,direct,amount,to:selected},'Sell for ₹'+amount+(direct?' to '+target():' on the used market')+'?')
     })
    }
   }
   node('h3',box,'Second-hand & private offers')
   const used=m.cars.filter(v=>!v.mine)
   if(!used.length)node('p',box,'No vehicles for sale right now.')
   for(const v of used)button(row(box),(v.direct?'Private · ':'')+carNames[v.model]+' · ₹'+v.price,()=>send('purchase',{key:v.id,amount:v.price},'Buy for ₹'+v.price+'?'))
  }
 }
 function describe(a){
  const role=a.mode==='Chase'?(a.first?'Police':'Thief'):a.mode==='Delivery'?'Courier':a.first?'Passenger':'Driver'
  const task=a.mode==='Chase'?'Keep 5 m apart for 120 s to escape. Police catch within 5 m after 10 s.':
   a.mode==='Delivery'?(a.loaded?'Both deliver to ':'Both collect at ')+a.stop.name:
   (['Auto','Taxi'].includes(a.mode)?a.mode+' · ₹40 · '+a.stop.name:'Free ride')+(a.riding?' · E to exit':' · Driver gets in first. Passenger boards within 10 m.')
  return role+' · '+(a.active?a.seconds+' s':a.first?'Waiting for reply':'Invitation')+' · '+task
 }
 function navigate(a){
  const p=a.mode==='Delivery'||a.riding&&['Auto','Taxi'].includes(a.mode)?a.stop:a.other
  route({name:p.name,x:p.x,z:p.z})
 }
 function update(r){
  if(!r.multi)return
  state=r
  const a=r.multi.activity
  const next=JSON.stringify([a?.id,a?.active,a?.riding,a?.loaded])
  if(r.multi.note)toast(r.multi.note)
  if(next!==signature){
   signature=next
   if(a){
    toast(a.mode+' · '+a.other.name+' · '+(a.active?describe(a):'U to view'))
    if(a.active)navigate(a)
   }
   if(box.open)draw()
  }
  key.textContent=a?a.mode+' · '+(a.active?a.seconds+'s':'U'):'Crew · U'
 }
 key.onclick=()=>{if(state){draw();open('crew')}}
 return {players(){page='Players';key.click()},update,show:()=>key.hidden=false,toggle:()=>key.click()}
}
