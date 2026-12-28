import * as T from 'three'
import {buildRacer} from './pf-model.js'
import {lookup,newState,impact,simulate,shift} from './pf-fleet.js'
import {workshop} from './pf-shop.js'
import {inside,gate} from './kmx-layout.js'

export function packet(v){
 if(!v.machine)return {}
 const {rpm,gear,lights,indicator,spin,lean,mud,damage,compression,braking,puncture}=v.machine
 return {rpm,gear,lights,indicator,spin,lean,mud,damage,compression,braking,puncture,pitch:v.visual.rotation.x,speed:v.speed,token:v.token}
}
export function receive(v,p){
 v.target=p;v.received=performance.now()
 if(!v.initialized||v.mesh.position.distanceTo(p)>40){v.mesh.position.copy(p);v.mesh.rotation.y=p.yaw;v.initialized=true}
}
export function interpolate(v,dt,env){
 let p=v.target;if(!p)return
 let age=Math.min(.18,(performance.now()-v.received)*.001),k=1-Math.exp(-dt*12)
 let yaw=p.yaw-v.mesh.rotation.y
 v.mesh.rotation.y+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*k
 v.mesh.position.lerp(new T.Vector3(p.x-Math.sin(p.yaw)*age*p.speed,p.y,p.z-Math.cos(p.yaw)*age*p.speed),k)
 let a=v.machine
 for(let key of ['rpm','gear','spin','lights','indicator','damage','mud','lean','braking','puncture'])a[key]=p[key]
 a.spin-=age*p.speed/v.spec.r;a.compression=[...p.compression]
 v.visual.rotation.x=p.pitch;v.speed=p.speed;v.steer=p.steer
 v.animate(dt,{...env,remote:true})
}

function sound(){
 let ctx,amp,filter,source=[],pan,noise,hiss,lastVehicle=null,previousShift=false,prevCrash=0
 function start(){
  if(!window.AudioContext)return
  if(ctx){ctx.resume();return}
  ctx=new AudioContext()
  amp=ctx.createGain();amp.gain.value=0
  filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=460
  pan=ctx.createPanner();pan.distanceModel='inverse';pan.refDistance=2;pan.rolloffFactor=.48
  filter.connect(amp);amp.connect(pan);pan.connect(ctx.destination)
  for(let i=0;i<3;i++){let o=ctx.createOscillator(),g=ctx.createGain();o.type=i?'triangle':'sawtooth';g.gain.value=[.36,.42,.18][i];o.connect(g);g.connect(filter);o.start();source.push(o)}
  let b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=b.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  noise=ctx.createBufferSource();noise.buffer=b;noise.loop=true;hiss=ctx.createGain();hiss.gain.value=0;noise.connect(hiss);hiss.connect(pan);noise.start()
 }
 function burst(freq,end,level,duration,type='sine'){
  if(!ctx)return
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
  o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+duration);g.gain.value=level;g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(g);g.connect(pan);o.start();o.stop(t+duration);o.onended=()=>{o.disconnect();g.disconnect()}
 }
 function tick(v,camera,muted){
  if(!ctx)return
  let t=ctx.currentTime
  if(!v?.machine||muted){amp.gain.setTargetAtTime(0,t,.045);hiss.gain.setTargetAtTime(0,t,.045);return}
  if(lastVehicle!==v){burst(68,210,.07,.32,'triangle');lastVehicle=v}
  if(v.machine.shift&&!previousShift)burst(175,48,.065,.12,'triangle')
  previousShift=!!v.machine.shift
  if(v.machine.shock>prevCrash+.12)burst(185,31,.11,.22,'sawtooth')
  prevCrash=v.machine.shock
  let a=v.machine,s=v.spec,f=a.rpm/120*[1.45,1.2,2,1.05,4,5,6,8,3,7][s.cat]
  let q=camera.worldToLocal(v.mesh.position.clone())
  pan.positionX.value=q.x;pan.positionY.value=q.y;pan.positionZ.value=q.z
  source.forEach((o,i)=>o.frequency.setTargetAtTime(Math.max(19,f*[1,2.01,.504][i]),t,.034))
  filter.frequency.setTargetAtTime(300+f*2.7,t,.04)
  amp.gain.setTargetAtTime((a.shift?.019:.081)+Math.abs(a.ax)*.003,t,.04)
  hiss.gain.setTargetAtTime(Math.min(.063,.00016*Math.abs(v.speed)+a.shock*.09+Math.abs(a.lateral)*.051+(v.kmxGrip<1?.017:0)),t,.025)
 }
 return {start,tick,horn(){burst(391,385,.04,.43,'square');burst(493,480,.039,.46,'square')}}
}

