import * as T from 'three';
import {createPerson} from './entities.js';
import {roads,nearestRoad,isWater} from './world-layout.js';

export function ambulance(scene,h,model,shadow){
 const mesh=new T.Group(),visual=new T.Group(),wheels=[];
 mesh.name='KANIV 108';mesh.position.set(h.x-1.35*h.c+12.84*h.s,h.y+.144,h.z+1.35*h.s+12.84*h.c);
 mesh.rotation.y=h.a+Math.PI;mesh.add(visual);scene.add(mesh);
 model.rotation.y=Math.PI;visual.add(model);
 mesh.add(shadow);shadow.position.set(0,.024,0);
 model.traverse(o=>{if(o.name.startsWith('Wheel'))wheels.push(o)});
 const spec={id:'ambulance',name:'KANIV 108 Ambulance',max:34,width:2.05,length:5.8,wheelbase:3.65,color:'#ffffff'};
 const van={mesh,visual,wheels,lights:[],spec,speed:0,steer:0,radius:1.18,length:5.8,kind:'ambulance',fuel:100};
 h.van=van;
}
export function rescue(scene,world,height,setRoute,toast){
 const h=world.hospital,v=h.van,home=v.mesh.position.clone();
 const dispatches=['Roadside fall','Sports injury','Passenger unwell','Workplace injury'];
 const lamp=[],group=new T.Group();scene.add(group);
 const cv=document.createElement('canvas');cv.width=cv.height=128;
 const ctx=cv.getContext('2d'),rad=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [t,a] of [[0,1],[.17,.82],[.45,.17],[1,0]])rad.addColorStop(t,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=rad;ctx.fillRect(0,0,128,128);
 const flare=new T.CanvasTexture(cv);
 for(const side of [-1,1]){
  const color=side>0?0xff1636:0x136aff;
  for(const [Y,Z,X,W] of [[2.81,-1.24,.46,.7],[2.45,2.76,.73,.32],[.83,-2.862,.39,.22]]){
   const light=new T.Mesh(new T.BoxGeometry(W,.153,Z===-1.24?.31:.064),new T.MeshBasicMaterial({color,toneMapped:false}));
   light.position.set(side*X,Y,Z);v.visual.add(light);
   const aura=new T.Sprite(new T.SpriteMaterial({map:flare,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   aura.scale.setScalar(W*3.2);aura.position.set(0,.05,Z<0?-.14:.065);light.add(aura);lamp.push({side,light,aura});
  }
 }
 let mode=0,audio,gain,osc,phase='ready',completed=0,point,patient,paused=false,driving=false,t=0,handoff=-100,escort;
 const tone=()=>{
  if(!audio){
   audio=new AudioContext();gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
   osc=audio.createOscillator();osc.type='triangle';osc.frequency.value=875;osc.connect(gain);osc.start();
   const lfo=audio.createOscillator(),depth=audio.createGain();depth.gain.value=330;lfo.frequency.value=.72;lfo.connect(depth);depth.connect(osc.frequency);lfo.start()
  }
  audio.resume().catch(()=>toast('Enable browser audio for siren'));
 };
 function sound(){if(gain)gain.gain.setTargetAtTime(mode===2&&!paused&&!document.hidden&&driving?.086:0,audio.currentTime,.024)}
 document.addEventListener('visibilitychange',sound);
 const panel=document.createElement('div');
 panel.id='dispatch108';panel.hidden=true;
 panel.style.cssText='position:fixed;top:12%;left:50%;transform:translateX(-50%);z-index:11;pointer-events:none;max-width:92vw;width:365px;background:#082531f5;color:#f8ffff;font:600 14px/1.4 system-ui;border-radius:9px;overflow:hidden;box-shadow:0 5px 22px #0004';
 document.body.appendChild(panel);
 const bar=document.createElement('div'),title=document.createElement('div'),sub=document.createElement('div');
 bar.style.cssText='background:#a21e36;letter-spacing:1.4px;padding:6px 14px;font-size:11px';
 title.style.cssText='padding:9px 14px 2px;font-size:16px';sub.style.cssText='padding:0 14px 10px;color:#b5dfed;font-size:12px';
 panel.append(bar,title,sub);
 const ring=new T.Mesh(new T.RingGeometry(1.18,1.28,48),new T.MeshBasicMaterial({color:0xffba3d,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;group.add(ring);
 const cross=new T.Group();group.add(cross);
 for(const w of [.21,.84])cross.add(new T.Mesh(new T.BoxGeometry(w,1.05-w,.12),new T.MeshBasicMaterial({color:0xffba32})));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function site(){
  const candidates=[];
  for(const r of roads){
   const [X,Z]=r.a,dx=r.b[0]-X,dz=r.b[1]-Z,L=Math.hypot(dx,dz);
   if(L<2||r.width<4||r.width>12)continue;
   for(const side of [-1,1]){
    const off=side*(r.width*.5+1.05),x=X+dx*.5+dz/L*off,z=Z+dz*.5-dx/L*off;
    const p={x,z,name:r.name},d=distance(home,p);
    if(d<45||d>650||isWater(x,z)||nearestRoad(x,z).distance<r.width*.5||world.collision.circleHits(x,z,1)||Math.abs(height(x,z)-height(X+dx*.5,Z+dz*.5))>1)continue;
    if(world.parked.some(car=>distance(car.mesh.position,p)<4))continue;
    candidates.push({...p,score:Math.abs(d-[80,165,310,480][completed%4])+Math.abs(Math.sin(Math.atan2(z-home.z,x-home.x)-completed*1.4))*35});
   }
  }
  if(!completed){
   const r=nearestRoad(home.x,home.z),d=r.distance+r.road.width*.5+1;
   for(const offset of [3.2,-3.2,4.1,-4.1]){
    const x=home.x+d*h.s+offset*h.c,z=home.z+d*h.c-offset*h.s;
    if(!isWater(x,z)&&!world.collision.circleHits(x,z,.8))return {x,z,name:r.road.name};
   }
  }
  return candidates.sort((a,b)=>a.score-b.score)[0]
 }
 function target(p,drop){
  point=p;group.position.set(p.x,height(p.x,p.z)+.05,p.z);
  ring.material.color.setHex(drop?0x46e5b5:0xffba3d);cross.children.forEach(m=>m.material.color.copy(ring.material.color));
  setRoute({x:p.x,z:p.z,name:drop?'108 • Casualty':'108 • '+p.name});
 }
 function act(){
  const pos=v.mesh.position;
  if(phase==='ready'){
   if(t-handoff<5)return toast('Handoff in progress');const p=site();if(!p)return toast('No safe pickup available');
   phase='pickup';target(p,false);
   patient??=createPerson('patient',false,{local:3,color:'#c47736'});
   group.add(patient.mesh);patient.mesh.visible=true;patient.mesh.rotation.y=Math.atan2(p.x-pos.x,p.z-pos.z);
   return toast('108 call accepted • '+p.name);
  }
  if(Math.abs(v.speed)>.48)return toast('Stop the ambulance first');
  if(phase==='pickup'){
   if(distance(pos,point)>7.5||Math.abs(pos.y-group.position.y)>3)return toast('Park within 7.5 m of the patient');
   patient.mesh.visible=false;phase='transport';target(home,true);return toast('Patient aboard • Return to casualty');
  }
  if(distance(pos,home)>4.8||Math.abs(pos.y-home.y)>2)return toast('Park in the marked casualty bay');
    escort??=createPerson('nurse',true,{local:4,color:'#1b9291',trousers:'#1b9291'});
  scene.add(patient.mesh,escort.mesh);handoff=t;
  patient.mesh.visible=escort.mesh.visible=true;
  completed++;phase='ready';mode=0;sound();point=null;group.visible=false;setRoute(null);v.fuel=100;
  toast('108 • Patient handed over to casualty staff');
 }
 function key(k,shift){
  if(k==='KeyF'){act();return true}
  if(k!=='KeyG')return false;
  mode=shift?(mode===1?0:1):(mode===2?0:2);
  if(mode===2)tone();sound();return true;
 }
 function tick(time,driver,isPaused){
  t=time;
  if(paused!==isPaused||driving!==(driver===v)){
   paused=isPaused;driving=driver===v;if(!driving)mode=0;sound()
  }
  for(const {side,light,aura} of lamp){
   const on=!!mode&&(side<0)===(Math.floor(t*4)%2===0);
   light.visible=on;aura.visible=on
  }
  if(escort&&phase==='ready'){
   const k=Math.max(0,t-handoff);
   for(const [i,it] of [patient,escort].entries()){
    it.mesh.visible=k<5;
    if(k<5){
     const u=.12+i*.78,d=9.14-k*1.45;
     it.mesh.position.set(h.x+u*h.c+d*h.s,h.y+.18,h.z-u*h.s+d*h.c);
     it.mesh.rotation.y=h.a;it.animate(1.45,t+i);
    }
   }
  }
  group.visible=!!point;
  if(point){
   cross.position.y=2.55+.12*Math.sin(3*t);cross.rotation.y=t*1.7;
   if(phase==='pickup'){patient.animate(0,t);patient.arms[0].rotation.x=2.41+.23*Math.sin(t*4);patient.elbows[0].rotation.x=.46}
  }
  panel.hidden=!driving||paused;if(panel.hidden)return;
  const pos=v.mesh.position,d=point?distance(pos,point):0,drop=phase==='transport';
  const angle=point?Math.atan2(point.x-pos.x,-(point.z-pos.z))+v.mesh.rotation.y:0;
  const arrow='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)+16)%8];
  bar.textContent='KANIV  108     /     '+['STANDBY','LIGHTS','SIREN + LIGHTS'][mode]+'     /     '+completed+' DONE';
  title.textContent=point?(drop?'Casualty • Patient aboard':dispatches[completed%4])+'   '+arrow+' '+Math.ceil(d)+' m':t-handoff<5?'Casualty handoff • Patient received':'F   Accept emergency call';
  sub.textContent=point?(d<=(drop?4.8:7.5)?(Math.abs(v.speed)>.48?'Space   Brake to a stop':drop?'F   Hand over patient':'F   Load patient'):(drop?'Government Hospital':point.name))+'   ·   G   Siren':'G   Siren    ·    Shift + G   Lights    ·    E   Exit';
 }
 return {v,tick,key,get state(){return {phase,completed,mode,point,audio:audio?.state,volume:gain?.gain.value,lit:lamp.filter(m=>m.light.visible).map(m=>m.side)}}}
}

