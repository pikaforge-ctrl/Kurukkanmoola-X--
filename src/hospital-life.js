import * as T from 'three';
import {createPerson} from './entities.js';

export function installLife(root,hospital){
 const {x,y,z,c,s}=hospital, floor=3.89, people=[],beds=[],screens=[],actions=[], props=[];
 const hall=new T.Group();root.add(hall);
 const local=p=>[(p.x-x)*c-(p.z-z)*s,(p.x-x)*s+(p.z-z)*c,p.y-y];
 const cube=new T.BoxGeometry(),mats=new Map();
 function part(parent,u,h,v,w,t,d,color){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.26}));
  const m=new T.Mesh(cube,mats.get(color));m.position.set(u,h,v);m.scale.set(w,t,d);parent.add(m);return m;
 }
 function line(parent,points,color,r=.011){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  const mesh=new T.Mesh(new T.TubeGeometry(path,20,r,6,false),new T.MeshStandardMaterial({color}));parent.add(mesh);return mesh;
 }
 const glow=new Map();
 function person(role,female,index,color,u,v,h,yaw,pose,extra={}){
  const medic=role==='doctor'||role==='nurse';
  const obj=createPerson(role,female,{local:index,color,trousers:role==='nurse'?color:role==='patient'?'#86aab2':'#374657',hair:female?(medic?'Bun':'Braid'):index%2?'Waves':'Short'});
  const m=obj.mesh;m.name=role+' • '+pose;m.position.set(u,h,v);m.rotation.y=yaw;hall.add(m);
  m.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;const brighten=mat=>{if(!mat.emissive)return mat;if(!glow.has(mat)){const clone=mat.clone();clone.emissive.copy(mat.color);clone.emissiveIntensity=.32;glow.set(mat,clone)}return glow.get(mat)};o.material=Array.isArray(o.material)?o.material.map(brighten):brighten(o.material)});
  const b=obj.visual;
  if(medic){
   part(b,.109,1.31,-.14,.09,.108,.012,0xf3fbfa);part(b,.109,1.35,-.15,.09,.026,.009,0x096884);
   part(b,.11,1.303,-.152,.054,.011,.004,0x153756);
   if(role==='doctor'){
    line(b,[[-.114,1.22,-.159],[-.15,1.37,-.145],[-.105,1.526,-.07],[0,1.53,.067],[.1,1.526,-.07],[.134,1.4,-.15],[.055,1.16,-.18]],0x163643,.014);
    part(b,.055,1.16,-.18,.064,.063,.027,0x869eaa);
    for(const i of [-1,1])part(b,i*.103,1.005,-.124,.124,.114,.018,0xdfe7ed);
   }
  }
  if(pose==='seated'||pose==='desk'){
   const lap=b.getObjectByName('metro-lap');lap.visible=true;obj.legs.forEach(j=>j.visible=false);m.position.y=h-.85*b.scale.y;
  }
  if(pose==='rest'){
   m.rotation.set(-Math.PI/2+.065,Math.PI,0);m.scale.set(.94,1,.94);obj.ankles.forEach(j=>j.rotation.x=-.98);
   part(hall,u,h+.052,v-.55,.99,.22,.96,extra.upper?0x6da6a7:0x87b3c4);
   part(hall,u,h+.17,v-.99,1.035,.033,.1,0xe1f2ec);
  }
  if(pose==='rounds'||pose==='chart'){
   part(b,0,1.141,-.343,.324,.035,.251,0x235276).rotation.x=-.22;
   part(b,0,1.166,-.344,.29,.015,.22,0xffffff).rotation.x=-.22;
  }
  const it={obj,m,pose,u,v,yaw,h,role,phase:people.length*1.89,...extra};people.push(it);return it;
 }
 const dark='#061827';
 function screen(u,v,h,w,d,draw){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=Math.round(384*d/w);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tex}));
  m.position.set(u,h,v);hall.add(m);screens.push(t=>{const g=canvas.getContext('2d');g.fillStyle=dark;g.fillRect(0,0,384,canvas.height);draw(g,t);tex.needsUpdate=true});
 }
 function print(g,str,u,v,size,col='#e4fafc'){g.font='bold '+size+'px Arial';g.fillStyle=col;g.fillText(str,u,v)}
 function wave(g,t,h,resp,col,rate){
  g.beginPath();g.strokeStyle=col;g.lineWidth=4;
  for(let j=0;j<242;j++){
   const k=((j/74-t*rate)%1+1)%1;
   const f=resp?Math.sin(k*Math.PI*2)*18:Math.exp(-((k-.28)**2)*1100)*43-Math.exp(-((k-.34)**2)*800)*14+Math.exp(-((k-.6)**2)*110)*8;
   g.lineTo(12+j,h-f)
  }g.stroke()
 }
 let token=47,clock=10,now=0,selected=null,last=-1,initialized=false;
 function machine(u,level,kind,n){
  const upper=level>1,icu=kind==='ICU',v=upper?-5.4:-5.32;
  const state={u,v,level,kind,n,fluid:.92-.06*n,air:.95,chart:[],mode:0,heart:74,oxygen:98,breath:16};beds.push(state);
  const pole=u+(upper?-.88:.93),H=upper?level+2.08:2.27;
  const bag=part(hall,pole,H, -5.9+(upper?0:.35)+.064,.158,.3,.025,0x59bada);
  const drip=part(hall,pole,H-.27,upper?-5.83:-5.48,.033,.048,.031,0x36b9e0);
  line(hall,[[pole,H-.16,upper?-5.9:-5.55],[pole,H-.79,-5.63],[u+(upper?-.43:.43),level+1.13,-5.57]],0xc6edfa,.008);
  state.bag=bag;state.drip=drip;state.H=H;
  const X=upper?u-.42:u-.65,Z=upper?-6.55:-6.515;
  if(kind==='Ward'){
   part(hall,X,level+2.04,-6.86,1.06,.77,.35,0x293643);
  }
  screen(X,Z,upper?level+2.04:2.05,upper?.99:.62,upper?.69:.44,(g,t)=>{
   print(g,kind.toUpperCase()+'   /   0'+n,12,28,22);if(t<state.testUntil)print(g,'OK',315,27,22,'#67f2b3');if(state.chart.length)print(g,'LOG '+state.chart.at(-1).pulse,214,27,20,'#88cdfd');
   print(g,'ECG',12,58,18,'#51ffa4');wave(g,t,95,false,'#51ffa4',state.heart/60);print(g,state.heart,275,104,58,'#51ffa4');
   print(g,'SpO₂',12,145,18,'#63ddff');wave(g,t,173,true,'#63ddff',state.breath/60);print(g,state.oxygen,275,180,55,'#63ddff');
   print(g,'RESP  '+state.breath+'     IV  '+Math.round(state.fluid*100)+'%',12,241,30,'#ffd688');
  });
  if(icu){
   screen(u+.81,-5.326,level+1.69,.49,.39,(g,t)=>{
    print(g,'VENT   /   0'+n,15,42,33);wave(g,t,100,true,'#69e5e8',state.breath/60);
    print(g,state.breath,277,119,58,'#6df4ff');print(g,'O₂  '+Math.round(state.air*100)+'%',15,194,48);print(g,'SIMULATION',15,274,30,'#85dbca')
   });
   line(hall,[[u+.74,level+1.57,-5.31],[u+.55,level+1.2,-5.24],[u+.39,level+1.31,-5.96],[u,level+1.27,-5.94]],0x69ced6,.024);
  }
  actions.push({u,v,level,label:kind+' bed '+n,range:2.29,use(){
   const option=state.mode++%3;
   if(option===1){state.fluid=1;return 'IV bag replaced • '+kind+' '+n}
   if(option===2){state.air=1;state.testUntil=now+2;return icu?'Oxygen supply replenished':'Monitor self-test passed'}
   state.chart.push({time:now,pulse:state.heart,oxygen:state.oxygen,resp:state.breath});if(state.chart.length>12)state.chart.shift();return kind+' '+n+' • Recorded pulse '+state.heart+'  |  SpO₂ '+state.oxygen+'%  |  Resp '+state.breath;
  },hint:()=>['Record vitals','Replace IV bag',icu?'Refill oxygen':'Test monitor'][state.mode%3]});
 }
 function setup(){
  initialized=true;
  const doc='#f4faf8',scrub='#20848b',pale='#abcdd3';
  for(const [j,u] of [-11,-8.3,-5.6].entries()){
   machine(u,.19,'Casualty',j+1);
   person('patient',j===1,j?5+j:1,pale,u,-4.39,1.245,0,'rest');
  }
  for(const mid of [-9.9,-4.35,1.45])for(const i of [-1,1]){
   const u=mid+i*1.31;machine(u,floor,mid>0?'ICU':'Ward',i<0?1:2);
   person('patient',mid===-4.35||mid>0&&i===1,i<0?3:7,pale,u,-4.38,floor+1.08,0,'rest',{upper:true});
  }
  person('nurse',true,2,scrub,-1.54,-5,.72,Math.PI,'desk');
  person('doctor',false,6,doc,1.55,-5,.72,Math.PI,'desk',{day:true});
  person('visitor',false,3,'#b46a34',-1.37,-2.87,.19,0,'talk',{day:true});
  person('visitor',true,0,'#b94e70',1.31,-2.73,.19,0,'talk',{day:true});
  person('nurse',true,4,'#3982aa',-5.02,-3.25,.19,.45,'chart');
  person('doctor',false,1,doc,-6.12,-2.03,.19,0,'rounds',{path:[[-5.72,-2.33],[-8.34,-2.38],[-10.82,-2.3]],day:true});
  person('nurse',true,6,scrub,6.5,-5,.72,Math.PI,'desk');
  person('nurse',false,2,'#497fa1',10,-5.72,.19,0,'rounds',{path:[[8,-5.7],[9.15,-5.7],[11.28,-5.7]]});
  for(const [i,n] of [0,2,3,6].entries())person('visitor',i%2===1,[1,2,5,8][i],['#9a513b','#e0a337','#7b9bc6','#aa5a7b'][i],5.8+n*.75,.04,.83,0,'seated',{day:true});
  for(const [j,u] of [6.55,10.65].entries()){
   person('doctor',j===1,j?2:3,doc,u-.58,-5.73,floor+.61,Math.PI,'desk',{day:true});
   person('visitor',!j,j?5:6,j?'#658aab':'#ae4b64',u-.58,-3.52,floor+.61,0,'seated',{day:true});
  }
  person('nurse',true,6,'#408fa4',2.05,-4.96,floor,2.16,'chart');
  person('doctor',false,2,doc,-.8,-3.56,floor,-.65,'chart');
  person('nurse',true,7,scrub,-5.04,-4.32,floor,1.26,'chart');
  person('visitor',false,1,'#966146',-3.74,-4.03,floor,-1.02,'talk',{visit:true});
  person('doctor',true,3,doc,-10.18,-3.61,floor,.49,'chart');
  person('visitor',true,0,'#a83c74',-6.99,2.48,floor+.62,0,'seated',{visit:true});
  person('visitor',false,7,'#b08c4b',-7.72,2.48,floor+.62,0,'seated',{visit:true});
  person('nurse',false,6,scrub,0,-.36,floor,0,'rounds',{path:[[-9.8,-.42],[-4.4,-.42],[1.5,-.42],[6.5,-.42]]});
  screen(0,-7.08,2.36,2.6,.58,g=>print(g,'OP   '+String(token).padStart(3,'0')+'   /   02',18,61,50,'#fff294'));
  let ticket=0;
  actions.push({u:0,v:-3.4,level:.19,range:2.8,label:'Registration',hint:()=>ticket?'Check queue':'Take token',use(){if(!ticket){if(clock<7||clock>=20)return 'OP registration opens at 07:00';ticket=token+1}if(token>=ticket)return 'Your turn at counter 02 • Collect at pharmacy';return 'Your token '+ticket+'  •  Now serving '+token}});
  actions.push({u:8.4,v:-3.4,level:.19,range:3.3,label:'Pharmacy',hint:()=>'Collect parcel',use(){if(!ticket||ticket>token)return 'Register first and wait for your token';ticket=0;return 'Pharmacy parcel collected'}});
 }
 function animate(it,t,day,visit){
  const {obj,m,phase,pose,path}=it;
  m.visible=(!it.day||day)&&(!it.visit||visit);if(!m.visible)return;
  const k=t+phase,breath=Math.sin(k*1.67),write=Math.sin(k*4);
  if(pose==='rest'){
   m.position.y=it.h+.008*breath;m.rotation.x=-Math.PI/2+.065+.005*breath;obj.arms.forEach((arm,i)=>arm.rotation.z=i?.105:-.105);return;
  }
  let speed=0;
  if(it.role==='visitor'&&pose==='talk'&&it.visit){
   m.position.z=it.v-.36*(1+Math.sin(k*.28));m.rotation.y=it.yaw+.12*breath;
  }
  if(it.role==='nurse'&&pose==='chart'){
   const progress=(Math.sin(k*.33)+1)/2;
   m.rotation.y=it.yaw+.64*progress;
   m.position.z=it.v+.18*progress;
  }
  if(path){
   const stop=16,cycle=path.length*stop,q=(k%cycle)/stop,i=Math.floor(q),A=path[i],B=path[(i+1)%path.length],d=Math.hypot(A[0]-B[0],A[1]-B[1]);
   const f=Math.min(1,(q-i)*stop*1.42/d);
   m.position.x=T.MathUtils.lerp(A[0],B[0],f);m.position.z=T.MathUtils.lerp(A[1],B[1],f);
   if(f<1){speed=1.42;m.rotation.y=Math.atan2(A[0]-B[0],A[1]-B[1])}else m.rotation.y=.13*Math.sin(k);
  }
  obj.animate(speed,k);
  if(speed){obj.arms[0].rotation.x=.22;obj.elbows[0].rotation.x=1.11;return}
  obj.visual.rotation.y=.09*Math.sin(k*.55);
  if(pose==='chart'||pose==='rounds'||pose==='desk'){
   obj.arms.forEach((arm,i)=>{arm.rotation.x=pose==='desk'?.48:.23;obj.elbows[i].rotation.x=(pose==='desk'?1.05:1.26)+(i?.1*write:0)});
   obj.visual.rotation.x=-.029+.025*breath;
  }else if(pose==='talk'||pose==='seated'){
   obj.arms[0].rotation.x=.2;obj.elbows[0].rotation.x=.67+.43*Math.sin(k*1.51);
   obj.elbows[1].rotation.x=.52;obj.visual.rotation.y=.15*Math.sin(k*.8);
  }
 }
 const prompt=document.createElement('div');
 prompt.style.cssText='position:fixed;bottom:18%;left:50%;transform:translateX(-50%);background:#062833eb;color:white;font:600 15px system-ui;padding:10px 17px;border-radius:8px;z-index:12;pointer-events:none';
 prompt.hidden=true;document.body.appendChild(prompt);
 hospital.use=()=>selected?.use();
 hospital.tick=(t,p,hour)=>{
  if(Math.hypot(p.x-x,p.z-z)>34){hall.visible=false;selected=null;prompt.hidden=true;return}
  hall.visible=true;if(!initialized)setup();
  clock=hour??clock;
  const day=clock>=7&&clock<20,visit=clock>=9&&clock<12||clock>=15&&clock<19;
  const dt=Math.min(.4,Math.max(0,t-now));now=t;
  for(const it of people)animate(it,t,day,visit);
  if(day&&Math.floor(t/18)>Math.floor((t-dt)/18))token++;
  const [u,v,H]=local(p);selected=null;let dist=Infinity;
  for(const a of actions){const d=Math.hypot(u-a.u,v-a.v);if(Math.abs(H-a.level)<1&&d<a.range&&d<dist){dist=d;selected=a}}
  prompt.hidden=!selected;if(selected)prompt.textContent='F   •   '+selected.label+'   /   '+selected.hint();
  for(const b of beds){
   const k=t+b.n*2.3+b.u;
   b.heart=Math.round(75+6*Math.sin(k*.22));b.oxygen=Math.round(97+Math.sin(k*.32));b.breath=Math.round(16+2*Math.sin(k*.28));
   b.fluid-=dt/360;b.air-=dt/640;
   if(b.fluid<.06)b.fluid=1;if(b.air<.1)b.air=1;
   b.bag.scale.y=.3*b.fluid;b.bag.position.y=b.H-.15+.15*b.fluid;
   b.drip.position.y=b.H-.19-.17*(t*1.45%1);
  }
  if(t-last>.09||t<last){for(const paint of screens)paint(t);last=t}
 };
}