export function paddock(api){
 const {scene,world,toast,car,pos,quality,route,net,id,keys,park,player,base,ready}=api
 let rental,mode=0,token='',preview,open=false,dirty=false,deadline=0,inputs=new Set(),lastPad=[],history=[],playback=0
 const engine=sound(),el=document.querySelector('#pfGarage'),pad=document.querySelector('#pfLaunchPad'),hud=document.querySelector('#pfDash'),touch=document.querySelector('#pfMobile')
 const modes=['Chase','Close chase','Cockpit / helmet','Bonnet','Bumper','Wheel','Trackside replay']
 const rpc=(op,data={})=>net('/api/pf-rental',{method:'POST',body:JSON.stringify({op,id:id(),token,...data})})
 async function issue(s,config){
  const old=car()
  if(old&&Math.abs(old.speed)>1)return 'Stop before collecting a vehicle.'
  if(!inside(pos()))return 'Return to the park.'
  const candidate=buildRacer(s.id,config,quality());candidate.mesh.rotation.y=-Math.PI/2
  let spot
  for(let x of [4850,4832,4808,4880,4788,4760,4742]){
   if(!api.blocked(x,1476,candidate)){spot=x;break}
  }
  if(!spot){candidate.dispose();return 'The apron is occupied. Move a parked vehicle.'}
  await api.drain()
  await api.presence()
  const result=await rpc('rent',{kind:s.id,config})
  if(!result?.token){candidate.dispose();return result?.error||'Rental server unavailable.'}
  token=result.token;candidate.token=token
  if(rental){const i=world.parked.indexOf(rental);if(i>=0)world.parked.splice(i,1);rental.dispose()}
  if(old?.playerRider){old.driver?.removeFromParent();old.driver=null;old.playerRider=false}
  if(old){old.speed=0;if(old.machine)old.kmxFlight=null}
  rental=candidate;world.parked.push(candidate);scene.add(candidate.mesh)
  candidate.mesh.position.set(spot,base(spot,1476)+.074,1476)
  candidate.animate(0,{active:true},(x,z)=>base(x,z)+.074)
  await api.mount(candidate);mode=0;history=[];engine.start();toast(s.name+'  •  Y events  ·  C camera  ·  N garage')
 }
 async function service(){
  const v=car();if(!v?.machine)return 'Collect a rental first.'
  if(!await api.pay(-10))return 'Insufficient funds or wallet unavailable.'
  Object.assign(v.machine,newState(v.spec));v.fuel=100;v.kmxWear=0;v.kmxHeat=0;v.kmxFlight=null
  return 'Washed, repaired and refuelled.'
 }
 preview=workshop({issue,service,car,quality,close:()=>api.close('pfGarage')})
 function show(){
  if(!ready()||open)return
  if(!inside(pos())){route(gate);toast('Enter the KMX gate, then press N.');return}
  if(park.racing)return toast('Retire from the race before changing vehicles.')
  if(Math.abs(car()?.speed||0)>1)return toast('Stop to use the garage.')
  park.dismiss();engine.start();api.open('pfGarage');open=true;preview()
 }
 el.addEventListener('close',()=>open=false)
 pad.onclick=show
 function action(k){
  if(k==='KeyN'){show();return true}
  const v=car();if(!v?.machine)return false
  let a=v.machine
  switch(k){
   case 'KeyC':
    mode=(mode+1)%modes.length
    if(mode===6){if(park.racing||Math.abs(v.speed)>1||history.length<8)mode=0;else playback=history.length}
    toast(modes[mode]);break
   case 'KeyM':if(keys.has('ShiftLeft')){engine.horn();break}return false
   case 'KeyZ':a.manual=!a.manual;toast(a.manual?'Manual · [ down  ] up':'Automatic');break
   case 'BracketRight':if(a.manual)shift(a,1);break
   case 'BracketLeft':if(a.manual)shift(a,-1);break
   case 'KeyQ':if(v.spec.drive==='4WD'){a.awd=!a.awd;toast(a.awd?'4WD engaged':'Rear drive')}else toast(v.spec.drive);break
   case 'KeyO':a.lights=(a.lights+1)%4;toast(['Lights off','Automatic','Low beams','High beams'][a.lights]);break
   case 'Comma':case 'Period':case 'Slash':{let next=k==='Comma'?1:k==='Period'?2:3;a.indicator=a.indicator===next?0:next;break}
   case 'KeyJ':
    if(Math.abs(v.speed)>1)return true
    api.presence().then(()=>rpc('permit')).then(r=>{if(r?.ok)v.pass=true;toast(r?.ok?'Road permit active for this rental':r?.error||'Permit unavailable')});break
   case 'KeyK':
    if(park.racing||!inside(pos())||Math.abs(v.speed)>1)return true
    for(let i=0;i<10;i++){let x=4850-i*7;if(api.blocked(x,1476,v))continue
     v.mesh.position.set(x,base(x,1476)+.074,1476);v.speed=0;v.kmxFlight=null;v.machine.lateral=0;toast('Recovered to service apron');break}break
   default:return false
  }
  return true
 }
 function controls(){
  let g=navigator.getGamepads?.()?.find?.(q=>q?.connected)
  if(g){
   let b=i=>g.buttons[i]?.pressed
   inputs=new Set([g.axes[0]<-.2&&'KeyA',g.axes[0]>.2&&'KeyD',b(7)&&'KeyW',b(6)&&'KeyS',b(0)&&'Space',b(10)&&'ShiftLeft'].filter(Boolean))
   for(let [i,k] of [[1,'KeyC'],[2,'KeyE'],[3,'KeyN'],[4,'BracketLeft'],[5,'BracketRight'],[9,'KeyY']]){
    if(b(i)&&!lastPad[i])dispatch(k);lastPad[i]=b(i)
   }
  }else inputs.clear()
 }
 function dispatch(k){if(k==='KeyE')api.enter();else if(k==='KeyY')park.toggle();else action(k)}
 for(let [key,label] of [['KeyA','◀'],['KeyD','▶'],['KeyW','Gas'],['KeyS','Rev'],['Space','Brake'],['KeyC','Cam'],['KeyO','Lights'],['KeyQ','4×4'],['KeyJ','Pass'],['KeyK','Tow'],['KeyE','Exit'],['KeyY','Race']]){
  let b=document.createElement('button');b.textContent=label;touch.append(b)
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(['KeyC','KeyE','KeyY','KeyO'].includes(key))dispatch(key);else keys.add(key)}
  b.onlostpointercapture=()=>keys.delete(key)
 }
 function step(v,state,input,dt,power){
  const down=k=>inputs.has(k)
  const d=simulate(v,state,{...input,lift:keys.has('ShiftLeft')||down('ShiftLeft'),forward:input.forward||down('KeyW')&&v.fuel>0,backward:input.backward||down('KeyS')&&v.fuel>0,left:input.left||down('KeyA'),right:input.right||down('KeyD'),brake:input.brake||down('Space')},dt,power)
  if(!v.pass&&!inside({x:v.mesh.position.x+d.dx,z:v.mesh.position.z+d.dz})){
   if(performance.now()>deadline){deadline=performance.now()+3200;toast('Park rental · J at gate for eligible road passes')}
   state.speed=0;d.dx=d.dz=0
  }
  return d
 }
 function tick(dt,env,camera){
  const v=car(),active=ready(),insidePark=inside(pos())
  if(active&&(insidePark||v?.machine))controls()
  else inputs.clear()
  pad.hidden=!(insidePark&&active&&!park.racing);hud.hidden=!(v?.machine&&active);touch.hidden=hud.hidden||!matchMedia('(pointer:coarse)').matches
  engine.tick(v,camera,!active)
  if(!v?.machine){if(dirty){camera.fov=53;camera.near=.15;camera.updateProjectionMatrix();dirty=false;mode=0;if(rental)rental.animate(0,{active:false})}return}
  if(!active)return
  let a=v.machine
  hud.textContent=(v.speed<0?'R':a.manual?'M'+a.gear:'D'+a.gear)+'  '+Math.round(Math.abs(v.speed)*3.6)+' km/h  ·  '+Math.round(a.rpm)+' rpm  ·  '+Math.round(a.heat)+'°C  ·  '+Math.round(v.fuel)+'% fuel  ·  '+Math.round(a.damage*100)+'% damage · '+(v.surface||'Road')+(a.puncture?'  FLAT':'')
  v.animate(dt,{...env,cockpit:mode===2},(x,z)=>base(x,z)+(inside({x,z})?.09:0))
  if(mode!==6&&Math.abs(v.speed)>1){
   history.push({p:v.mesh.position.clone(),q:v.mesh.quaternion.clone(),spin:a.spin})
   if(history.length>300)history.shift()
  }
 }
 function view(camera,dt){
  let v=car();if(!v?.machine)return false
  dirty=true
  camera.fov=T.MathUtils.damp(camera.fov,(mode===2?72:54)+Math.min(14,Math.abs(v.speed)*.21),6,dt)
  camera.near=mode===2?.035:.09;camera.updateProjectionMatrix()
  if(mode===0||mode===1)return false
  const p=v.mesh.position,s=v.spec
  if(mode===6){
   if(playback<=0||Math.abs(v.speed)>1){mode=0;return false}
   let q=history[history.length-playback--]
   if(!q){mode=0;return false}
   const fixed=history[Math.min(history.length-1,Math.floor(history.length*.64))].p.clone().add(new T.Vector3(8,3,6))
   fixed.y=Math.max(fixed.y,base(fixed.x,fixed.z)+2)
   const offset=fixed.clone().sub(q.p),distance=offset.length()
   offset.normalize()
   const near=world.collision.rayDistance(q.p.x,q.p.y+1,q.p.z,offset.x,offset.y,offset.z,distance,.3,['kmx','building','wall'])
   if(near<distance)fixed.copy(q.p).addScaledVector(offset,Math.max(.3,near-.45)).y+=1
   camera.position.copy(fixed);camera.lookAt(q.p)
   v.visual.position.copy(q.p).sub(p).applyQuaternion(v.mesh.quaternion.clone().invert())
   v.visual.rotation.y=new T.Euler().setFromQuaternion(q.q).y-v.mesh.rotation.y
   v.wheels.forEach(w=>w.rotation.x=q.spin)
   return true
  }
  const offset=mode===2?v.eye:mode===3?[0,s.height*.85,-s.length*.31]:mode===4?[0,.36,-s.length*.53]:[s.width*.59,s.r*1.32,-s.wheelbase*.24]
  let origin=new T.Vector3(...offset).applyEuler(v.visual.rotation).applyQuaternion(v.mesh.quaternion).add(p)
  origin.y=Math.max(base(origin.x,origin.z)+.17,origin.y)+v.machine.shock*.035*Math.sin(performance.now()*.08)
  if(mode!==2){
   const dir=origin.clone().sub(p);dir.y-=.55
   let distance=dir.length();dir.normalize()
   const wall=world.collision.rayDistance(p.x,p.y+.55,p.z,dir.x,dir.y,dir.z,distance,.1,['kmx','building','wall'])
   if(wall<distance){origin.copy(p).addScaledVector(dir,Math.max(.1,wall-.22));origin.y+=.55}
  }
  camera.position.copy(origin);camera.quaternion.copy(v.mesh.quaternion).multiply(v.visual.quaternion);camera.rotateX(mode===2?-.19:-.041)
  return true
 }
 return {action,tick,view,step,show,get closeChase(){return mode===1},get rental(){return rental},rpc,
  resetReplay(){if(rental){rental.visual.position.set(0,0,0);rental.visual.rotation.y=0}},
  crash(v,lost){impact(v,lost,Math.sign(v.steer))}}
}
