import * as THREE from 'three';
import {METRO_FARE} from './railway.js';

export const METRO_STAGE_Y=3200;
const Y=METRO_STAGE_Y;

export function createMetroInterior(scene,railway,createPerson){
 const root=new THREE.Group();root.position.y=Y;root.visible=false;scene.add(root);
 const stationShell=new THREE.Group();root.add(stationShell);
 const cube=new THREE.BoxGeometry(1,1,1),mats=new Map(),batches=new Map();
 function mat(color){if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.72}));return mats.get(color);}
 const steel='#537482',silver='#a5b8bf',teal='#168e9d',navy='#17324b',yellow='#efc346',floor='#8d9da0',glass='#32586a';
 function box(color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  if(!batches.has(color))batches.set(color,[]);
  const o=new THREE.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();batches.get(color).push(o.matrix.clone());
 }
 function sign(x,y,z,w,h,lines,rotation=0){
  const cv=document.createElement('canvas');cv.width=768;cv.height=256;const ctx=cv.getContext('2d');
  function draw(text){
   ctx.fillStyle=navy;ctx.fillRect(0,0,768,256);ctx.fillStyle=yellow;ctx.fillRect(0,0,12,256);
   ctx.textAlign='center';ctx.fillStyle='#e7f6f3';ctx.font='bold 46px Arial';ctx.fillText(text[0],390,86);
   ctx.fillStyle='#70dfdf';ctx.font='30px Arial';ctx.fillText(text[1]||'',390,174);
  }
  draw(lines);const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
  m.position.set(x,y,z);m.rotation.y=rotation;stationShell.add(m);
  return text=>{draw(text);tex.needsUpdate=true;};
 }
 // Concourse and platform, tactile paving and platform edge.
 box(floor,-1.85,-.18,0,8.3,.36,40);
 box(yellow,2.07,.015,0,.4,.03,39.5);
 box(yellow,-3,.015,-14,.38,.03,10);
 for(let z=-19;z<20;z+=1)box('#a9b7b7',-1.8,.006,z,8.1,.008,.018);
 // Curved metal canopy with transverse steel ribs and columns.
 for(let k=0;k<14;k++){
  const x=-6.3+k*1.04, x1=x+1.04;
  const h=t=>5.1+1.5*(1-((t+.6)/7.6)**2);
  const a=Math.atan2(h(x1)-h(x),1.04),hh=(h(x1)+h(x))/2;
  box(teal,(x+x1)/2,hh,0,1.08,.15,40,0,0,a);
  for(let z=-19;z<=19;z+=6)box(steel,(x+x1)/2,hh-.18,z,1.08,.14,.15,0,0,a);
 }
 for(let z=-19;z<=19;z+=6){
  box(steel,-6,2.5,z,.24,5,.24);
  box(silver,-5.35,4.55,z,1.7,.14,.14,0,0,-.5);
  box('#c9f2ed',-2,5.85,z,2,.07,.19);
 }
 // Rear glazed wall, handrail and blue stairs down to the entrance.
 for(let z=-18;z<20;z+=3){
  box(glass,-6.15,2.6,z,.06,3.6,2.75);
  box(silver,-6.1,2.6,z-1.43,.12,4.5,.1);
 }
 box(steel,-6,1,0,.12,.12,40);
 for(let i=0;i<12;i++){
  box('#2879af',-3,-.16-i*.24,-20.3-i*.36,3.2,.24,.4);
  box(yellow,-3,-.025-i*.24,-20.15-i*.36,3.2,.025,.06);
 }
 for(const x of [-4.65,-1.35]){
  box(silver,x,-.2,-22.4,.1,.1,5,-.55);
 }
 // Fare gates and ticket reader.
 for(const x of [-5.4,-1.4,.2]){
  box(silver,x,.52,-11,.42,1.04,1.5);
  box(teal,x,1.07,-11,.44,.1,1.35);
  box(yellow,x,1.14,-11.45,.25,.045,.26);
 }
 box(navy,-4.8,1.2,-12.5,.45,2.4,.45);
 sign(-3,3.1,-11,3.8,1.2,['KMMR  •  ENTRY','Ticket ₹5  /  E to tap'],Math.PI);
 sign(-3,2.7,-19,3.8,1.25,['EXIT  ↓','Kurukkanmoola Metro'],Math.PI);
 sign(0,4.5,16,5,1.5,['PLATFORM  1','KMMR  •  City service'],Math.PI);
 const board=sign(-5.9,3,1,4.2,1.4,['KMMR','Next train'],Math.PI/2);
 // Train interior alongside the platform. The opening is at z=0.
 const train=new THREE.Group();root.add(train);
 // Separate meshes for the train so it can disappear when the service leaves.
 const trainBoxes=[];
 function tb(color,x,y,z,w,h,d){trainBoxes.push({color,x,y,z,w,h,d});}
 tb(floor,4,-.05,0,3.2,.1,36);
 tb(silver,4,3.25,0,3.3,.22,36);
 tb(teal,5.6,.45,0,.14,.9,36);
 tb(teal,2.42,.4,-9.8,.13,.8,15.5);tb(teal,2.42,.4,9.8,.13,.8,15.5);
 for(let z=-16;z<=16;z+=4){
  tb(silver,5.57,2,z,.13,2.5,.15);
  tb(glass,5.58,1.95,z+1.8,.08,1.8,3.45);
  if(Math.abs(z)>2){tb(glass,2.43,1.95,z,.08,1.8,2.9);tb(silver,2.43,2,z-1.55,.14,2.5,.12);}
  tb(teal,5.05,.52,z, .65,.16,2.5);
  tb(silver,4.25,2.85,z,.07,.8,.07);
 }
 for(const z of [-17.9,17.9])tb(teal,4,1.6,z,3.2,3.2,.16);
 for(const b of trainBoxes){
  const m=new THREE.Mesh(cube,mat(b.color));m.position.set(b.x,b.y,b.z);m.scale.set(b.w,b.h,b.d);train.add(m);
 }
 // Carriage fittings inspired by the reference interior.
 const chrome=new THREE.MeshStandardMaterial({color:'#aebfc2',metalness:.72,roughness:.24});
 const seatMat=new THREE.MeshStandardMaterial({color:'#21b8bd',roughness:.32});
 const gripMat=new THREE.MeshStandardMaterial({color:'#23b8c4',roughness:.43});
 const rodGeo=new THREE.CylinderGeometry(1,1,1,10);
 const seatGeo=new THREE.SphereGeometry(1,12,8);
 function rod(x,y,z,rad,height){
  const m=new THREE.Mesh(rodGeo,chrome);m.position.set(x,y,z);m.scale.set(rad,height,rad);train.add(m);return m;
 }
 for(const x of [3.15,4.85]){
  const rail=rod(x,2.94,0,.035,34);rail.rotation.x=Math.PI/2;
  for(let z=-15;z<=15;z+=3){
   rod(x,2.74,z,.018,.35);
   const grip=new THREE.Mesh(new THREE.TorusGeometry(.14,.035,7,16),gripMat);
   grip.position.set(x,2.46,z);train.add(grip);
  }
 }
 for(let z=-15;z<=15;z+=3){
  if(Math.abs(z)<2.5)continue;
  for(const x of [2.78,5.22]){
   const seat=new THREE.Mesh(seatGeo,seatMat);seat.scale.set(.37,.13,1.34);seat.position.set(x,.53,z);train.add(seat);
   const back=new THREE.Mesh(seatGeo,seatMat);back.scale.set(.12,.48,1.34);back.position.set(x+(x<4?-.23:.23),.85,z);train.add(back);
  }
 }
 for(const z of [-12,-4,4,12])rod(4,1.6,z,.04,3.1);
 const lightMat=new THREE.MeshBasicMaterial({color:'#e1f8f4'});
 for(const x of [3.25,4.75]){
  const strip=new THREE.Mesh(cube,lightMat);strip.position.set(x,3.1,0);strip.scale.set(.14,.045,35);train.add(strip);
 }
 // Window scenery scrolls during travel.
 const cv=document.createElement('canvas');cv.width=1024;cv.height=256;const ctx=cv.getContext('2d');
 ctx.fillStyle='#9dc9d6';ctx.fillRect(0,0,1024,256);
 ctx.fillStyle='#779c7e';ctx.beginPath();ctx.moveTo(0,180);
 for(let x=0;x<=1024;x+=8)ctx.lineTo(x,143+20*Math.sin(x*.014)+13*Math.sin(x*.032));
 ctx.lineTo(1024,256);ctx.lineTo(0,256);ctx.fill();
 for(let i=0;i<30;i++){const x=i*37%1024,h=12+(i*23%45);ctx.fillStyle=i%2?'#77878a':'#a0a9a2';ctx.fillRect(x,190-h,18,h);}
 ctx.fillStyle='#476b4a';ctx.fillRect(0,208,1024,48);
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=THREE.RepeatWrapping;
 const view=new THREE.Mesh(new THREE.PlaneGeometry(34,1.65),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
 view.position.set(5.525,1.95,0);view.rotation.y=-Math.PI/2;train.add(view);
 for(const [color,transforms] of batches){
  const m=new THREE.InstancedMesh(cube,mat(color),transforms.length);transforms.forEach((t,i)=>m.setMatrixAt(i,t));stationShell.add(m);
 }
 const leftView=new THREE.Mesh(new THREE.PlaneGeometry(34,1.65),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
 leftView.position.set(2.52,1.95,0);leftView.rotation.y=Math.PI/2;train.add(leftView);
 const hemi=new THREE.HemisphereLight('#d6e9f2','#c8c5b6',1.5);root.add(hemi);
 const light=new THREE.DirectionalLight('#fff4de',1.4);light.position.set(0,8,4);root.add(light);
 const people=[];
 if(createPerson)for(let i=0;i<3;i++){
  const p=createPerson('resident',i%2===0);p.mesh.position.set(-4+i*1.7,0,4+i*4);p.mesh.rotation.y=i;stationShell.add(p.mesh);people.push(p);
 }
 const state={active:false,station:0,paid:false,train:null};
 function enter(index){state.active=true;state.station=index;state.paid=false;state.train=null;root.visible=true;return new THREE.Vector3(-3,Y,-17);}
 function exit(){state.active=false;state.paid=false;state.train=null;root.visible=false;}
 function available(time){for(let t=0;t<2;t++){const s=railway.service(time,t);if(s.stopped&&s.index===state.station)return t;}return null;}
 function canMove(x,z){
  if(x< -5.8||x>5.25||z< -19.4||z>19.4)return false;
  if(!state.paid&&z> -11.8)return false;
  if(state.train!==null)return x>=2.55&&z>=-17.5&&z<=17.5;
  if(x>2.25)return false;
  return true;
 }
 function prompt(p,time){
  const z=p.z,x=p.x;
  if(state.train!==null){
   const s=railway.service(time,state.train);
   return s.stopped&&x<3.3&&Math.abs(z)<2.2?'<kbd>E</kbd> Exit train · '+railway.stations[s.index].name:'On KMMR · '+(s.stopped?'Doors open':'Next stop '+railway.stations[(s.index+1)%18].name);
  }
  if(z< -16&&x<-.8)return '<kbd>E</kbd> Exit station';
  if(!state.paid&&Math.abs(z+11)<2.1)return '<kbd>E</kbd> Buy ticket · ₹5';
  const t=available(time);
  if(state.paid&&x> .6&&Math.abs(z)<2.5&&t!==null)return '<kbd>E</kbd> Board KMMR';
  const svc=[0,1].map(t=>({t,...railway.service(time,t)}));
  const here=svc.find(s=>s.stopped&&s.index===state.station);
  return here?'KMMR · Doors open · '+Math.ceil(here.remaining)+'s':'KMMR · Waiting for train';
 }
 function action(p,time,spend){
  if(state.train!==null){
   const s=railway.service(time,state.train);
   if(s.stopped&&p.x<3.3&&Math.abs(p.z)<2.2){state.station=s.index;state.train=null;state.paid=false;return {type:'platform',position:new THREE.Vector3(1.3,Y,0)};}
   return {type:'wait'};
  }
  if(p.z< -16&&p.x<-.8)return {type:'exit',station:state.station};
  if(!state.paid&&Math.abs(p.z+11)<2.1){if(spend(METRO_FARE)){state.paid=true;return {type:'paid'};}return {type:'poor'};}
  const t=available(time);
  if(state.paid&&p.x>.6&&Math.abs(p.z)<2.5&&t!==null){state.train=t;return {type:'board',position:new THREE.Vector3(3.4,Y,0)};}
  return {type:'wait'};
 }
 function update(time){
  if(!state.active)return;
  const t=available(time);train.visible=state.train!==null||t!==null;
  const riding=state.train!==null,svcRide=riding?railway.service(time,state.train):null;
  stationShell.visible=!riding||svcRide.stopped;leftView.visible=riding&&!svcRide.stopped;
  const svc=[0,1].map(t=>railway.service(time,t)).find(s=>s.stopped&&s.index===state.station);
  board([railway.stations[riding?svcRide.index:state.station].name,(riding?svcRide:svc)?.stopped?'Doors open · '+Math.ceil((riding?svcRide:svc).remaining)+'s':'Next KMMR service']);
  tex.offset.x=state.train===null?0:railway.service(time,state.train).distance/130;
  const platformService=[0,1].map(t=>railway.service(time,t)).find(s=>s.stopped&&s.index===(riding?svcRide.index:state.station));
  people.forEach((person,i)=>{
   const startX=-4+i*1.7,startZ=4+i*4;
   const progress=platformService?Math.min(1,Math.max(0,(30-platformService.remaining-i*2)/20)):0;
   person.mesh.visible=progress<.97;
   const a=Math.min(1,progress*1.3),b=Math.max(0,(progress-.77)/.23);
   const x=THREE.MathUtils.lerp(startX,1.4,a)+b*2;
   const z=THREE.MathUtils.lerp(startZ,0,a);
   person.mesh.position.set(x,0,z);
   person.mesh.rotation.y=Math.atan2(-(1.4-startX),startZ);
   person.animate?.(progress>0&&progress<1?2:0,time*4);
  });
 }
 return {state,enter,exit,canMove,prompt,action,update,floorY:Y};
}
