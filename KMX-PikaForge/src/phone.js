export function smartphone(g){
 const panel=document.querySelector('#mobile'),key=document.querySelector('#phoneKey')
 const brands=[
 ['Manga','MPhone 18 Pro','പുളിയുള്ള ടെക്നോളജി!','#13675c'],
 ['Kili','Kili Max','വില കേട്ടാൽ കിളി പോകും!','#414597'],
 ['Chakka','Chakka','കാശുണ്ടെങ്കിൽ കടിച്ചോ!','#865014']]
 const end=(to,team)=>g.net('/api/message',{method:'POST',keepalive:true,body:JSON.stringify({from:g.id(),to,team,signal:'end'})})
 let active=null
 function connect(peer,team){
  g.dial(team,()=>{if(active===team)active=null;end(peer,team)})
  active=team
 }
 let brand=Number(localStorage.getItem('kx-handset'))||0,ring=null,last=0
 const close=()=>g.closeDialog('mobile')
 function item(t,fn,parent=panel){
  const b=document.createElement(fn?'button':'p')
  b.textContent=t;if(fn)b.onclick=fn;parent.append(b);return b
 }
 function shell(title){
  panel.replaceChildren()
  const [name,model,slogan,color]=brands[brand]
  panel.style.setProperty('--shell',color)
  item('×',close).className='close'
  item(name+'    •    '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})).className='carrier'
  item(title||'Kurukkan OS').className='model'
  if(title)item('‹ Home',home)
  else item('Welcome to Kurukkanmoola')
 }
 function launch(fn){close();fn()}
 function home(){
  shell()
  if(ring){
   const call=ring
   item('Answer · '+call.fromName,()=>{ring=null;launch(()=>connect(call.from,call.team))})
   item('Decline',()=>{end(call.from,call.team);ring=null;home()})
  }
  const grid=document.createElement('section');panel.append(grid)
  for(const [name,fn] of [
   ['☎ Phone',calls],['✉ KuruChat',()=>launch(()=>document.querySelector('#messageButton').click())],
   ['↗ KuruMaps',()=>{shell('Destinations');for(const p of g.landmarks)item(p.name,()=>launch(()=>{g.route(p);g.toast(p.name)}))}],
   ['₹ KuruPay',()=>{shell('KuruPay');item('Send money',()=>launch(g.players));item('Bank & fines',()=>launch(()=>g.localLife.open(1)))}],
   ['📷 Camera',()=>launch(g.photo)],['🛺 AutoRide',()=>{shell('AutoRide');item('Select an online driver and destination, then choose Order auto. Board within 10 m. Fare ₹40.');item('Choose driver',()=>launch(g.players))}],
   ['🏠 Market',()=>{shell('Market');item('Property listings',()=>launch(g.office));item('My inventory',()=>launch(g.inventory));item('Find supermarket',()=>launch(g.market))}],
   ['📰 KuruNews',()=>{shell('KuruNews');for(const line of g.news())item(line)}],
   ['💼 Jobs',()=>launch(()=>g.localLife.open(0))],['♫ Music',()=>{const m=document.querySelector('#gameMusic');if(m.paused){m.volume=.45;m.play().catch(()=>g.toast('Audio unavailable'))}else m.pause();shell('Music');item(m.paused?'Paused':'Playing · Kurukkanmoola X')}],
   ['👥 Friends',()=>launch(g.players)],['⚙ Settings',()=>launch(()=>g.openDialog('pause'))]])item(name.replace(' ','\n'),fn,grid)
  item('Change handset',()=>{shell('Handsets');brands.forEach(([name,model,slogan],i)=>item((i===brand?'✓ ':'')+name+(name===model?'':' · '+model)+'\n'+slogan,()=>{brand=i;localStorage.setItem('kx-handset',i);home()}))})
 }
 async function calls(){
  shell('Call a player')
  const list=document.createElement('div');panel.append(list)
  const r=await g.net('/api/players?self='+encodeURIComponent(g.id()))
  if(!r?.players?.length)item('No other players online',null,list)
  for(const p of r?.players||[])item('☎ '+p.name,async()=>{
   const team=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
   const r=await g.net('/api/message',{method:'POST',body:JSON.stringify({from:g.id(),to:p.id,signal:'ring',team})})
   if(!list.isConnected){if(r?.ok)end(p.id,team);return}
   if(r?.ok)launch(()=>connect(p.id,team));else item('Player unavailable',null,list)
  },list)
 }
 function open(){home();g.openDialog('mobile')}
 key.onclick=open
 return {open,receive(messages,now){
  for(const m of messages){
   if(!m.signal||m.time<=last)continue
   if(m.signal==='end'){
    if(active===m.team){active=null;g.dial.hangup();g.toast('Call ended')}
    if(ring?.team===m.team){ring=null;if(panel.open)home()}
   }else if(now-m.time<45000){
    ring={...m,expires:Date.now()+45000-(now-m.time)}
    if(panel.open)home()
   }
  }
  last=Math.max(last,...messages.filter(m=>m.signal).map(m=>m.time));this.show()
 },show(){
  if(ring&&Date.now()>ring.expires){end(ring.from,ring.team);ring=null;if(panel.open)home()}
  key.hidden=false
  const t=ring?'☎ P · '+ring.fromName:'P · Kurukkan OS'
  if(key.textContent!==t)key.textContent=t
 }}
}

