import {ambulance} from './rescue.js';
import {installLife} from './hospital-life.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export async function furnish(scene,hospital,solid){
 const {x,y,z,a}=hospital;
 const root=new T.Group();root.position.set(x,y,z);root.rotation.y=a;scene.add(root);
 const van=(await new GLTFLoader().loadAsync(new URL('../assets/kerala108.glb',import.meta.url).href)).scene;
 van.position.set(-1.35,.144,12.84);van.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});van.position.set(0,0,0);
 const shadow=document.createElement('canvas');shadow.width=shadow.height=128;
 const sc=shadow.getContext('2d'),gradient=sc.createRadialGradient(64,64,26,64,64,64);gradient.addColorStop(0,'#000b');gradient.addColorStop(1,'#0000');sc.fillStyle=gradient;sc.fillRect(0,0,128,128);
 const sh=new T.Mesh(new T.PlaneGeometry(4,9),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.set(-1.35,.18,12.84);sh.rotation.order='YXZ';sh.rotation.x=-Math.PI/2;sh.rotation.y=0;sh.geometry.rotateX(0);ambulance(scene,hospital,van,sh);
 installLife(root,hospital);const room=new T.Group();root.add(room);
 const white=0xf6f4e9,blue=0x19546c,mint=0x96cabe,steel=0x909ea2,dark=0x24353e,red=0xbe3336,wood=0xa37551;
 const parts=[],round=[];
 function box(u,v,h,w,d,t,c,r=false){(r?round:parts).push([u,h,v,w,t,d,c])}
 function sign(u,v,h,w,d,bg,lines,angle=0){
  const can=document.createElement('canvas');can.width=768;can.height=Math.round(768*d/w);
  const g=can.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,768,can.height);g.textAlign='center';g.textBaseline='middle';
  lines.forEach((l,i)=>{g.fillStyle=i?'#e7fff5':'white';g.font='bold '+Math.floor(can.height/lines.length*.66)+'px "Nirmala UI",Arial';g.fillText(l,384,(i+.5)*can.height/lines.length,720)});
  const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;
  const p=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map}));p.position.set(u,h,v);p.rotation.y=angle;room.add(p);
 }
 solid(0,-7.4,26,.4,4);
 for(const i of [-1,1]){
  solid(i*12.9,-2,.32,11,4);solid(i*7.16,3.45,11.7,.36,4);
  box(i*12.72,-2,.81,.06,10.5,1.35,mint);
  box(i*7.1,3.25,.81,11.5,.1,1.35,mint);
  for(let j=1;j<=4;j++){
   box(i*2.9*j,3.22,1.99,2,.08,1.48,0x91bbc2);
   for(let k=-2;k<=2;k++)box(i*2.9*j+k*.48,3.16,1.99,.036,.05,1.5,white);
  }
 }
 box(0,-7.23,.82,25.55,.08,1.3,mint);box(0,-7.15,1.48,25.5,.08,.09,blue);
 box(0,-2,.182,25.6,10.6,.008,0xd4dcd7);
 for(let i=-16;i<=16;i++)box(i*.8,-2,.188,.012,10.6,.002,steel);
 for(let i=-9;i<=4;i++)box(0,i*.8,.188,25.6,.012,.002,steel);
 for(let u=-10;u<=10;u+=5)for(const v of [-5,-1,2]){if(u>0&&v===2)continue;
  box(u,v,3.66,1.75,.42,.08,steel);box(u,v,3.605,1.66,.34,.04,0xffffff);
 }
 for(const u of [-4,4]){
  box(u,-5.38,1.88,.14,3.75,3.46,white);box(u,-5.38,.83,.17,3.75,1.3,mint);
  solid(u,-5.38,.2,3.75,3.6);
  if(u>0)continue;box(u,2,1.88,.16,2.65,3.46,white);solid(u,2,.2,2.65,3.6);
 }
 function desk(u,v,w){
  box(u,v,.68,w,.78,.98,blue);box(u,v,1.2,w+.12,.92,.085,wood);
  box(u,v+.401,.7,w-.14,.024,.66,mint);solid(u,v,w,.9,1.25);
 }
 desk(0,-3.8,5.6);desk(8.4,-3.8,6.6);
 sign(0,-3.35,.72,3.7,.53,'#115760',['രജിസ്ട്രേഷൻ   •   REGISTRATION']);
 sign(0,-3.6,2.88,4.6,.7,'#146462',['രോഗി സ്വീകരണം','REGISTRATION    /    TRIAGE']);
 sign(-5,-3.32,2.84,2.65,.61,'#ab2736',['അത്യാഹിത വിഭാഗം','CASUALTY']);
 sign(7.8,-3.6,2.82,3.8,.69,'#14596e',['ഫാർമസി','PHARMACY']);
 sign(0,-7.1,2.36,2.6,.58,'#194563',['OP TOKEN     047','COUNTER     02']);
 for(const u of [-1.6,1.6,6.5,10]){
  box(u,-3.8,1.42,.07,.16,.36,steel);box(u,-3.8,1.61,.64,.09,.4,dark);
  box(u+.58,-3.75,1.31,.35,.25,.13,white);box(u+.58,-3.74,1.39,.29,.21,.04,0x8bbcca);
  box(u,-5,.66,.55,.55,.12,blue);box(u,-5.25,1,.55,.1,.67,blue);box(u,-5,.4,.1,.1,.5,steel,true);
 }
 for(let j=0;j<4;j++){
  let u=5.5+j*1.96;box(u,-6.87,1.52,1.9,.43,2.62,steel);
  for(let k=0;k<6;k++){
   box(u,-6.54,.48+k*.4,1.91,.5,.045,white);
   for(let l=0;l<10;l++){
    const X=u-.82+l*.18,H=.63+k*.4;
    box(X,-6.47,H,.15,.26,.25,white);box(X,-6.33,H,.145,.02,.073,[blue,red,0xd59120,mint][(k+l+j)%4]);
   }
  }
 }
 for(const v of [0]){
  solid(8.4,v,6,.65,1);
  for(let n=0;n<8;n++){
   let u=5.8+n*.75;box(u,v,.62,.69,.61,.12,blue);box(u,v+.27,.97,.69,.09,.67,blue);
   for(let i of [-1,1])box(u+i*.3,v,.38,.055,.45,.4,steel);
  }
 }
 for(const u of [-11,-8.3,-5.6]){
  solid(u,-5.32,1.26,2.55,1);
  box(u,-5.32,.82,1.16,2.4,.12,steel);box(u,-5.32,.96,1.09,2.29,.19,0x70b4c6);
  box(u,-6.09,1.12,.85,.49,.15,white);box(u,-4.67,1.08,1.09,.8,.07,0xe9f1ec);
  for(const i of [-1,1]){
   box(u+i*.58,-5.4,1.23,.04,1.54,.05,steel);
   for(const j of [-1,1]){
    box(u+i*.48,-5.3+j*.91,.58,.065,.065,.54,steel);box(u+i*.48,-5.3+j*.91,.29,.18,.18,.2,dark,true);
    box(u+i*.58,-5.4+j*.73,1.04,.05,.05,.4,steel);
   }
  }
  box(u,-6.7,1.4,1.9,.21,.27,white);
  for(let j=-2;j<=2;j++)box(u+j*.31,-6.57,1.4,.085,.05,.085,j%2?red:blue,true);
  box(u-.65,-6.69,2.05,.69,.28,.54,steel);
  sign(u-.65,-6.54,2.05,.62,.44,'#082529',['ECG    78    ♥','SpO₂    98 %','120 / 80']);
  box(u+.76,-5.55,1.36,.034,.034,2.32,steel,true);box(u+.76,-5.55,2.5,.45,.035,.035,steel);
  box(u+.93,-5.55,2.27,.19,.1,.36,0xc8e7ed);box(u+.93,-5.55,1.65,.014,.014,.94,white);
  box(u-.97,-6,.82,.28,.28,1.24,0x215751,true);box(u-.97,-6,1.5,.13,.13,.16,steel,true);
  sign(u,-7.13,2.82,1.74,.38,'#aa3340',['OBSERVATION   0'+(1+[-11,-8.3,-5.6].indexOf(u))]);
  box(u-1.25,-5.45,3.32,.06,3.12,.06,steel);
  for(let j=0;j<12;j++)box(u-1.25+j%2*.04,-6.88+j*.109,2,.055,.13,2.53,j%2?mint:0x74b6af);
 }
 desk(-9,1.95,4.2);sign(-9,2.36,.72,2.9,.48,'#15666a',['NURSES STATION'],0);
 for(const [u,color] of [[-12,red],[-11.45,0xf1c635],[-10.9,blue]]){
  box(u,.17,.54,.41,.41,.69,color,true);box(u,.17,.9,.46,.46,.07,dark,true);
 }
 // Local contact shading and equipment.
 const shade=new T.MeshBasicMaterial({map:sh.material.map,transparent:true,opacity:.43,depthWrite:false});
 function contact(u,v,w,d){
  const o=new T.Mesh(new T.PlaneGeometry(w,d),shade);o.rotation.x=-Math.PI/2;o.position.set(u,.195,v);room.add(o);
 }
 for(const u of [-11,-8.3,-5.6])contact(u,-5.32,2.5,4);
 for(const v of [0,-3.8])contact(8.4,v,9,2.4);
 contact(0,-3.8,8.3,2.4);contact(-9,1.95,6,2.2);
 for(const u of [-5,0,7.8]){
  for(const i of [-1,1])box(u+i*.94,u===-5?-3.32:-3.6,3.39,.025,.025,.61,dark);
 }
 for(const u of [-2.55,2.55]){
  box(u,-3.87,1.35,.095,.095,.22,white,true);box(u,-3.87,1.5,.042,.042,.09,mint,true);box(u,-3.84,1.55,.04,.15,.035,blue);
  for(let j=0;j<6;j++)box(u*.87,-3.75,1.26+j*.023,.35,.27,.02,j%2?white:0xedc485);
  box(u,-7.12,2.24,1.3,.09,1.56,white);
  sign(u,-7.06,2.25,1.18,1.43,u<0?'#257585':'#284675',u<0?['HAND HYGIENE','01   Wet hands','02   Apply soap','03   Scrub','04   Rinse','05   Dry hands']:['OUTPATIENT','01   Register','02   Take token','03   Consultation','04   Pharmacy']);
 }
 for(const i of [-1,1]){
  box(i*1.92,-1.4,.73,.05,.05,1.08,steel,true);box(i*1.92,-1.4,.24,.34,.34,.09,dark,true);
  box(i*1.92,-1.4,1.29,.095,.095,.12,blue,true);
  box(i*1.92,-2.38,1.25,.035,2,.075,blue);
 }
 // Stainless steel dressing trolley with trays, gauze and bottles.
 solid(-10.9,-1.76,1.4,.72,1.3);contact(-10.9,-1.76,2,1.26);
 for(const i of [-1,1])for(const j of [-1,1]){
  box(-10.9+i*.57,-1.76+j*.29,.79,.043,.043,1.06,steel);
  box(-10.9+i*.57,-1.76+j*.29,.28,.155,.155,.16,dark,true);
 }
 for(const h of [.49,.84,1.19]){
  box(-10.9,-1.76,h,1.22,.64,.062,steel);
  for(let k=0;k<5;k++)box(-11.37+k*.22,-1.76,h+.123,.164,.26,.17,k%2?white:mint);
 }
 for(let i=0;i<4;i++){
  box(-11.32+i*.21,-1.55,1.36,.115,.115,.28,i%2?white:wood,true);
  box(-11.32+i*.21,-1.55,1.53,.075,.075,.055,red,true);
 }
 // Wheelchair beside registration.
 solid(3,1.68,.91,1.12,1.35);contact(3,1.68,1.6,1.85);
 box(3,1.67,.72,.58,.53,.085,blue);box(3,1.43,.99,.58,.08,.57,blue);
 for(const i of [-1,1]){
  const X=3+i*.34;
  for(const [v,r] of [[1.51,.32],[2.03,.105]]){
   const tire=new T.Mesh(new T.TorusGeometry(r,.028,8,32),new T.MeshStandardMaterial({color:dark}));
   tire.position.set(X,.21+r,v);tire.rotation.y=Math.PI/2;room.add(tire);
   for(let j=0;j<8;j++){
    const spoke=new T.Mesh(new T.BoxGeometry(.014,.014,2*r),new T.MeshStandardMaterial({color:steel}));
    spoke.rotation.x=j*Math.PI/8;spoke.position.copy(tire.position);room.add(spoke);
   }
  }
  box(X,1.43,.925,.04,.05,.84,steel);box(X,1.35,1.35,.052,.22,.05,dark);
  box(X,1.69,.92,.058,.5,.06,dark);box(X,1.93,.63,.038,.041,.58,steel);box(3+i*.18,2.1,.39,.27,.34,.044,dark);
 }
 box(-12.35,-1.65,.62,.55,.94,.84,mint);box(-12.32,-1.65,1.04,.78,1.06,.13,white);
 box(-12.29,-1.65,1.11,.51,.7,.03,steel);box(-12.56,-1.65,1.25,.05,.05,.32,steel);box(-12.43,-1.65,1.4,.3,.05,.05,steel);
 solid(-12.35,-1.65,.78,1.06,1.3);
 sign(8.4,-3.36,.72,3.5,.49,'#205b60',['MEDICINE COLLECTION']);
 for(const u of [-10,-5,0,5,10])for(const v of [-5,-1,2]){if(u>0&&v===2)continue;
  const panel=new T.Mesh(new T.PlaneGeometry(1.59,.3),new T.MeshBasicMaterial({color:0xfffdea}));
  panel.rotation.x=Math.PI/2;panel.position.set(u,3.575,v);room.add(panel);
 }

 // First floor. Local coordinates use the same axes as the casualty entrance.
 const F=3.89, bounds=[];
 const wall=(u,v,w,d)=>bounds.push([u,v,w/2,d/2]);
 const block=(u,v,h,w,d,t,col,r)=>box(u,v,F+h,w,d,t,col,r);
 const plate=(u,v,h,w,d,bg,lines,r)=>sign(u,v,F+h,w,d,bg,lines,r);
 const coord=(X,Z)=>[(X-x)*Math.cos(a)-(Z-z)*Math.sin(a),(X-x)*Math.sin(a)+(Z-z)*Math.cos(a)];
 hospital.inside=(X,Z)=>{const [u,v]=coord(X,Z);return Math.abs(u)<12.9&&v>-7.35&&v<3.8};
 hospital.floor=(X,Z,Y)=>{
  const [u,v]=coord(X,Z);
  if(Math.abs(u)>13||v< -7.5||v>3.5)return null;
  if(v>=1.2&&v<=3.2&&u>=4.7&&u<10.7)return y+.19+3.7*Math.ceil((u-4.7)/.3)/20;
  return y+(Y-y>2.85?F:.19);
 };
 hospital.hits=(X,Z,Y,r)=>{
  const [u,v]=coord(X,Z);
  if(Math.abs(u)>14||v< -8||v>4)return false;
  if(u>4.6-r&&u<10.7+r&&Math.abs(v-1.2)<r+.05)return true;
  if(Y-y<2.85)return u>=10.7-r&&u<=10.7+r&&v>1.2-r&&v<3.25;
  return bounds.some(([i,j,w,d])=>Math.abs(i-u)<w+r&&Math.abs(j-v)<d+r);
 };
 for(let i=0;i<20;i++){
  const h=(i+1)*.185,u=4.85+i*.3;
  box(u,2.2,.19+h/2,.3,2,h,0xbcc6c4);box(u-.116,2.2,.195+h,.061,1.96,.012,0x495d61);
  if(i%2===0)for(const v of [1.23,3.14])box(u,v,.64+h,.04,.04,.91,steel);
 }
 for(const v of [1.23,3.14]){
  const hand=new T.Mesh(new T.BoxGeometry(7.1,.075,.075),new T.MeshStandardMaterial({color:wood}));
  hand.position.set(7.7,2.99,v);hand.rotation.z=Math.atan2(3.7,6);room.add(hand);
 }
 for(let i=0;i<18;i++)block(4.7+i*.35,1.19,.53,.038,.04,1.05,steel);
 block(7.65,1.19,1.08,6.05,.07,.08,wood);
 block(4.65,2.2,.52,.1,2,1.04,mint);wall(4.65,2.2,.1,2);
 sign(4.72,2.19,3.17,1.57,.49,'#145363',['UPSTAIRS   ↗','WARDS   /   ICU'], -Math.PI/2);
 plate(10.6,1.18,2.32,1.95,.49,'#15576c',['↓  STAIRS   /   EXIT'],Math.PI);
 function partition(u,v,w,d){
  wall(u,v,w,d);block(u,v,1.7,w,d,3.4,white);
  block(u,v,.65,w+.02,d+.02,1.3,0xb2d6d4);block(u,v,.12,w+.03,d+.03,.24,0x4d696b);
  block(u,v,1.27,w+.035,d+.035,.07,blue);
 }
 partition(0,-7.19,25.6,.14);partition(0,3.31,25.6,.14);
 for(const i of [-1,1])partition(12.71*i,-2,.15,10.6);
 for(const u of [-7.1,-1.6,4.5,8.6])partition(u,-4.36,.14,5.58);
 for(const [lo,hi,title,sub,color] of [[-12.7,-7.1,'WARD  01','പുരുഷ വാർഡ്','#1e647b'],[-7.1,-1.6,'WARD  02','സ്ത്രീ വാർഡ്','#1e647b'],[-1.6,4.5,'ICU','തീവ്രപരിചരണ വിഭാഗം','#a22939'],[4.5,8.6,'DOCTOR  01','General Medicine','#226757'],[8.6,12.7,'DOCTOR  02','Paediatrics','#226757']]){
  const u=(lo+hi)/2,w=(hi-lo)/2-.92;
  for(const i of [-1,1]){
   partition(u+i*(.92+w/2),-1.6,w,.14);
   block(u+i*.92,-1.6,1.23,.09,.23,2.46,blue);
   block(u+i*(.96+w/2),-1.51,1.76,w*.64,.05,.71,0x73989e);
  }
  block(u,-1.6,2.9,1.85,.16,.98,white);
  plate(u,-1.49,2.73,2.32,.57,color,[title,sub]);
  block(u,-1.58,.015,1.8,.3,.03,steel);
 }
 // Ceramic floors and continuous guidance stripe.
 for(let i=-15;i<=15;i++)for(const [v,d] of (i>=6&&i<=13?[[-3,8.4]]:[[-2,10.6]]))block(i*.8,v,-.005,.789,d,.012,0xd5dfdb);
 for(let i=-8;i<=4;i++)block(i>1?-4:0,i*.8,.003,i>1?17:25.3,.012,.005,0x8d9f9e);
 block(0,-.21,.01,24,.11,.01,0x208287);
 for(let i=-11;i<=11;i+=2){
  for(const v of [-5.25,-.12]){
   block(i,v,3.32,1.37,.45,.07,steel);
   const light=new T.Mesh(new T.PlaneGeometry(1.28,.37),new T.MeshBasicMaterial({color:0xfffafa,side:T.DoubleSide}));
   light.rotation.x=Math.PI/2;light.position.set(i,F+3.275,v);room.add(light);
  }
 }
 function shadowAt(u,v,w,d){contact(u,v,w,d);room.children[room.children.length-1].position.y=F+.021}
 function cabinet(u,v){
  wall(u,v,.67,.63);shadowAt(u,v,1.16,1);
  block(u,v,.43,.67,.63,.86,0x87b3bc);block(u,v,.89,.72,.68,.06,white);
  for(let i=0;i<3;i++){
   block(u,v+.32,.2+i*.25,.62,.035,.22,white);block(u,v+.35,.23+i*.25,.2,.045,.037,steel);
  }
  block(u,v,1.05,.14,.14,.27,0x4098b2,true);block(u,v,1.2,.12,.12,.045,white,true);
 }
 function bed(u,icu,n){
  wall(u,-5.39,1.23,2.57);shadowAt(u,-5.39,2.26,4);
  block(u,-5.4,.64,1.16,2.37,.13,steel);
  block(u,-5.4,.79,1.12,2.28,.2,white);
  block(u,-6.19,.95,.88,.45,.14,0xe9eeea);
  block(u,-4.99,.92,1.14,1.46,.095,icu?0x3487a1:0x68b8ae);
  block(u,-5.6,.975,1.15,.17,.05,0xc5e2d5);
  for(const i of [-1,1]){
   block(u,-5.4+i*1.18,.87,1.16,.085,.47,white);
   block(u,-5.4+i*1.18,.99,.75,.106,.092,blue);
   for(const j of [-1,1]){
    block(u+i*.49,-5.4+j*.93,.37,.062,.066,.53,steel);
    block(u+i*.49,-5.4+j*.93,.113,.19,.18,.2,dark,true);
    block(u+i*.58,-5.4+j*.62,.86,.046,.05,.45,steel);
   }
   block(u+i*.58,-5.4,1.12,.049,1.31,.055,steel);
  }
  block(u,-6.99,1.42,2.05,.16,.25,white);
  for(let j=-2;j<=2;j++)block(u+j*.3,-6.89,1.4,.104,.05,.1,[blue,red,steel][(j+2)%3]);
  plate(u,-7.07,2.65,1.25,.32,icu?'#9b303b':'#246373',['BED   0'+n]);
  block(u-.75,-5.9,1.18,.032,.032,2.35,steel,true);block(u-.75,-5.9,2.33,.41,.04,.04,steel);
  block(u-.88,-5.9,2.08,.18,.11,.4,0xa3cedd);block(u-.88,-5.9,1.42,.018,.018,1,white);
  if(icu){
   block(u+.81,-5.58,.81,.46,.51,1.5,white);wall(u+.81,-5.58,.46,.51);
   block(u+.81,-5.58,1.67,.57,.45,.59,0x597286);
   plate(u+.81,-5.34,1.69,.49,.39,'#0a2430',['VENTILATOR','16   |   450','PEEP   5']);
   for(let j=0;j<4;j++)block(u+.81,-5.31,.74+j*.17,.43,.07,.115,0x71b4bf);
   block(u-.42,-6.84,2.04,1.06,.35,.77,dark);
   plate(u-.42,-6.65,2.04,.99,.69,'#092835',['ECG    ─╱╲─    76','SpO₂      98 %','NIBP    118 / 79','RESP     16']);
   block(u+.82,-6.6,.66,.29,.29,1.25,0x136652,true);block(u+.82,-6.6,1.35,.14,.14,.16,steel,true);
  }else cabinet(u+.88,-6.38);
 }
 for(const mid of [-9.9,-4.35,1.45]){
  const icu=mid>0;
  for(const i of [-1,1])bed(mid+i*1.31,icu,i===-1?1:2);
  block(mid,-5.2,3.17,.06,3.53,.07,steel);
  for(let k=0;k<18;k++)block(mid+k%2*.05,-6.95+k*.109,1.84,.06,.126,2.66,k%2?0x85b6bb:0xb4d5d4);
  if(icu)cabinet(mid,-4.34);
 }
 function chair(u,v,dir){
  wall(u,v,.6,.59);shadowAt(u,v,1.1,1);
  block(u,v,.51,.61,.61,.11,blue);block(u,v+.28*dir,.88,.61,.1,.72,blue);
  for(const i of [-1,1])block(u+i*.25,v,.25,.05,.48,.5,steel);
 }
 for(const u of [6.55,10.65]){
  const X=u-.58;
  wall(X,-4.68,2.06,.86);shadowAt(X,-4.68,3,1.8);
  block(X,-4.68,.81,2.06,.86,.09,wood);block(X,-4.39,.44,1.96,.07,.72,0x956246);
  for(const i of [-1,1])block(X+i*.92,-4.68,.41,.08,.82,.81,wood);
  chair(X,-5.73,-1);chair(X,-3.52,1);
  block(X-.46,-4.68,1.06,.06,.1,.4,steel);block(X-.46,-4.68,1.26,.74,.08,.47,dark);
  block(X,-4.93,.88,.42,.16,.05,steel);
  for(let j=0;j<5;j++)block(X+.53,-4.55,.88+j*.029,.4,.31,.03,j%2?mint:white);
  plate(X,-7.07,2.35,1.94,.56,'#175b67',[u<8?'GENERAL MEDICINE':'PAEDIATRICS','CONSULTATION']);
  plate(u+1.15,-7.07,1.92,.88,1.45,'#437878',['VISION','E','F     P','T   O   Z','L  P  E  D','P E C F D']);
  cabinet(X-.72,-6.5);
  block(u+1.28,-5.12,.42,.83,2.15,.78,steel);block(u+1.28,-5.12,.87,.89,2.22,.16,mint);block(u+1.28,-5.9,1,.7,.45,.11,white);
  wall(u+1.28,-5.12,.9,2.22);shadowAt(u+1.28,-5.12,1.4,3.3);
 }
 for(const u of [-11,-8,-5,-2,1,4,7,10]){
  block(u,3.18,1.96,2.14,.07,1.6,blue);block(u,3.13,1.96,1.99,.05,1.49,0xa4c4cd);
  for(let i=-2;i<=2;i++)block(u+i*.46,3.08,1.96,.033,.04,1.46,white);
 }
 for(const u of [-10,-7,-4,-1,2])for(const i of [-1,0,1])chair(u+i*.72,2.48,1);

 for(const [list,geometry] of [[parts,new T.BoxGeometry()],[round,new T.CylinderGeometry(.5,.5,1,16)]]){
  const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.69}),list.length);
  // Baked fluorescent fill on the fittings, preserving the material tint.
  mesh.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (0.40 + 0.16 * max(0.0,normal.y));');
  };
  list.forEach(([u,h,v,w,t,d,c],i)=>{mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,t,d).setPosition(u,h,v));mesh.setColorAt(i,new T.Color(c))});room.add(mesh);
 }
}





