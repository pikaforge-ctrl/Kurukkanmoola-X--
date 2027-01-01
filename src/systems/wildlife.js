import {animalRenderer} from './animal-models.js';
import {forestLife} from "./forest.js";
import * as T from 'three';
import {mulberry32,TAU} from '../kit/util.js';
import {islands,waterInfo,forestZone,terrainHeight} from '../world-layout.js';

const settings={
 deer:{alert:18,speed:8,scale:1,coat:0xb5662d},
 goat:{alert:11,speed:5,scale:.76,coat:0xe2cfab},
 boar:{alert:9,speed:6,scale:.86,coat:0x594237}
};
const black=0x211b16, ivory=0xffe6b9;
export function createWildlife({scene,field,collision,surfaceHeight}){
 const random=mulberry32(8917),herd=[],crocs=[];
 function clear(x,z){
  return forestZone(x,z)&&field.clearance(x,z)>.85&&!collision.circleHits(x,z,.78)&&waterInfo(x,z).distance>2;
 }
 // Offset paired groups from the trail so the player can approach from the road.
 for(const [cx,cz] of [[-3600,-1300],[-4200,-1000],[-3000,-1700],[-4800,-830],[-3880,-1160],[-3300,-1500]]){
  for(const [kind,dx,dz] of [['deer',9,10],['goat',-9,-10],['boar',-18,20]]){
   for(let i=0;i<(kind==='boar'?2:3);i++){
    for(let j=0;j<60;j++){
     const x=cx+dx+(random()-.5)*12,z=cz+dz+(random()-.5)*12;
     if(!clear(x,z)||herd.some(a=>Math.hypot(a.x-x,a.z-z)<2.5))continue;
     herd.push({kind,x,z,y:surfaceHeight(x,z),home:{x,z},yaw:random()*TAU,phase:random()*TAU,
       state:'graze',timer:random()*5,stag:i===0,scale:settings[kind].scale*(1-i*.065)});
     break;
    }
   }
  }
 }
 // Keep the entire swimming circuit clear of islands and the outer bank.
 for(const [index,island] of islands.entries()){
  const count=index===0?14:6;
  for(let i=0;i<count;i++){
   const a=i*TAU/count;
   // Terrain smoothing can extend the bank beyond the island ellipse.
   for(const margin of [32,52,72,92,112]){
    const x=island.x+(island.rx+margin)*Math.cos(a),z=island.z+(island.rz+margin)*Math.sin(a);
    const w=waterInfo(x,z);
    if(w.name!=='Backwaters'||w.distance>-16||field.clearance(x,z)<16)continue;
    let deep=true;
    for(let dx=-14;dx<=14;dx+=4)for(let dz=-14;dz<=14;dz+=4){
     if(terrainHeight(x+dx,z+dz)>w.level-2)deep=false;
    }
    if(!deep)continue;
    crocs.push({kind:'crocodile',cx:x,cz:z,x:x+10,z,y:w.level,phase:0,yaw:0,rate:.07+random()*.055,scale:.86+random()*.3});
    break;
   }
  }
 }
 // All visible animal parts use one dynamic instance buffer.
 const models=animalRenderer(scene,surfaceHeight);
 const locals=[],swimmers=[];
 const sites=[
  ['tahr',-4570,2940,3],['sambar',-4310,3210,2],['gaur',-3880,2940,3],
  ['elephant',-3500,2750,1],['leopard',-4040,3480,1],['sambar',-4690,3320,2],
  ['macaque',-4200,-1000,4],['squirrel',-3600,-1300,3],['macaque',-3300,-1500,3],
  ['buffalo',-1720,-1950,4],['cow',-1680,-1930,3],['chicken',-1720,-1950,5],
  ['chicken',1194,1750,5],['cow',1194,1750,2],['goat',1194,1750,3]
 ];
 const rng=mulberry32(592);
 function open(x,z){return field.clearance(x,z)>1.2&&!collision.circleHits(x,z,1)&&waterInfo(x,z).distance>2}
 for(const [kind,cx,cz,count] of sites){
  for(let i=0;i<count;i++)for(let j=0;j<120;j++){
   const x=cx+(rng()-.5)*(32+j),z=cz+(rng()-.5)*(32+j);
   if(!open(x,z)||locals.some(a=>Math.hypot(x-a.x,z-a.z)<3))continue;
   locals.push({kind,x,z,y:surfaceHeight(x,z),home:{x,z},yaw:rng()*TAU,phase:rng()*TAU,
    timer:rng()*5,state:'graze',scale:1-rng()*.13,stag:i===0});
   break;
  }
 }
 for(const [i,a] of crocs.entries()){
  if(i%3===0)swimmers.push({...a,kind:'otter',phase:2,rate:.31,scale:1});
  if(i%2===0)swimmers.push({...a,kind:'kingfisher',phase:4,rate:.83,scale:1,y:a.y+1.7});
 }
 function localStep(a,dt,t,p){
  const dist=Math.hypot(a.x-p.x,a.z-p.z);
  if(dist>160)return;
  const small=['chicken','squirrel','macaque'].includes(a.kind);
  if(dist<(small?4:7)){a.state='flee';a.yaw=Math.atan2(a.x-p.x,a.z-p.z);a.timer=1}
  else if((a.timer-=dt)<=0){
   const home=Math.hypot(a.home.x-a.x,a.home.z-a.z)>9;
   a.state=home||a.state==='graze'?'walk':'graze';
   a.yaw=home?Math.atan2(a.home.x-a.x,a.home.z-a.z):rng()*TAU;
   a.timer=2+rng()*4;
  }
  if(a.state!=='graze'){
   const d=dt*(a.state==='flee'?(small?2.3:4):small?.38:1);
   const x=a.x+d*Math.sin(a.yaw),z=a.z+d*Math.cos(a.yaw),y=surfaceHeight(x,z);
   if(open(x,z)&&Math.abs(y-a.y)<d*.59+.015&&!locals.some(b=>a!==b&&Math.hypot(b.x-x,b.z-z)<(small?.56:1.7)))Object.assign(a,{x,z,y});
   else {a.yaw+=1.7;a.timer=.65}
  }
  models.draw(a,t);
 }
 const forest=forestLife({models,clear,collision,field,oval,pose});
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({roughness:.82}),48*(herd.length+crocs.length)+64*(forest.predators.length+forest.elephants.length));
 mesh.name='Forest and backwater wildlife';mesh.frustumCulled=false;mesh.count=0;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
 const root=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color();
 function oval(c,x,y,z,w,h,d,pitch=0,roll=0){
  part.position.set(x,y,z);part.rotation.set(pitch,0,roll);part.scale.set(w,h,d);part.updateMatrix();
  mesh.setMatrixAt(mesh.count,matrix.multiplyMatrices(root.matrix,part.matrix));
  mesh.setColorAt(mesh.count++,color.set(c));
 }
 function pose(a,y){
  root.position.set(a.x,y,a.z);root.rotation.y=a.yaw;root.scale.setScalar(a.scale);root.updateMatrix();
 }
 function mammal(a,t){
  const deer=a.kind==='deer',boar=a.kind==='boar',coat=settings[a.kind].coat;
  const moving=a.state!=='graze',run=a.state==='flee',stride=moving?Math.sin(a.phase)*(run?.65:.32):0;
  const hip=boar?.48:deer?.78:.64;
  pose(a,a.y+(moving?Math.abs(stride)*.12:0));
  oval(coat,0,hip+.12,0,boar?.34:.245,boar?.38:.295,.68);
  oval(boar?black:ivory,0,hip-.015,0,.21,.19,.52);
  oval(coat,0,hip+.26,-.64,.075,.18,.07,-.6);
  const tilt=a.state==='graze'?.5+.5*Math.sin(t*1.4+a.phase):0;
  const h=hip+(boar?.18:.76)-(boar?.12:.48)*tilt;
  oval(coat,0,(hip+.18+h)/2,.5,.185,.18,Math.hypot(.4,h-hip-.18)*.63,-Math.atan2(h-hip-.18,.4));
  oval(boar?coat:deer?coat:0x66432b,0,h,.77,.17,.2,.235);
  oval(coat,0,h-.08,1,.124,.119,.19);
  oval(black,0,h-.08,1.165,.095,.065,.05);
  if(!deer&&!boar)oval(black,0,h-.24,.98,.044,.15,.045);
  for(const s of [-1,1]){
   oval(black,s*.144,h+.02,.876,.029,.03,.03);
   oval(coat,s*.17,h+.16,.69,.071,.17,.066,0,-s*.83);
   if(boar)oval(ivory,s*.12,h-.1,1.06,.028,.085,.03,0,-s*.45);
   if(a.stag&&!boar||a.kind==='goat'){
    oval(deer?0x714424:black,s*.145,h+.31,.61,.035,deer?.27:.19,.038,-.48,-s*.29);
    if(deer)oval(0x714424,s*.22,h+.47,.617,.024,.17,.024,.48,-s*.35);
   }
   if(deer)for(let k=0;k<7;k++){
    const z=(k-3)*.13;
    oval(ivory,s*(.239-.3*z*z),hip+.16+k%2*.065,z,.024,.029,.035);
   }
   for(const end of [-1,1]){
    const angle=stride*s*end,len=hip*.5;
    const y=hip-Math.cos(angle)*len,z=end*.39-Math.sin(angle)*len;
    oval(coat,s*.144,y,z,.059,len+.055,.065,angle);
    oval(black,s*.144,2*y-hip+.043,2*z-end*.39,.065,.064,.097);
   }
  }
 }
 function crocodile(a,t){
  pose(a,a.y-.058+Math.sin(t*2+a.rate*100)*.022);
  const green=0x506137,dark=0x303c23;
  oval(green,0,0,0,.39,.26,1.01);
  oval(green,0,.07,1,.32,.185,.48);
  oval(green,0,.056,1.52,.235,.112,.52);
  for(const s of [-1,1]){
   oval(dark,s*.125,.155,1.9,.044,.032,.05);
   oval(green,s*.194,.215,1.13,.088,.088,.13);
   oval(0xffb733,s*.194,.267,1.213,.046,.042,.042);
   oval(black,s*.194,.267,1.249,.012,.036,.013);
   for(const z of [-.56,.54])oval(green,s*.39,-.07,z,.24,.09,.12,0,-s*.38);
   for(let i=0;i<8;i++)oval(dark,s*.127,.23-.003*(i-4)**2,i*.19-.71,.057,.088,.09);
  }
  for(let i=0;i<10;i++){
   const r=.26-i*.024,x=.004*i*i*Math.sin(t*2.7-i*.39+a.cx);
   oval(green,x,0,-.77-i*.18,r,r*.8,.25);
   oval(dark,x,r*.8,-.77-i*.18,r*.37,r*.45,.105);
  }
 }
 function advance(a,dt,p,dist){
  const cfg=settings[a.kind];
  a.timer-=dt;
  if(dist<cfg.alert){a.state='flee';a.timer=2.6}
  else if(a.timer<=0){
   const home=Math.hypot(a.x-a.home.x,a.z-a.home.z)>10;
   a.state=home||a.state==='graze'?'walk':'graze';
   a.timer=2+random()*4;
   a.yaw=home?Math.atan2(a.home.x-a.x,a.home.z-a.z):random()*TAU;
  }
  if(a.state==='graze'||!dt)return;
  const run=a.state==='flee',speed=run?cfg.speed:1.15;
  const heading=run?Math.atan2(a.x-p.x,a.z-p.z):a.yaw;
  for(const offset of [0,.45,-.45,.94,-.94,1.42,-1.42,1.8,-1.8,Math.PI]){
   const yaw=heading+offset,dx=Math.sin(yaw),dz=Math.cos(yaw);
   const x=a.x+dx*speed*dt,z=a.z+dz*speed*dt;
   if(!clear(x,z)||!clear(x+dx*.55,z+dz*.55))continue;
   if(herd.some(b=>a!==b&&(b.x-x)**2+(b.z-z)**2<1.35))continue;
   const y=surfaceHeight(x,z);
   if(Math.abs(y-a.y)>speed*dt*.85+.035)continue;
   Object.assign(a,{x,y,z,yaw});a.phase+=dt*(run?15:5);return;
  }
 }
 function update(dt,t,p){
  models.begin();
  for(const a of locals)localStep(a,Math.min(dt,.08),t,p);
  for(const a of swimmers){
   if(Math.hypot(a.cx-p.x,a.cz-p.z)>160)continue;
   a.phase+=dt*a.rate;
   a.x=a.cx+6*Math.cos(a.phase);a.z=a.cz+6*Math.sin(a.phase);a.yaw=-a.phase;
   models.draw(a,t);
  }
  mesh.count=0;
  forest.update(Math.min(dt,.1),t,p);
  for(const a of herd){
   const dist=Math.hypot(a.x-p.x,a.z-p.z);
   if(dist>175)continue;
   advance(a,Math.min(dt,.08),p,Math.hypot(dist,p.y-a.y));if(!models.draw(a,t))mammal(a,t);
  }
  for(const a of crocs){
   if(Math.hypot(a.cx-p.x,a.cz-p.z)>220)continue;
   a.phase+=dt*a.rate;
   a.x=a.cx+10*Math.cos(a.phase);a.z=a.cz+8*Math.sin(a.phase);
   a.yaw=Math.atan2(-10*Math.sin(a.phase),8*Math.cos(a.phase));if(!models.draw(a,t))crocodile(a,t);
  }
  mesh.visible=mesh.count>0;
  if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 return {models,locals,swimmers,herd,crocs,mesh,forest,update};
}
