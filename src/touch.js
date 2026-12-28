export const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && matchMedia('(any-pointer: coarse)').matches
export function installTouch(canvas,look,syncPause){
 const pad=document.createElement('div')
 pad.id='pad'
 pad.innerHTML='<div id="stick" aria-label="Move"><i></i></div><div id="actions"></div><div id="tools"></div>'
 const menu=document.createElement('dialog')
 menu.id='touchMenu'
 pad.hidden=true
 document.body.append(pad,menu)
 const notices=document.createElement('div')
 notices.id='notices'
 document.body.append(notices)
 for(const id of ['toast','spokenLine','prompt','ridePad']){
   const el=document.getElementById(id)
   if(el)notices.append(el)
 }
 document.querySelector('#pause .fine').textContent='Drag the stick to move, push farther to run. Swipe to look around. Tap View to switch cameras, Use to interact and Enter to board. Open More for missions, garage and district.'
 document.querySelector('#fullMap .fine').firstChild.textContent='Use + and − to zoom · Drag to pan · Tap to pin · '
 document.querySelector('#garage .fine').textContent='Tap a vehicle to mark it on the map. Walk up to it and tap Enter to drive.'
 document.querySelector('#teaMenu .teaHint').textContent='Tap an item to order or × to leave the counter.'
 menu.addEventListener('close',syncPause)
 function close(){menu.close();syncPause()}
 const stick=pad.firstChild, knob=stick.firstChild, held=new Map()
 const send=(code,down,altKey=code==='KeyN')=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,altKey,key:code.replace(/^Key/,''),cancelable:true}))
 function hold(el,start,move,end){
   let id=null
   el.addEventListener('pointerdown',e=>{
     if(id!==null||pad.hidden)return
     id=e.pointerId
     el.setPointerCapture(id)
     held.set(id,()=>{id=null;end()})
     start(e)
   })
   el.addEventListener('pointermove',e=>{if(id===e.pointerId)move?.(e)})
   for(const type of ['pointerup','lostpointercapture','pointercancel'])el.addEventListener(type,e=>{
     if(id!==e.pointerId)return
     held.get(id)?.()
     held.delete(e.pointerId)
   })
 }
 function clear(){for(const release of held.values())release();held.clear()}
 window.addEventListener('blur',clear)
 window.addEventListener('resize',clear)
 document.addEventListener('visibilitychange',clear)
 let x,y
 hold(canvas,e=>{x=e.clientX;y=e.clientY},e=>{
   look(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY
 },()=>{})
 const active=new Set()
 function steer(x,y){
   const length=Math.hypot(x,y),scale=1/Math.max(1,length)
   knob.style.transform='translate('+x*scale*36+'px,'+y*scale*36+'px)'
   for(const [code,value] of Object.entries({KeyW:-y,KeyS:y,KeyA:-x,KeyD:x,ShiftLeft:mode==='walk'?length:0})){
     const on=value*scale>(code==='ShiftLeft'?.78:.27)
     if(active.has(code)===on)continue
     if(on)active.add(code);else active.delete(code)
     send(code,on)
   }
 }
 function move(e){
   const r=stick.getBoundingClientRect()
   steer((e.clientX-r.left-r.width/2)/48,(e.clientY-r.top-r.height/2)/48)
 }
 hold(stick,move,move,()=>steer(0,0))
 function button(parent,label,code){
   const b=document.createElement('button')
   b.textContent=label
   parent.append(b)
   if(typeof code==='function')b.onclick=code
   else hold(b,()=>{b.classList.add('pressed');send(code,true)},null,()=>{b.classList.remove('pressed');send(code,false)})
 }
 const tools=pad.lastChild
 for(const [name,key] of [['Map','KeyM'],['Phone','KeyP'],['View','KeyC'],['Pause','Escape']])button(tools,name,key)
 button(tools,'More',()=>{clear();menu.showModal();syncPause()})
 button(menu,'Close',close)
 menu.append(document.getElementById('mission'))
 for(const [letter,label] of Object.entries({I:'Inventory',V:'Garage',L:'District',U:'Crew',G:'Gestures',T:'Weather',R:'Refuel',B:'Market'})){
   button(menu,label,()=>{close();send('Key'+letter,true);send('Key'+letter,false)})
 }
 const raceTools=document.createElement('div')
 menu.append(raceTools)
 for(const [label,key] of [['Race office','KeyY'],['Lights','KeyO'],['4WD','KeyQ'],['Road permit','KeyJ'],['Recover','KeyK']]){
  button(raceTools,label,()=>{close();send(key,true);send(key,false)})
 }
 let mode
 return (paused,next)=>{
   if(paused!==pad.hidden){pad.hidden=paused;clear()}
   if(mode===next)return
   clear();mode=next;raceTools.hidden=mode!=='race'
   const actions=pad.children[1]
   actions.replaceChildren()
   const extra=mode==='walk'?[['Punch','KeyJ'],['Kick','KeyK'],['Duck','KeyX']]:mode==='plane'?[['Down','ControlLeft']]:mode==='race'?[['Race','KeyY']]:[['Horn','KeyN']]
   for(const [label,key] of [...extra,['Use','KeyF'],[mode==='walk'?'Enter':'Exit','KeyE'],[mode==='walk'?'Jump':mode==='plane'?'Up':'Brake','Space']])button(actions,label,key)
 }
}

export function touchHint(text,mode='walk'){
 if(typeof text!=='string')return text
 const labels={E:mode==='walk'?'Enter':'Exit',F:'Use',Z:'Cabin',W:'Stick up',Space:mode==='plane'?'Up':'Brake',Ctrl:'Down',C:'View',Q:'Sit / stand',J:'Invite',N:'Horn',B:'More → Market',P:'Phone',I:'More → Inventory',L:'More → District',M:'Map',V:'More → Garage',R:'More → Refuel'}
 const label=k=>labels[k]||k
 return text
  .replace('Press B to mark the supermarket and real estate office.','Tap More → Market to mark shops on the map.')
  .replace('W throttle · A/D turn · Space climb · Ctrl descend · E exit after landing','Steer with the stick. Tap Up or Down to fly, then Exit after landing.')
  .replace('W/S accelerate & reverse · Space brakes','Stick up / down to drive · Hold Brake to stop')
  .replace(/N (bell|horn)/g,'Horn')
  .replace('Driver · Z exterior · J invite passenger · C view','Driver · Tap Exterior to leave cabin view')
  .replace('W/S aisle','Forward / Back').replace('T ₹10 ticket','Ticket ₹10').replace('Q sit/stand','Sit / stand').replace('C view','View').replace('R stop','Stop').replace('E exit','Exit')
  .replace(/<kbd>(\w+)<\/kbd>|\[([A-Z])\]/g,(_,a,b)=>'<kbd>'+label(a||b)+'</kbd>')
  .replace(/\b[Pp]ress ([A-Z])\b/g,(_,k)=>'tap '+label(k))
  .replace(/(^| · )([EF])(?= · | to )/g,(_,prefix,k)=>prefix+label(k))
}
