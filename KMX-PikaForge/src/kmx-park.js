import {parkMaterials,plantation,tyreMist} from './kmx-render.js'
import {fitSurface,roadIndex,aggregate} from './kmx-surface.js'
import {dress} from './kmx-detail.js'
import * as T from 'three'
import {terrainHeight as H} from './world-layout.js'
import {events,curve,pose,perimeter,nearGate} from './kmx-layout.js'
import {sign} from './materials.js'
import {createPerson,createVehicle} from './entities.js'
export function buildPark(scene,world){
 const roadAt=roadIndex(),stone=aggregate(false),materials=parkMaterials()
 const root=new T.Group(),detail=new T.Group();scene.add(root);root.add(detail)
 const concrete=new T.BoxGeometry(),batches=new Map(),cube=new T.BoxGeometry(),tire=new T.CylinderGeometry(.52,.52,.55,10),leaf=new T.IcosahedronGeometry(1,0),dummy=new T.Object3D()
 const black=0x20232a,red=0xd61b32,white=0xf6f0dc,metal=0x798586
 function part(x,z,y,w,h,d,color,rot=0,geo=cube){
  let key=[geo.id,Math.floor(x/350),Math.floor(z/350)].join()
  if(!batches.has(key))batches.set(key,{geo,items:[]})
  dummy.position.set(x,H(x,z)+y,z);dummy.scale.set(w,h,d);dummy.rotation.y=rot;dummy.updateMatrix()
  batches.get(key).items.push([dummy.matrix.clone(),color])
 }
 const solid=(x,z,w,d,rot=0)=>world.collision.add({x,z,w,d,rot,baseY:H(x,z)-1,height:10,kind:'kmx'})
 const board=(x,z,y,w,h,text,rot=0,bg='#141820')=>{
 let m=sign(root,text,w,h,x,H(x,z)+y,z,bg,'#fff6dd');m.rotation.y=rot;m.material.emissiveIntensity=.52;return m}
 const logo=document.createElement('canvas');logo.width=512;logo.height=192
 let g=logo.getContext('2d');g.fillStyle='#11151d';g.fillRect(0,0,512,192)
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#f7f4ea':'#15191e';g.fillRect(380+i*22,10+j*22,22,22)}
 g.font='italic 900 150px Arial';g.fillStyle='white';g.fillText('KMX',24,139,370);g.fillStyle='#ed1436';g.fillRect(10,150,480,10);g.fillRect(50,168,410,5)
 const tex=new T.CanvasTexture(logo);tex.colorSpace=T.SRGBColorSpace
 let logos=[]
 function badge(x,z,y,w,rot){dummy.position.set(x,H(x,z)+y,z);dummy.rotation.y=rot;dummy.scale.set(w,w*.375,1);dummy.updateMatrix();logos.push(dummy.matrix.clone())}
 perimeter((x,z,w,d)=>{
 solid(x,z,w,d)
 let vertical=w<d,L=Math.max(w,d),a=vertical?0:1,b=1-a,n=vertical?(x===4100?-1:1):(z===1350?-1:1)
 for(let i=0;i<L-.01;i+=8){
 let len=Math.min(8,L-i),u=i+len/2-L/2,X=x+a*u,Z=z+b*u
 const panel=(y,h,col,thick)=>part(X,Z,y,a?len+.03:thick,h,a?thick:len+.03,col,0,h>5?concrete:cube)
 panel(2.32,5.35,i%16?0xb5b3a9:0xaaa99f,.4);panel(.42,1,black,.43);panel(4.65,.48,red,.45)
 part(X-a*len/2,Z-b*len/2,2.5,.65,5.4,.65,metal)
 if(i%48===0){badge(X+b*n*.26,Z+a*n*.26,2.75,6,vertical?n*Math.PI/2:n<0?Math.PI:0)
 part(X,Z,5.8,.15,2,.15,black);part(X,Z,6.8,1.1,.38,.65,white)}
 if(i%96===16){
 part(X,Z,5.8,.22,1.6,.22,black);part(X+b*n*.4,Z+a*n*.4,6,.42,.35,.75,white,vertical?Math.PI/2:0)
 }
 if(i%240===24)board(X+b*n*.28,Z+a*n*.28,2.7,7.8,2,'KURUKKANMOOLA\nMOTORSPORTS PARK',vertical?n*Math.PI/2:n<0?Math.PI:0)
 if(i%24===0&&!(x===4100&&Math.abs(Z-1500)<55)){part(X+b*n*7,Z+a*n*7,4,.48,8,.48,0x645034);part(X+b*n*7,Z+a*n*7,8,4,3,4,0x376038,0,leaf)}
 }
 })
 function ribbon(c,width,col,offset=0,lift=.09){
 let len=c.getLength(),N=Math.ceil(len/3),M=Math.ceil(width/4),positions=[],indices=[],colors=[],base=new T.Color(col)
 for(let i=0;i<=N;i++){
 let p=c.getPointAt(i/N),v=c.getTangentAt(i/N)
 for(let j=0;j<=M;j++){
 let off=offset+width*(j/M-.5),x=p.x-v.z*off,z=p.z+v.x*off,k=i*(M+1)+j
 positions.push(x,H(x,z)+lift,z)
 let tint=col===0?new T.Color(i%4<2?red:white):base.clone().multiplyScalar(.95+.05*Math.cos(i*29+j))
 colors.push(...tint.toArray());if(i*j)indices.push(k-M-2,k-1,k,k-M-2,k,k-M-1)
 }}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);fitSurface(geo,lift)
 let mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83}));mesh.receiveShadow=true;root.add(mesh)
 mesh.material.polygonOffset=true;mesh.material.polygonOffsetFactor=-1;mesh.material.polygonOffsetUnits=-Math.max(1,Math.round(lift*45))
 const dirt=[0x785238,0xb48656,0xa56639,0xb6956a,0x8a6945].includes(col)
 if(dirt||col===road||col===0x696c70||col===0x505154)materials.coat(mesh.material,dirt)
 else mesh.material.map=stone
 return mesh
 }
 const road=0x42444a
 ribbon(events[0][1],14,road)
 for(let [i,[name,c,w]] of events.entries()){
 if(i)ribbon(c,w,[road,road,road,0x785238,0xb48656,0xa56639,road,road][i])
 if(i!==2)ribbon(c,w+(i===0?12:i>=3&&i<=5?3:5),i>=3&&i<=5?0x8a6945:i===0?0xb6956a:0x737477,0,.044)
 if([0,6].includes(i))for(let s of [-1,1]){ribbon(c,1,0,s*(w/2+.5),.12);ribbon(c,.22,white,s*(w/2-.2),.14)}
 let p=pose(c,0)
 board(p.x,p.z+w/2+4,2,8,2,name.toUpperCase(),-Math.PI/2)
 part(p.x,p.z+w/2+4,1,.2,2,.2,metal)
 for(let j=0;j<14;j++)for(let k=0;k<2;k++)part(p.x+k*.5,p.z+(j-6.5)*w/14,.155,.51,.035,w/14,(j+k)%2?black:white)
 if(i===0||i===6)for(let j=0;j<c.getLength();j+=8){
 let q=pose(c,j/c.getLength()),off=i?7:15
 if(!i&&(q.z<1770||q.x<4250&&q.z<2010))continue
 let x=q.x-Math.cos(q.yaw)*off,z=q.z+Math.sin(q.yaw)*off
 part(x,z,.74,.32,.78,8.4,metal,q.yaw);part(x,z,.52,.26,1.4,.26,black)
 solid(x,z,.35,8.4,q.yaw)
 if(j%32===0)for(let k=0;k<3;k++)part(x,z,.3+.55*k,1,1,1,k===1?white:red,0,tire)
 }
 }
 function lane(points,w,col=road,lift=.1){return ribbon(curve(points,false),w,col,0,lift)}
 lane([[3700,1500],[4100,1500],[5370,1500]],20)
 lane([[3940,1450],[4080,1450]],64);lane([[4000,1450],[4000,1500]],12)
 lane([[4210,1700],[4340,1650],[4950,1650],[5130,1700]],10)
 lane([[4752,1840],[5220,1840]],16);lane([[4350,1840],[5220,1840]],.2,white,.14)
 lane([[5270,2350],[5340,2350]],18)
 lane([[4170,1500],[4270,1610],[4270,1840],[4350,1840]],12)
 lane([[4960,1410],[5300,1410]],64)
 for(let x=3720;x<5360;x+=10)for(let z of [1495,1500,1505])part(x,z,.14,5,.035,.16,z===1500?0xffc53a:white)
 for(let x=3950;x<4075;x+=4)for(let z of [1435,1465])part(x,z,.13,.12,.03,8,white)
 for(let x=4300;x<4800;x+=60){part(x,1668,.55,.35,1,.35,metal);board(x,1668,1.8,5,1.6,'PIT LANE  →',-Math.PI/2)}
 for(let i=0;i<10;i++){let x=4320-i*6,z=1700+(i%2?3:-3);part(x,z,.15,.2,.05,3,white);part(x,1689,.49,.13,1,.14,metal);board(x,1689,1.13,1.15,1.12,String(i+1),-.75)}
 for(let z of [1430,1570]){let x=z<1500?3694:3715;part(x,z,2,.28,4,.28,black);board(x,z,4,8,2.4,z<1500?'KMX   →   400 m':'400 m   ←   KMX',z<1500?Math.PI:0)}
 for(let z of [1488,1512]){
 part(4100,z,5,4,10,3,black);part(4097.9,z,5,.35,10,1,red);solid(4100,z,4,3)
 for(let i=0;i<3;i++)for(let j=0;j<6;j++)part(4097.65,z+i*.8-.8,3+j*.8,.12,.8,.8,(i+j)%2?white:black)
 }
 part(4100,1500,9,4,4,29,black);part(4100,1500,7,4.3,.18,29,red)
 board(4096.96,1500,9.4,27.8,2.55,'KURUKKANMOOLA MOTORSPORTS PARK',-Math.PI/2)
 board(4096.96,1500,7.67,23,1,'WHERE SPEED MEETS PASSION   •   Powered by PikaForge',-Math.PI/2,'#ba1027')
 badge(4097,1500,12.6,8,-Math.PI/2)
 let sculpture=createVehicle('hatch','#e11c32').mesh;sculpture.scale.set(1.65,1.12,1.8);sculpture.position.set(4100,H(4100,1500)+11.12,1492.1);root.add(sculpture)
 part(4100,1495.5,12.95,3,.17,.65,black)
 const doors=[],arms=[]
 for(let side of [-1,1]){
 let m=new T.Mesh(cube,new T.MeshStandardMaterial({color:metal}));m.scale.set(.32,3,10);m.position.set(4100,H(4100,1500)+1.5,1500+side*5);root.add(m);doors.push([m,side])
 let arm=new T.Group();arm.position.set(4093,H(4093,1500)+1,1500+side*10);root.add(arm);arms.push([arm,side])
 let bar=new T.Mesh(cube,new T.MeshStandardMaterial({color:red}));bar.scale.set(.24,.24,10);bar.position.z=-5*side;arm.add(bar)
 }
 for(let z of [1488,1512]){part(4094,z,1.3,1.6,2.6,1.6,black);part(4094,z,2.55,1.85,.3,1.85,red)}
 for(let z of [1488,1512])part(4097.6,z,8.98,.83,3.62,3.15,black)
 let pillar=solid(4100,1500,.4,20),open=0
 function building(x,z,w,label,face=1){
 let depth=14,y=H(x,z)
 function box(dx,dz,dy,W,h,d,col){part(x+dx,z+dz,dy+y-H(x+dx,z+dz),W,h,d,col)}
 box(0,0,.03,w,.28,depth,metal);box(0,0,5,w+1,.45,16,black);box(0,face*7.8,4.65,w+1,.5,.4,red)
 box(0,-face*6.9,2.4,w,4.8,.3,0xcebfa2);solid(x,z-face*6.9,w,.3)
 for(let s of [-1,1]){box(s*w/2,0,2.4,.3,4.8,14,white);solid(x+s*w/2,z,.3,14)
 box(s*(w/2-.5),face*6,2.4,.65,4.8,.65,black);box(s*w*.32,face*6,2,w*.3,3,.16,0x426777);solid(x+s*w*.32,z+face*6,w*.3,.2)}
 box(0,-face*2,.6,w*.55,1.2,1.1,0x82462c);solid(x,z-face*2,w*.55,1)
 board(x,z+face*8.1,4.6,w,1.7,label,face>0?0:Math.PI)
 }
 building(4076,1480,12,'TICKETS');building(4076,1520,12,'SECURITY',-1)
 ;['REGISTRATION','RACE CONTROL','VIP LOUNGE','DRIVER BRIEFING','TROPHIES','MEDICAL','FIRE & RESCUE','TOILETS','CHAYA KADA','KMX RENTALS','WORKSHOP','FUEL','REPAIRS','SHOWROOM'].forEach((n,i)=>building(4170+i*55,1456,30,n))
 lane([[4750,1476],[4910,1476]],19,road,.086)
 board(4850,1467,6.8,29,3.8,'PikaForge    /    KMX GARAGE\nN   •   35 RACING VEHICLES',0,'#bc1936')
 for(let x of [4837,4863]){part(x,1467,3.6,.24,7.2,.24,metal);solid(x,1467,.3,.3)}
 for(let x of [4808,4832,4850,4880])for(let sign of [-1,1])part(x,1476+sign*2.6,.139,7,.035,.16,white)
 for(let i=0;i<12;i++)building(4420+i*32,1628,30,'PIT   '+(i+1)+'   /   PikaForge')
 for(let i=0;i<3;i++){part(4225,1456,7+i*3,29,2.8,13,0x345362);part(4225,1456,8.5+i*3,31,.32,15,white)}
 for(let i=0;i<8;i++){part(4950,1590+i*3,4-i*.5,165,8-i,3,metal);for(let j=0;j<120;j++)part(4870+j*1.35,1590+i*3,8.3-i,.93,.6,1,j%12<6?red:white)}
 solid(4950,1600,165,24);part(4950,1600,16,172,.6,31,black)
 for(let x=4870;x<=5030;x+=20)part(x,1589,8,.5,16,.5,white)
 for(let [x,z] of [[4326,1700],[4350,1840],[4752,1840],[5200,1696.6]]){
 for(let s of [-10,10]){part(x,z+s,4,.7,8,.7,metal);solid(x,z+s,.7,.7)}
 part(x,z,8,1,2,21,black);board(x-.56,z,8,20,2,'KMX    /    PikaForge    /    KERALA',-Math.PI/2)}
 const signal=new T.MeshStandardMaterial({color:red,emissive:red})
 for(let [x,z] of [[4326,1700],[4350,1840]])for(let j=-2;j<=2;j++){let m=new T.Mesh(new T.SphereGeometry(.45,8,6),signal);m.position.set(x,H(x,z)+6,z+j*1.4);root.add(m)}
 for(let i=0;i<6;i++){
 let v=createVehicle(['hatch','sport','jeep','suv','bike','kart'][i]);v.mesh.position.set(4690+6*i,H(4690+6*i,1478)+.08,1478);scene.add(v.mesh);world.parked.push(v)
 }
 for(let i=0;i<8;i++){let m=createVehicle(i%2?'hatch':'sport',i%3?'#dc2333':'#eec230').mesh;m.position.set(5000+15*i,H(5000+15*i,1410)+.12,1410);m.rotation.y=2.83;detail.add(m);solid(5000+15*i,1410,1.8,4,2.83)}
 for(let [x,z,role] of [[4093,1489,'police'],[4093,1511,'police'],[4076,1480,'worker'],[4610,1456,'worker'],[4720,1456,'driver'],[4445,1456,'doctor']]){
 let m=createPerson(role).mesh;m.position.set(x,H(x,z)+.17,z);detail.add(m)}
 for(let i=0;i<390;i++){let x=4870+((i*37+Math.floor(i/120)*7)%120)*1.35,z=1590+i%8*3;part(x,z,9-i%8,.52,.84,.44,[black,white,0xdc8032][i%3]);part(x,z,9.55-i%8,.2,.24,.21,0x945934,0,leaf)}
 for(let x=4200;x<5450;x+=100)for(let z of [1545,1780,2675]){
 if(z===2675&&[4300,4800,4900,5000,5400].includes(x)||z===1780&&x===4200)continue
 if(roadAt(x,z,5)>=0)continue;part(x,z,9,.32,18,.32,metal);part(x,z,18,5,2,.6,white)}
 let light=new T.PointLight(0xffe7c4,550,45);light.position.set(4094,H(4100,1500)+8,1500);root.add(light)
 // Trackside details are batched with the surrounding sector.
 for(let x=4350;x<=5200;x+=50){
  part(x,1850,1,.13,2,.13,metal)
  if(x<4752&&x%100===50)board(x,1850,2,3,1.4,String(x-4350)+' m',-Math.PI/2)
 }
 for(let x=4150;x<=5320;x+=130){
  part(x,1514,2,.23,4,.23,metal);board(x,1514,4,8,2,'← TRACK    •    MEET →',-Math.PI/2)
 }
 for(let x=4120;x<5350;x+=40){
  for(let z of [1550,1880]){
   if(x<4300||x>5310||roadAt(x,z,9)>=0)continue
   part(x,z,4,.4,8,.4,0x795137)
   for(let j=0;j<6;j++)part(x+2*Math.sin(j*1.047),z+2*Math.cos(j*1.047),8+.25*(j%2),.85,.54,3,0x487636,j*1.047,leaf)
  }
 }
 for(let i=0;i<18;i++){
  let x=4740+i*9,z=2160+Math.sin(i)*8
  if(roadAt(x,z,3)>=0)continue;part(x,z,.25,1.7,.95,1.4,0x786759,i,leaf)
 }
 // Deck boards follow the same triangulation as the dirt, including the crown.
 const trail=events[3][1]
 for(let i=0;i<24;i++){
  let t=.224+i*.0015
  ribbon(curve([trail.getPointAt(t),trail.getPointAt(t+.00152)].map(q=>[q.x,q.z]),false),12,i%2?0xac8054:0x856442,0,.126)
 }
 for(let i=0;i<12;i++){
  let x=5090+15*i
  for(let z of [2339,2361]){part(x,z,.4,.45,.8,.45,0xff650e);part(x,z,.55,.47,.13,.47,white)}
 }
 for(let x of [4030,4060,4120])for(let z of [1490,1510]){
 part(x,z,.4,.53,.86,.53,0xee5712);part(x,z,.56,.55,.16,.55,white)}
 for(let x of [4320,4510,4690,4870,5050,5230]){
  for(let z of [1720,1722])part(x,z,.43,17,.86,.35,metal)
  for(let i=-8;i<=8;i+=2)part(x+i,1721,1.5,.16,3,.16,black)
  for(let i=0;i<6;i++)part(x,1721,1+i*.38,16,.045,.04,metal)
  solid(x,1721,17,2.5)
 }
 const flags=[]
 for(let z of [1483,1517,1477,1523]){
 part(4100,z,6,.18,12,.18,metal)
 let pole=new T.Group();pole.position.set(4100,H(4100,z)+11,z);root.add(pole)
 let flag=new T.Mesh(new T.PlaneGeometry(4,1.6,8,2),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));flag.position.x=2;pole.add(flag);flags.push(pole)}
 const {animate,display}=dress({part,solid,board,root,detail,roadAt,leaf,tire,lane,ribbon,badge,red,white,black,metal,road})
 const plaster=document.createElement('canvas');plaster.width=512;plaster.height=256
 let paint=plaster.getContext('2d')
 paint.fillStyle='#faf9f4';paint.fillRect(0,0,512,256)
 for(let i=0;i<900;i++){let x=i*197%512,h=6+(i*i*17)%99
 paint.fillStyle='rgba(88,72,59,.06)';paint.fillRect(x,0,i%5,h);paint.fillRect(x,256-h*.55,i%8,h)}
 for(let i=0;i<4;i++){paint.fillStyle='#85827b';paint.fillRect(128*i,0,2,256);for(let y of [42,207])paint.fillRect(128*i+14,y,3,3)}
 const grain=new T.CanvasTexture(plaster);grain.colorSpace=T.SRGBColorSpace
 const cement=new T.MeshStandardMaterial({map:grain,roughness:.98})
 materials.coat(cement,true,false);cement.map=grain
 const updateTrees=plantation(root,root.userData.kmxTrees)
 const shared=new T.MeshStandardMaterial({roughness:.85})
 for(let {geo,items} of batches.values()){
 let m=new T.InstancedMesh(geo,geo===concrete?cement:shared,items.length);m.castShadow=m.receiveShadow=true;items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(color))});root.add(m)}
 let badges=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),logos.length);logos.forEach((m,i)=>badges.setMatrixAt(i,m));root.add(badges)
 detail.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});sculpture.traverse(m=>{if(m.isMesh)m.castShadow=true})
 const marks=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0x242328}),240)
 marks.count=0;marks.frustumCulled=false;root.add(marks)
 let mark=0,cool=0,wet=false
 const mist=tyreMist(root)
 function effects(v,dt,slip,dirt){
 cool-=dt
 if(cool>0||Math.abs(v.speed)<4||!(slip||dirt||wet))return
  cool=v.machine?Math.max(.025,.15-Math.abs(v.speed)*.0025-Math.min(.06,v.machine.slip*.012)-v.machine.rpm*.000004):.045
 const p=v.mesh.position,a=v.mesh.rotation.y
 for(let side of [-1,1]){
 let track=v.machine?(v.spec.bike?.02:v.spec.width*.416):.7,back=v.machine?v.spec.wheelbase*.5:1,x=p.x+side*track*Math.cos(a)+back*Math.sin(a),z=p.z-side*track*Math.sin(a)+back*Math.cos(a),y=H(x,z)
 mist.emit(x,y,z,wet,dirt)
 if(slip&&!dirt||v.machine&&dirt){dummy.position.set(x,y+.121,z);dummy.scale.set(.19,.025,1.4);dummy.rotation.y=a;dummy.updateMatrix();marks.setMatrixAt(mark++%240,dummy.matrix);marks.count=Math.min(240,mark);marks.instanceMatrix.needsUpdate=true}
 }}
 return {root,signal,display,roadAt,effects,update(p,dt,night,rain,quality,peers=new Map()){
 wet=rain;mist.step(dt);updateTrees(p,quality);materials.update(dt,rain,quality)
 root.visible=p.x>2700&&p.z>200;detail.visible=Math.abs(p.z-1500)<(quality==='low'?110:350)&&Math.abs(p.x-4550)<900
 light.visible=night&&quality!=='low';animate(dt,night,quality,p)
 flags.forEach((m,i)=>m.rotation.y=1.3+.3*Math.sin(performance.now()*.004+i));let occupied=nearGate(p)||Array.from(peers.values()).some(g=>nearGate(g.position))||world.parked.some(v=>Math.abs(v.mesh.position.x-4100)<8&&Math.abs(v.mesh.position.z-1500)<12)
 open=T.MathUtils.clamp(open+dt*(occupied?1.6:-.75),0,1)
 if(open>=.999&&pillar){world.collision.remove(pillar);pillar=null}
 if(!occupied&&!pillar)pillar=solid(4100,1500,.4,20)
 for(let [m,s] of doors)m.position.z=1500+s*(5+10*open)
 for(let [m,s] of arms)m.rotation.x=s*open*Math.PI/2
 },get open(){return open}}
}


