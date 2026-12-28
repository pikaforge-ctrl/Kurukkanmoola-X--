import {newState} from './pf-fleet.js'
import * as T from 'three'
import {events,gate,inside,pose,advance} from './kmx-layout.js'
import {buildPark} from './kmx-park.js'
import {terrainHeight as H} from './world-layout.js'
import {createVehicle} from './entities.js'

export function motorsport({scene,world,toast,rpc,pay,car,route,place,peers,ready}){
 let resultUntil=0,park,race,busy=false,sync=null,audio,ai=[],reputation=Number(localStorage.kmxRep)||0
 const hud=document.createElement('div'),menu=document.createElement('div')
 for(let el of [hud,menu]){document.body.append(el);el.style.cssText='display:none;position:fixed;z-index:95;left:50%;transform:translateX(-50%);top:10%;color:white;background:#10151eef;padding:12px 18px;border-left:5px solid #ed1738;font:600 14px/1.55 Arial;max-width:92vw;pointer-events:auto;box-shadow:0 8px 25px #0005'}
 hud.onclick=toggle;hud.style.cursor='pointer';menu.style.top='18%';menu.style.width='340px';menu.style.maxHeight='60vh';menu.style.overflow='auto'
 let beacon=new T.Mesh(new T.TorusGeometry(6,.18,6,36),new T.MeshBasicMaterial({color:0x52f7dc}));scene.add(beacon);beacon.visible=false
 function beep(f){if(!audio)return;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.3);o.start();o.stop(audio.currentTime+.31)}
 function button(label,fn){let b=document.createElement('button');b.textContent=label;b.style.cssText='display:block;width:100%;padding:8px;margin:4px 0;text-align:left;background:#29323e;color:white;border:0;cursor:pointer';b.onclick=fn;menu.append(b)}
 function close(){menu.style.display='none'}
 function end(){race=null;sync=null;beacon.visible=false;for(let v of ai)v.visible=false;if(park)park.signal.emissive.setHex(0xd01429)}
 function recover(){
 let r=race;if(!r)return
 let p=pose(r.c,r.index/r.count)
 if(r.index===0&&r.id===0){p.x-=5;p.z-=2.5}
 if(r.index===0&&r.id===1)p.z-=3
 place(p);close()
 }
 function toggle(){
 if(menu.style.display!=='none'){close();return}
 if(!ready())return
 if(!inside(car()?.mesh.position||{})){route(gate);toast('KMX • Follow GPS to the Eastern Bypass and drive through the gate');return}
 menu.style.display='block';menu.innerHTML='<strong style="font:italic 900 24px Arial">KMX &nbsp; / &nbsp; RACE OFFICE</strong><br>Reputation '+reputation+' &nbsp; · &nbsp; '+car().spec.name
 if(race){button('Recover to last checkpoint',recover);button('Restart • reset time',()=>{if(race.mode===2)return toast('Leave the online heat to restart');Object.assign(race,{t:-3,index:0,lap:0,score:0,reaction:null,last:0});recover()});button('Retire',()=>{end();close()})}
 else{
 let mode=document.createElement('select');mode.style.cssText='width:100%;padding:9px;margin:8px 0;background:#fff;color:black'
 ;['Practice • free','Club race • ₹25 entry','LAN heat • next shared start','Three-lap cup • ₹50 entry'].forEach(n=>mode.add(new Option(n,n)));menu.append(mode)
 events.forEach(([name,c],i)=>{let best=localStorage['kmxBest'+i];button(name+(best?'   ·   '+best+' s':''),()=>start(i,mode.selectedIndex))})
 button('Fuel & cool engine • ₹10',async()=>{let v=car();if(v&&await pay(-10)){v.fuel=100;v.kmxHeat=0;v.kmxWear=0;if(v.machine)Object.assign(v.machine,newState(v.spec));toast('Service complete')}close()})
 }
 button('Close   /   Y',close)
 }
 async function start(id,mode){
 if(busy||race||!car()||!ready())return
 const v=car(),fee=[0,25,0,50][mode]
 busy=true
 try{
 if(window.AudioContext){audio??=new AudioContext();audio.resume()}
 if(fee&&!await pay(-fee))return
 if(v!==car()||!inside(v.mesh.position)){if(fee)await pay(fee);return}
 let [name,c]=events[id],slot=Math.ceil((Date.now()+4000)/30000)*30000
 let ticket,skew=0
 if(mode===2&&v.machine){
  const joined=await rpc('join',{event:id})
  if(!joined?.ticket){toast(joined?.error||'Race server unavailable');return}
  ticket=joined.ticket;slot=joined.slot;skew=joined.time-Date.now()
 }
 sync=null;race={name,id,c,v,mode,slot,ticket,skew,queue:Promise.resolve(),t:mode===2?(Date.now()-slot)/1000:-3,index:0,count:Math.ceil(c.getLength()/25),lap:0,laps:mode===3&&c.closed?3:1,score:0,last:0,reaction:null}
 if(mode===1||mode===3){
 while(ai.length<(id===0?2:1)){let mesh=createVehicle('hatch',ai.length?'#147cb6':'#ffc421').mesh;scene.add(mesh);ai.push(mesh)}
 ai.forEach((m,j)=>m.visible=j===0||id===0)
 }
 recover()
 }finally{busy=false}
 }
 function update(p,dt,night,wet,quality){
 if(!park&&p.x>2700&&p.z>100)park=buildPark(scene,world)
 if(!park)return
 park.update(p,dt,night,wet,quality,peers);park.display(race)
 if(!dt)return;const v=car(),on=inside(p)&&ready()
 hud.style.display=on?'block':'none'
 if(!on||race&&v!==race.v){close();end();return}
 if(!race){if(sync&&Date.now()>resultUntil)sync=null;hud.textContent=v?'KMX   /   Y   •   Events & service':'KMX   /   Enter a vehicle with E, then press Y';return}
 let r=race,prev=r.t
 r.t=r.mode===2?(Date.now()+r.skew-r.slot)/1000:r.t+dt
 if(Math.ceil(prev)!==Math.ceil(r.t)&&prev<0)beep(r.t>=0?930:480)
 park.signal.emissive.setHex(r.t>=0?0x16ef77:0xef1532)
 if(r.t<0){for(let [j,m] of ai.entries())if(m.visible){let q=pose(r.c,0),z=q.z+(j?-3:3);m.position.set(q.x-2-j*7,H(q.x,z)+.12,z);m.rotation.y=q.yaw}recover();hud.textContent=r.name+'   •   Start in '+Math.ceil(-r.t);return}
 if(!r.reaction&&Math.abs(v.speed)>.45)r.reaction=r.t
 const c=r.c,len=c.getLength()
 const before=r.index
 r.index=advance(c,r.index,p)
 if(r.ticket&&r.index>before){
  let stamp={ticket:r.ticket,index:r.index,x:p.x,z:p.z}
  r.queue=r.queue.then(()=>rpc('split',stamp))
 }
 if(r.id===2&&Math.abs(v.speed)>5)r.score+=Math.abs(v.steer*v.speed)*dt*18
 let rank=1,total=1,progress=r.lap+r.index/r.count
 if(r.mode===2){
 sync={id:r.id,slot:r.slot,progress}
 for(let g of peers.values()){let h=g.userData.kmx;if(h&&h.slot===r.slot&&h.id===r.id){total++;if(h.progress>progress)rank++}}
 }
 ai.forEach((m,j)=>{
 if(!m.visible)return
 let s=(r.t*(r.id===1?17:r.id===0?16-j:10)-j*5)/len,q=pose(c,s),off=j?-2.6:2.6
 let x=q.x+Math.cos(q.yaw)*off,z=q.z-Math.sin(q.yaw)*off
 m.position.set(x,H(x,z)+.13,z);m.rotation.y=q.yaw;total++;if(s>progress)rank++
 })
 if(r.index>=r.count){
 let t=r.t-r.last,key='kmxBest'+r.id
 if(t<Number(localStorage[key]||Infinity))localStorage[key]=t.toFixed(2)
 r.last=r.t;r.lap++;r.index=0
 if(r.lap>=r.laps){
 let prize=r.mode===1||r.mode===3?(rank===1?180:60):0
 reputation+=rank===1?10:3;localStorage.kmxRep=reputation
 let msg=r.name+' • '+r.t.toFixed(2)+' s • P'+rank+'/'+total+(r.id===1?' • reaction '+(r.reaction||0).toFixed(2)+' s • '+Math.round(v.speed*3.6)+' km/h':r.id===2?' • '+Math.floor(r.score)+' drift pts':'')
 if(r.ticket)r.queue.then(result=>toast(result?.time?'Official LAN finish • P'+result.place+' • '+(result.time/1000).toFixed(3)+' s':'Unclassified • '+(result?.error||'No timing response')))
 end();if(r.mode===2){resultUntil=Date.now()+120000;sync={id:r.id,slot:r.slot,progress:1}}beep(1200);toast(msg)
 if(prize)pay(prize).then(ok=>{if(ok)toast(msg+'  +₹'+prize)})
 return
 }}
 let q=pose(c,(r.index+1)/r.count);beacon.visible=true;beacon.position.set(q.x,H(q.x,q.z)+3,q.z);beacon.rotation.y=q.yaw
 hud.textContent=r.name+'   '+r.t.toFixed(1)+' s   •   P'+rank+'/'+total+'   •   Lap '+(r.lap+1)+'/'+r.laps+'   •   '+r.index+'/'+r.count+(r.id===2?'   '+Math.floor(r.score)+' pts':'')+'   •   Y'
 }
 function physics(v,dt,brake){
 v.kmxGrip=1
 if(!inside(v.mesh.position))return 1
 const speed=Math.abs(v.speed),{x,z}=v.mesh.position,surface=park?.roadAt(x,z,.25),dirt=[3,4,5].includes(surface)
 const deck=surface===3&&Math.hypot(x-4890,z-2083)<12
 const grass=surface===-1&&z>1770&&!(z>1828&&z<1852)&&!(z>2328&&z<2364&&x>5030)
 const sand=surface===-1&&park?.roadAt(x,z,6)===0
 v.kmxHeat=Math.max(0,Math.min(110,(v.kmxHeat||0)+dt*(speed>v.spec.max*.88?1.2:-2)))
 v.kmxGrip=dirt?(surface===3?.55:surface===4?.72:.79):1
 if(v.machine){
   v.surface=deck?'Timber':surface===3?'Mud':surface===4?'Gravel':surface===5?'Laterite':sand?'Sand':grass?'Grass':'Tarmac'
   if(deck)v.kmxGrip=.88
   else if(grass||sand)v.kmxGrip=sand?.52:.63
  }
  if(!v.machine&&brake&&speed>5){v.kmxGrip*=.72;v.mesh.rotation.y+=v.steer*dt*1.4}
 if(park)park.effects(v,dt,brake&&speed>5||Math.abs(v.machine?.lateral||0)>.19||v.machine?.slip>.86,dirt)
 return (dirt?.74:1)*(v.kmxHeat>100?.75:1)*(1-(v.kmxWear||0))
 }
 function jump(v,dt,oldX){
 const p=v.mesh.position
 if(oldX<5149&&p.x>=5149&&Math.abs(p.z-2350)<9&&v.speed>12)v.kmxFlight={y:p.y,vy:v.speed*.19}
 let f=v.kmxFlight
 if(f){f.vy-=9.81*dt;f.y+=f.vy*dt;if(f.y<=p.y){v.kmxFlight=null;if(v.machine){v.machine.shock=Math.min(1,Math.abs(f.vy)/10);v.machine.damage=Math.min(1,v.machine.damage+Math.max(0,-f.vy-11)*.01)}}else p.y=f.y}
 }
 return {update,toggle,physics,jump,dismiss:close,get racing(){return !!race},get sync(){return sync},get target(){return beacon.visible?beacon.position:null}}
}
