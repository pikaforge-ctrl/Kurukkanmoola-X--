import * as T from 'three';
import {box,beam,roof,sign,mat,sphere,cylinder,materials as M} from '../materials.js';
import {createPerson,createVehicle} from '../entities.js';
import {poseRider} from './metro-commuters.js';

export function terminal(scene,world,toast,pay){
 const s=world.town.bus;
 if(!s)return null;
 const root=new T.Group(),detail=new T.Group(),fans=[],actions=[],fleet=[];
 root.position.set(s.x,s.y,s.z);root.rotation.y=s.rot;scene.add(root);root.add(detail);
 root.updateMatrixWorld();
 const point=(x,z,y=0)=>root.localToWorld(new T.Vector3(x,y,z));
 // Keep the reservation throughout procedural generation, then open the plaza.
 const C=world.collision;
 for(const list of [C.all,...C.grid.values()]){
  const i=list.findIndex(o=>o.ref==='busStand');if(i>=0)list.splice(i,1);
 }
 function solid(x,z,w,d,h){
  const p=point(x,z);C.add({x:p.x,z:p.z,w,d,height:h,rot:s.rot,baseY:s.y,kind:'terminal'});
 }
 const yellow=mat(0xf7aa20),red=mat(0x802c22),cream=mat(0xffedc1),light=new T.MeshStandardMaterial({emissive:0xffda91});
 const B=(x,y,z,w,h,d,m,parent=root)=>box(parent,w,h,d,x,y,z,m);
 const label=(x,y,z,w,h,text,c)=>sign(root,text,w,h,x,y,z,c);
 const action=(x,z,title,run,r=1.65)=>actions.push({p:point(x,z),title,run,r});
 B(0,-.06,0,44,.15,28,M.road);
 B(0,.04,-11,44,.1,6,M.paving);
 roof(root,30,5.3,4.25,0,-11);
 for(let x=-15;x<=15;x+=6){
  for(const z of [-13.5,-8.5]){
   B(x,2,z,.38,4.3,.38,cream);B(x,.56,z,.42,1.12,.42,red);solid(x,z,.42,.42,4);
  }
  if(x===15)continue;
  B(x+3,3.99,-8.75,2.4,.08,.1,light);
  const g=new T.Group();root.add(g);fans.push(g);g.position.set(x+3,3.54,-11);
  cylinder(g,.05,.05,.6,0,.3,0);
  for(let k=0;k<3;k++){let a=k*2*Math.PI/3;B(.5*Math.cos(a),0,-.5*Math.sin(a),.88,.06,.16,M.black,g).rotation.y=a;}
 }
 B(0,4.94,-7.62,13,1.9,.18,M.wood);
 label(0,4.94,-7.51,12.75,1.76,'കുറുക്കൻമൂല ബസ് സ്റ്റാൻഡ്\nKURUKKANMOOLX BUS STAND','#103c42');
 for(let i of [-1,1]){
  beam(root,[0,7.9,-7.5],[i*7,5.76,-7.5],.15,M.wood);
  B(i*3.5,6.85,-8.65,7.45,.18,2.8,M.roof).rotation.z=-i*.30;
 }
 let seat=null,ride=null;
 const stops=['പാലാ · PALA','കോട്ടയം · KOTTAYAM','കൊച്ചി · KOCHI','തൊടുപുഴ · THODUPUZHA'];
 for(let i=0;i<4;i++){
  const x=i*6-9;
  label(x,3.62,-7.68,3.65,1.05,(i+1)+'\n'+stops[i]);
  B(x,.033,4.2,4,.018,.13,M.mark);
  B(x,.55,-11.9,3,.13,.55,M.steel);B(x,.89,-12.17,3,.6,.08,M.steel);
  for(let a of [-1,1])B(x+a,.29,-11.9,.1,.55,.39,M.black);
  solid(x,-11.9,3,.6,1.2);
  action(x,-11,'Sit on bench',()=>seat=point(x,-11.78,.12),2);
 }
 for(let x=-12;x<=12;x+=6){
  for(let k=0;k<11;k++)B(x,.088,k-7,.45,.15,1,k%2?yellow:M.black);
  for(let a of [-1,1])B(x+a*.79,.028,-2,.1,.02,11,M.mark);
 }
 for(const [x,text] of [[-3,'OUT'],[7,'IN']]){
  B(x,-.067,18,6,.15,9,M.road);
  const l=label(x,.045,12,3,1.35,text,'#474b49');l.rotation.x=-Math.PI/2;
 }
 const people=[];
 function person(x,z,f=false,role='traveller'){
  const p=createPerson(role,f);detail.add(p.mesh);p.mesh.position.set(x,.075,z);p.mesh.rotation.y=Math.PI;
  if(role==='traveller')cylinder(p.mesh,.19,.255,.8,0,.53,0,f?red:cream);
  people.push(p);return p;
 }
 function stall(x,z,w,name,color){
  B(x,1.55,z-1.35,w,3.1,.16,cream);solid(x,z-1.35,w,.18,3);
  B(x,.53,z+.74,w-.45,1,.8,M.wood);solid(x,z+.74,w-.45,.8,1.1);
  for(let a of [-1,1]){B(x+a*(w/2-.1),1.5,z+.84,.15,3,.15,M.wood);solid(x+a*(w/2-.1),z+.84,.15,.15,3)}
  roof(root,w,2.8,3.15,x,z);label(x,2.61,z+1.48,w,.88,name,color);
  B(x,2.82,z+.55,w*.6,.07,.08,light);
  for(let k=0;k<6;k++)B(x+(k-2.5)*w/8,1.2,z+.75,.29,.32,.33,[yellow,red,M.blue][k%3],detail);
 }
 stall(18.6,-10.6,5.4,'ചായക്കട\nTEA STALL · ₹10','#723629');
 person(18.6,-10.65,false,'worker');
 B(17.55,1.39,-9.82,1.95,.72,.89,M.glass,detail);
 for(let k=0;k<12;k++){
  sphere(detail,16.82+k%4*.45,1.12+Math.floor(k/4)*.21,-9.48,.16,.08,k<6?.15:.075,yellow);
  sphere(detail,20+(k%3)*.15,2.28-Math.floor(k/3)*.17,-9.48,.07,.16,.07,yellow).rotation.z=.55;
 }
 const steam=[];
 for(let k=0;k<3;k++){cylinder(detail,.09,.06,.18,19+k*.25,1.13,-9.55,M.steel);steam.push(sphere(detail,19+k*.25,1.3,-9.55,.05,.13,.05,new T.MeshBasicMaterial({transparent:true,opacity:.25})))}
 action(18.6,-8.65,'Tea · ₹10',async()=>say(await pay(10)?'ചായ റെഡി!  ·  Enjoy your tea':'Not enough cash'),2.7);
 stall(-18.6,-11.5,5,'ടിക്കറ്റ്\nTICKETS','#174f53');
 label(-13.44,1.98,-12.9,2.42,1.55,'01 Pala   02 Kottayam\n03 Kochi   04 Thodupuzha');
 action(-18.6,-9.2,'Route information',()=>say('കോട്ടയം ബസ് രണ്ടാം പ്ലാറ്റ്ഫോമിൽ · Kottayam, bay 2'),2.4);
 for(let [x,z,name,c] of [[-18.7,-6,'ബേക്കറി\nBAKERY','#992d38'],[-18.7,-1,'മെഡിക്കൽ\nPHARMACY','#146256'],[18.7,-5,'ലോട്ടറി\nLOTTERY','#b74722'],[18.7,0,'പലചരക്ക്\nGROCERY','#24577b']])stall(x,z,5,name,c);
 for(let a of [-1,1]){B(19+a*1.45,1.4,5,.16,2.8,3,cream);solid(19+a*1.45,5,.16,3,3)}
 B(19,1.4,3.5,3,2.8,.16,cream);solid(19,3.5,3,.16,3);roof(root,3,3,2.86,19,5);
 label(19,2.35,6.62,3,.65,'ശൗചാലയം · WC');B(19,.34,4.1,.5,.64,.8,M.white);solid(19,4.1,.5,.8,.7);
 const auto=createVehicle('auto');auto.mesh.position.copy(point(10.7,8));auto.mesh.rotation.y=s.rot+Math.PI;scene.add(auto.mesh);fleet.push(auto);
 person(11.95,8,false,'driver');
 for(let x of [-10.6,1.6,7.45,13])person(x,-9.6,x>0);
 const walker=person(-4.74,-9.5,true),guard=person(-5.35,1,false,'driver');
 action(13,-9.6,"Talk · യാത്രക്കാരൻ",()=>say("പാലായ്ക്കുള്ള ബസ് ഒന്നാം പ്ലാറ്റ്ഫോമിലാണ് · Pala departs from bay 1"));
 action(-10.6,-9.6,"Talk · യാത്രക്കാരൻ",()=>say("ചായ കുടിച്ചോ? · Have you had tea?"));
 const bus=createVehicle('private',0x098787);fleet.push(bus);scene.add(bus.mesh);bus.visual.add(world.createRider(bus.kind,bus.spec));
 const lamps=[];
 for(let x of [-13,13]){
  const l=new T.PointLight(0xffd59c,0,13);root.add(l);lamps.push(l);l.position.set(x,3,-8);
  cylinder(root,.07,.12,6,x,3,12);solid(x,12,.24,.24,6);B(x,6,12,.45,.13,1.2,light);
 }
 beam(root,[-13,5.9,12],[13,5.9,12],.022,M.black);
 const water=mat(0x717e86,.04,.48),pools=[];
 // Share draw calls for repeated masonry, kerbs, beams and platform fixtures.
 for(const x of [-21.6,21.6]){
  const z=10;solid(x,z,.4,.4,8);beam(root,[x,0,z],[x-.6,8,z],.2,M.trunk);
  for(let k=0;k<10;k++){let a=k*.628;const leaf=sphere(detail,x-.6+Math.cos(a)*1.55,8+Math.sin(k*5)*.4,z+Math.sin(a)*1.55,2.1,.095,.4,k%2?M.leaf:M.leafLight);leaf.rotation.order="YXZ";leaf.rotation.y=-a;leaf.rotation.z=-.18+Math.sin(k*5)*.25}
  for(let k=0;k<7;k++){const leaf=sphere(detail,x+Math.cos(k)*.65,1.2,z+Math.sin(k)*.65,1,.075,.27,M.leafLight);leaf.rotation.order="YXZ";leaf.rotation.y=-k;leaf.rotation.z=.6}
 }
 B(0,5.84,-8.7,12,.14,2.4,M.wood);
 for(let j=0;j<12;j++)B(0,5.92+.15*j,-7.8,12-j,.16,.12,M.wood);
 const tile=M.roof.clone();tile.color.set(0xff6438);
 for(const m of root.children)if(m.material===M.roof)m.material=tile;
 for(const v of [bus,...world.parked]){
  if(!['private','swift'].includes(v.kind)||(v!==bus&&v.mesh.position.distanceTo(root.position)>16))continue;
  const z=-v.length/2-.085,w=v.spec.width;
  const stripe=v.kind==='swift'?yellow:cream;
  B(0,1.4,z,w*.98,.11,.05,stripe,v.visual);
  for(let k=0;k<4;k++)B(0,.82+k*.11,z-.03,w*.46,.06,.04,M.black,v.visual);
  for(const side of [-1,1]){
   B(side*w*.36,.87,z-.05,.43,.22,.08,light,v.visual);
   B(side*w*.54,2.32,z+.02,.18,.35,.18,M.black,v.visual);
   B(side*w*.507,1.37,0,.035,.12,v.length*.99,stripe,v.visual);
   B(side*w*.507,1.1,1,.04,.25,4,yellow,v.visual).rotation.x=.12;
  }
  B(0,.56,z-.07,.6,.2,.04,yellow,v.visual);
  B(0,2.22,z,.045,1.14,.04,M.black,v.visual);
  sign(v.visual,v.kind==='swift'?'SWIFT':'മലബാർ   MALABAR',2.28,.42,0,2.87,z-.04,'#782441').rotation.y=Math.PI;
 }
 const batches=new Map();
 for(const m of root.children){
  if(!m.isMesh||m.geometry.type!=='BoxGeometry')continue;
  if(!batches.has(m.material))batches.set(m.material,[]);
  batches.get(m.material).push(m);
 }
 for(const [material,parts] of batches){
  if(parts.length<3)continue;
  const group=new T.InstancedMesh(parts[0].geometry,material,parts.length);
  parts.forEach((m,i)=>{m.updateMatrix();group.setMatrixAt(i,m.matrix);root.remove(m)});
  group.castShadow=group.receiveShadow=true;root.add(group);
 }
 for(let x of [-8,1,10])pools.push(sphere(root,x,.023,8,2,.009,.8,water));
 // A short shuttle leaves nose first and backs into its assigned bay.
 const path=new T.CatmullRomCurve3([[-3,-2],[-3,5],[-3,11],[-3,15],[-2,18],[0,20]].map(([x,z])=>point(x,z)));
 const taxiPath=new T.CatmullRomCurve3([[10.7,8],[10.3,12],[9,17],[9,21]].map(([x,z])=>point(x,z)));
 let clock=0,taxi=0,audio,engine;
 function tone(hz,duration,type='sine'){
  if(!audio)return;
  const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=hz;
  g.gain.value=.035;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);
  o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration);
 }
 function say(msg){
  toast(msg);
  const voice=window.speechSynthesis?.getVoices().find(v=>v.lang.startsWith('ml'));
  if(voice){const u=new SpeechSynthesisUtterance(msg.split('·')[0]);u.voice=voice;speechSynthesis.speak(u)}
 }
 function move(v,path,u,player){
  const p=path.getPointAt(u),a=path.getTangentAt(u),half=v.length/2;
  const near=(q,r)=>Math.abs((q.x-p.x)*a.x+(q.z-p.z)*a.z)<half+r&&Math.abs((q.x-p.x)*a.z-(q.z-p.z)*a.x)<v.spec.width/2+r;
  if(ride!==v&&near(player,.48))return false;
  for(const other of [...fleet,...world.parked,...world.traffic]){
   if(other===v||!other.mesh.visible)continue;
   const q=other.mesh.position,b=other.mesh.rotation.y;
   if(q.distanceToSquared(p)>225)continue;
   for(let i=-1;i<=1;i++)if(near({x:q.x+i*Math.sin(b)*other.length*.34,z:q.z+i*Math.cos(b)*other.length*.34},other.spec.width*.55))return false;
  }
  for(const n of world.npcs)if(n.mesh.visible&&near(n.mesh.position,.36))return false;
  for(let i=-1;i<=1;i++)if(C.circleHits(p.x+i*a.x*(half-1),p.z+i*a.z*(half-1),v.spec.width*.51))return false;
  v.mesh.position.copy(p);v.mesh.rotation.y=Math.atan2(-a.x,-a.z);return true;
 }
 bus.mesh.position.copy(point(-3,-2));bus.mesh.rotation.y=s.rot+Math.PI;
 function context(p){
  if(seat)return {title:'Stand up',run:()=>{p.copy(point(seatX,-10.8));seat=null}};
  if(ride)return {title:'Leave at stand',run:()=>{if(ride===bus&&clock>=16||ride===auto&&taxi>0)return toast('Wait for the return stop');exit(p)}};
  if(clock<16&&p.distanceTo(point(-4.9,1.3))<2.25)return {title:'Board bay 2 · local loop',run:()=>{ride=bus;say('യാത്രക്കാരുടെ ശ്രദ്ധയ്ക്ക് · Local shuttle')}};
  if(!taxi&&p.distanceTo(point(10.7,8))<2.8)return {title:'Hire auto · ₹30',run:async()=>{if(await pay(30)){ride=auto;taxi=.001}else toast('Not enough cash')}};
  return actions.find(a=>a.p.distanceTo(p)<a.r);
 }
 let seatX;
 function exit(p){p.copy(ride===bus?point(-4.9,1.3):point(9.2,8));ride=null}
 function step(dt,p,avatar){
  if(p.distanceToSquared(root.position)>180*180&&!ride){if(engine)engine.gain.value=0;return}
  if(!audio&&navigator.userActivation?.hasBeenActive&&window.AudioContext){
   audio=new AudioContext();engine=audio.createGain();engine.gain.value=0;
   const o=audio.createOscillator();o.type='triangle';o.frequency.value=68;o.connect(engine).connect(audio.destination);o.start();
  }
  const next=clock+dt,u=Math.max(0,1-Math.abs(next-25)/9);
  if(next<=16||move(bus,path,u,p)){
   if(p.distanceTo(root.position)<36&&clock<15&&next>=15)tone(1420,.4);
   if(p.distanceTo(root.position)<36&&clock<16&&next>=16){tone(335,.5,'square');tone(421,.45)}
   clock=next;
   if(clock>=34){clock=0;if(ride===bus)exit(p);if(p.distanceTo(root.position)<32)say('കോട്ടയം ബസ് രണ്ടാം പ്ലാറ്റ്ഫോമിൽ · Bay 2 ready')}
  }
  if(engine)engine.gain.value=clock>16&&p.distanceTo(root.position)<30?.038:0;
  if(taxi&&move(auto,taxiPath,Math.max(0,1-Math.abs(taxi+dt-6)/6),p)){taxi+=dt;if(taxi>=12){taxi=0;exit(p)}}
  walker.mesh.visible=clock<13;walker.mesh.position.x=-4.74+.59*Math.max(0,Math.min(1,clock-12));walker.mesh.position.z=-9.5+Math.min(1,clock/12)*10.8;walker.animate(1.6,clock);
  if(seat||ride){p.copy(seat||ride.mesh.position);if(ride)p.y+=ride===bus?1.25:.45;avatar.visible=!ride;poseRider(avatar,true);return true}
  return false;
 }
 return {fleet,step,context,active:()=>!!(seat||ride),use(p,avatar){
  const a=context(p);if(!a)return false;
  a.run();if(seat)seatX=root.worldToLocal(seat.clone()).x;
  if(!seat&&!ride){avatar.visible=true;poseRider(avatar,false)}
  return true;
 },draw(t,pos,night,rain){
  const d=pos.distanceTo(root.position);root.visible=d<360;detail.visible=d<70;
  for(const v of fleet)v.mesh.visible=d<180;
  if(d>360)return;
  for(const g of fans)g.rotation.y=t*5;
  for(let i=0;i<3;i++)steam[i].position.y=1.3+(t*.35+i*.16)%.48;
  for(const l of lamps)l.intensity=night&&d<65?25:0;
  light.emissiveIntensity=night?3:.65;
  for(const pool of pools)pool.visible=rain;
 }};
}
