import {towerAt,deck} from './city-towers.js'
import {timetable,scheduled} from './city-calendar.js'
import {festivalCrowd} from './city-crowd.js'
import {atSite,places,local} from './new-plan.js'
import {cityDecor} from './city-decor.js'
const festivals={
 4:{Christmas:['Hang a star',11,'star'],Perunnal:['Bring flowers',10,'flowers']},
 7:{Ramadan:['Set an iftar table',6,'dates'],Eid:['Share sweets',11,'halwa']},
 8:{Onam:['Lay a pookalam',10,'marigolds'],Vishu:['Arrange Vishukkani',19,'rice'],Pooram:['Bring parasols',13,'parasols'],Utsavam:['Light the courtyard',21,'lamp oil']}
}
const goods={1:'Filter coffee',6:'Malabar biriyani',9:'Sadya',10:'Banana chips',11:'Plum cake',12:'Coconuts',13:'Kasavu cloth',19:'Rice',20:'Cold milk',21:'Cardamom',23:'Pazham pori',25:'First-aid kit',29:'Sulaimani'}
const errands=[1,2,3,14,5,6,7,8,9,10,11,12,13,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,0,4]
export function cityLife({scene,open,close,toast,pay,balance,audio,lift}){
 const key='kx-city-life-2'
 let save={events:{},lights:{},stamps:[],bag:{},done:[],task:null}
 try{Object.assign(save,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
 const store=()=>{try{localStorage.setItem(key,JSON.stringify(save))}catch{toast('Storage unavailable • progress kept for this session')}}
 const crowd=festivalCrowd(scene),events={},lights={}
 let hour=16.33,slot,activeTower
 const decor=cityDecor(scene),panel=document.getElementById('cityPanel')
 const body=panel.querySelector('section')
 let site,waiting=false,position
 function sound(notes){
  const [ctx,out]=audio();if(!ctx||!out)return
  notes.forEach((f,k)=>{
   const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+k*.32
   o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.33,t+.018);g.gain.exponentialRampToValueAtTime(.001,t+1.2)
   o.connect(g);g.connect(out);o.start(t);o.stop(t+1.3)
  })
 }
 function row(tag,label,action){
  const el=document.createElement(tag);el.textContent=label;body.append(el)
  if(action){el.type='button';el.onclick=action}
 }
 const button=(label,action)=>row('button',label,action)
 const note=label=>row('p',label)
 function finish(message){store();close('cityPanel');toast(message)}
 function show(){
  const {name,ml,i,grand}=site
  body.replaceChildren()
  row('small','NEW CITY   /   '+ml);row('h2',name)
  if(activeTower){
   const height=Math.round(deck(position)-85)
   note(activeTower.label+' • '+height+' m above ground. Explore each floor on foot. Press F again for the lift.')
   for(const h of activeTower.floors)if(h!==height)button(h===0?'Ground floor • Exit':(h===activeTower.floors.at(-1)?'Lookout • ':'Floor '+h/5+' • ')+h+' m',()=>{
    lift(activeTower,h);finish(h===0?'Exit through any arch':'Lookout level • F for lift')
   })
   if(i===4&&height===20)button('Ring the tower bell',()=>sound([392,523,659,523]))
   return
  }
  const task=save.task
  if(task){
   const dest=places[task.to]
   if(task.to===i){
    button(task.next!==undefined?'Collect '+task.item:'Deliver '+task.item,()=>{
     if(task.next!==undefined){
      save.task={to:task.next,item:task.item,festival:task.festival}
      finish('Bring '+task.item+' to '+places[task.next].name)
     }else{
      if(task.festival){save.events[i]=task.festival;save.lights[i]=true;save.done=[...new Set([...save.done,task.festival])]}
      save.task=null;finish(task.festival?task.festival+' • celebration started':'Delivery complete • '+task.item)
     }
    })
   }else note('Take the next step at '+dest.name+' • X '+dest.x+' / Z '+dest.z+' • '+task.item)
   button('Cancel errand',()=>{save.task=null;store();show()})
  }
  if(grand){
   const [a,b]=local(position,site)
   note(i===8?"Enter through the east gate and follow the granite path clockwise around the shrine.":position.y>89.7&&b>=10?'Gallery • Return down the side stairs.':'Walk inside, turn left and follow the stairs up to the gallery. Use C for first-person view.')
   button(save.lights[i]?'Dim the lamps':'Light the lamps',()=>{save.lights[i]=!save.lights[i];finish('Hall lighting changed')})
   if(i===4)button('Ring the bells',()=>sound([392,523,659,523]))
   if(i===8)button('Play a festival rhythm',()=>sound([97,146,97,97,196,146,97]))
   if(i===7)button('Set the evening lanterns',()=>{save.lights[i]=true;save.events[i]='Ramadan';finish('Courtyard lanterns lit')})
   note('Tower lifts • Walk into a tower and press F. '+(i===8?'Find the watchtower beside the right wall as seen from inside looking out.':'Look outside the corners of the hall.'))
   note('Daily programme • game time '+String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0'))
   for(const [a,b,k,n] of timetable)if(k===i)note((slot?.[3]===n?'Now • ':'')+a+':00 – '+b+':00   '+n)
   if(save.events[i])button('Resume automatic schedule',()=>{delete save.events[i];finish('Following game time')})
   note('Festival rehearsals • '+save.done.length+' of 8 errands completed')
   for(const [name,[action,to,item]] of Object.entries(festivals[i])){
    button((save.events[i]===name?'End ':'Start ')+name,()=>{
     save.events[i]=save.events[i]===name?'':name
     if(save.events[i])save.lights[i]=true
     finish(save.events[i]?name+' • look in the courtyard':'Decorations packed away')
    })
    if(!task)button(action+' • '+places[to].name,()=>{
     save.task={to,item,next:i,festival:name};store();show()
    })
   }
  }else{
   const item=goods[i]
   if(item){
    note('Wallet ₹'+balance()+' • In your bag '+(save.bag[i]||0))
    button('Buy '+item+' • ₹20',async()=>{
     if(waiting)return
     waiting=true
     try{if(await pay(20)){save.bag[i]=(save.bag[i]||0)+1;store();if(panel.open&&site.i===i)show()}}
     catch{toast('Purchase unavailable')}finally{waiting=false}
    })
    if(save.bag[i])button('Use '+item,()=>{save.bag[i]--;finish(item+' used')})
   }
   if(!task)button('Volunteer delivery to '+places[errands[i]].name,()=>{
    save.task={to:errands[i],item:item||name+' parcel'};store();show()
   })
  }
  note('City passport • '+save.stamps.length+' / 32 places visited')
  const next=places.find(p=>!save.stamps.includes(p.i))
  if(next)note('Unvisited • '+next.name+'   X '+next.x+' / Z '+next.z)
  if(i===16)note('Current account balance • ₹'+balance())
 }
 return {
  prompt(p){const tower=towerAt(p);if(tower)return 'F · '+tower.label+' lift';const s=atSite(p);if(s)return 'F · '+s.name+(save.task?.to===s.i?' • delivery':'')},
  use(p){activeTower=towerAt(p);site=activeTower?.site||atSite(p);if(!site)return false
   position=p;if(!save.stamps.includes(site.i)){save.stamps.push(site.i);store()}
   show();open('cityPanel');return true},
  update(p,t,q,clock=16.33,wet=false){
   hour=clock;slot=scheduled(hour)
   for(const i of [4,7,8]){
    events[i]=save.events[i]||(slot?.[2]===i?slot[3]:'')
    lights[i]=save.lights[i]??!!events[i]
   }
   scene.userData.mahadeva?.(p,t,q,hour,wet,save.lights[8],events[8],audio)
   decor(p,t,q,events,lights);crowd(p,t,q,events)
  }
 }
}
