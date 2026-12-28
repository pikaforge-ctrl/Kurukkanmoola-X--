import * as T from 'three'
import {events,pose,curve} from './kmx-layout.js'
import {terrainHeight as H} from './world-layout.js'
import {createPerson,createVehicle} from './entities.js'

export function dress({part,solid,board,root,detail,roadAt,leaf,tire,lane,ribbon,badge,red,white,black,metal,road}){
 const yellow=0xffbd28,teal=0x008979,blue=0x165895,cream=0xe6d4af
 const tubes=new T.CylinderGeometry(.5,.6,1,7)
 const bulbs=new T.BoxGeometry(),trees=[],staff=[]
 let state=1978
 function rnd(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 // Rows of rubber trees, windbreaks and undergrowth. Keep the whole crown clear.
 function tree(x,z,scale=1){
  if(roadAt(x,z,10)>=0||x<4115||x>5485||z>2735||z<1910)return
  trees.push([x,z])
  // Two historical random draws keep the planting layout stable.
  rnd();rnd()
  part(x,z,.45,2.6,.84,1.6,0x4b6b37,x,leaf)
  solid(x,z,.52,.52)
 }
 for(let [x0,x1,z0,z1,step] of [[4960,5360,1920,2270,16],[4680,4950,1940,2260,22],[4260,5360,2530,2690,21],[4310,4680,1920,2010,18],[4160,4260,2020,2550,20],[5310,5400,1940,2580,20]]){
  for(let x=x0;x<x1;x+=step)for(let z=z0;z<z1;z+=step)if(rnd()>.22)tree(x+rnd()*4,z+rnd()*4,.85+rnd()*.3)
 }
 root.userData.kmxTrees=trees
 // Drainage and staggered advertising panels on the spectator side of the wall.
 for(let x=4110;x<5500;x+=10){
  for(let z of [1352,2748]){
   part(x,z,.04,10,.09,.66,metal)
   if(x%60===0){badge(x,z===1352?1350.35:2749.65,2.6,7,z===1352?0:Math.PI)}
  }
 }
 for(let x=4140;x<5480;x+=120)board(x,2749.64,2.5,20,3.1,x%240===60?'KMX    /    KERALA':'PikaForge   •   RACING',Math.PI,'#ad1724')
 // Paddock, walkways and staffed service frontages.
 lane([[4150,1476],[4920,1476]],26,0x696c70,.072)
 lane([[4150,1466],[4920,1466]],4,0xbab5a4,.12)
 lane([[4850,1480],[4980,1410]],10,road,.078)
 lane([[4395,1642],[4790,1642]],13,0x848583,.074)
 lane([[4280,1800],[4280,1910],[4500,1950],[4720,1940],[4990,1910],[5310,1900]],9,0x636461,.056)
 for(let x=4170;x<=4885;x+=55){
  for(let s of [-1,1]){
   for(let k=-2;k<=2;k++)part(x+s*9.6+k*2.05,1462.15,2,.12,3.15,.14,metal)
   part(x+s*9.6,1462.2,2,9.2,.12,.13,white)
   part(x+s*13,1465,.37,.9,.82,.9,0x93714f)
   part(x+s*13,1465,1,.9,.66,.9,0x416a35,0,leaf)
   part(x+s*5,1452.6,.85,.95,1.65,.48,black)
   part(x+s*5,1453,1.6,1.35,.84,.14,0x284c61)
  }
  part(x,1456,5.8,5,1.2,2.7,metal)
  for(let k=0;k<5;k++)part(x-2+k,1457.38,5.8,.5,.75,.06,black)
  if(x!==4225)part(x,1463.8,5.36,31,.45,.45,red)
 }
 for(let i=0;i<12;i++){
  let x=4420+i*32
  for(let side of [-1,1]){
   part(x+side*5.4,1641,.14,.15,.03,10,yellow)
   for(let j=0;j<4;j++)part(x+side*7.1,1636.5,.31+j*.55,1.15,1,1.15,black,0,tire)
   part(x+side*13,1635.1,2.3,.5,4.6,.55,red)
  }
  part(x,1636,5.45,31,.6,1.1,i%2?red:black)
  part(x,1634,3.9,11,.18,.15,white)
  for(let k=-3;k<=3;k++)part(x+k*4,1635,6.9,.15,2.4,.15,metal)
  part(x,1635,8,30,.14,.14,metal)
  if(i%3===0){
   const m=createVehicle('hatch',i%2?'#e23736':'#0c9297').mesh
   m.position.set(x,H(x,1638)+.1,1638);m.rotation.y=Math.PI;detail.add(m);solid(x,1638,1.9,4.1)
  }
 }
 for(let [x,z,role] of [[4417,1639,'worker'],[4519,1639,'driver'],[4615,1639,'worker'],[4694,1474,'driver'],[4170,1453,'worker'],[4609,1453,'worker'],[4290,1466,'driver'],[4075,1486,'police']]){
  let person=createPerson(role);person.mesh.position.set(x,H(x,z)+.17,z);person.mesh.rotation.y=Math.PI;detail.add(person.mesh);staff.push(person)
 }
 for(let i=0;i<8;i++){
  let x=5000+i*15
  for(let s of [-1,1])part(x+s*4,1410,.14,.14,.045,11,white)
  part(x,1404,.14,8,.04,.15,yellow)
  part(x,1397,3.5,.35,7,.35,metal)
  part(x,1397,7,14,.35,1.3,i%2?red:black)
  part(x,1397,6.65,11,.18,.28,white)
 }
 board(5052,1398,5.2,29,3,'KMX   /   CAR MEET',0,'#b5122c')
 // Reinforced portal, protected walkways and traffic islands.
 for(let side of [-1,1]){
  let z=1500+side*12
  for(let j=0;j<6;j++)part(4097.47,z,5.85+j*.48,.23,.17,2.85,metal)
  part(4098,z,10.85,4.8,.28,4,white)
  for(let i=0;i<6;i++){
   let x=4089-i*2.4
   part(x,1500+side*10.5,.25,2.42,.5,.85,i%2?white:red)
  }
  for(let i=0;i<3;i++){
   let x=4080+i*5
   part(x,1500+side*8,.16,.38,.055,3.9,white)
  }
  for(let j=0;j<4;j++)part(4099,z+side*2,11.8+j*.6,.15,.6,.15,metal)
 }
 for(let i=0;i<4;i++){
  let z=1492.5+i*5
  part(4098,z,6.68,1,.6,3.9,black)
  part(4097.45,z,6.66,.14,.26,2.65,i<2?0x32ec94:0xff3349,0,bulbs)
 }
 part(4097.64,1500,10.91,.21,.12,27,red,0,bulbs)
 for(let x=3850;x<4060;x+=15)for(let s of [-1,1]){
  let z=1500+s*12
  part(x,z,.4,.45,.9,.45,black);part(x,z,.86,.49,.19,.49,yellow)
 }
 for(let x of [4010,4050])for(let j=0;j<18;j++)part(x,1491.5+j,.128,.6,.09,1,j%2?yellow:black)
 // Grandstand trusses, access steps, sky boxes and television gantries.
 for(let x=4870;x<=5030;x+=20){
  part(x,1600,15,.42,.45,31,white);part(x,1614,13,.36,4,.36,metal)
  part(x,1614,11,19,.36,.4,black)
  for(let j=0;j<8;j++)part(x,1590+j*3,8.13-j,1.45,.23,3,0xd4c4aa)
 }
 part(4950,1615,15.54,173,1.55,.54,red)
 for(let x=4880;x<5030;x+=47)board(x,1615.5,15.6,38,2.2,'KMX    /    PikaForge',0,'#b91429')
 for(let x of [4326,4350,4752,5200]){
  let z=x===4350||x===4752?1840:x===5200?1696.6:1700
  for(let s of [-1,1])for(let j=0;j<7;j++){
   part(x,z+s*10,j+.54,1,.34,1,j%2?red:white)
  }
  part(x,z,9.18,1.4,.21,21,red,0,bulbs)
  part(x,z,6.94,1.3,.12,20,white)
 }
 for(let x=4365;x<5220;x+=6)for(let side of [-1,1]){
  let z=1840+side*9.4
  part(x,z,.45,6,.9,.65,x%24<12?white:red)
  solid(x,z,6,.9)
 }
 for(let side of [-1,1]){
  lane([[4350,1840+side*7.65],[5220,1840+side*7.65]],.22,white,.14)
  for(let z of [side*2.6,side*4.4])lane([[4352,1840+z],[4580,1840+z]],.25,0x26262b,.105)
 }
 for(let x=4390;x<=5250;x+=60){
  part(x,1681,.55,42,1.1,.5,black);solid(x,1681,42,.5)
  board(x,1681.3,.65,16,1,'KMX  /  PikaForge',0,x%120===70?'#ba1526':'#131d2a')
 }
 // Circuit markings, kart blocks, rubber traces and rally chevrons.
 for(let i of [0,2,3,4,5,6,7]){
  let [,c,w]=events[i],L=c.getLength()
  for(let side of [-1,1]){
   if(i===2||i===7)ribbon(c,.38,side>0?yellow:white,side*(w/2-.65),.128)
   if(i!==7)ribbon(c,i===2?1.4:.48,[3,4,5].includes(i)?0x795135:0x2d3034,side*(i===2?5:1.15),.105)
   let step=i===6?3:i===0?45:19
   for(let j=step;j<L-3;j+=step){
    let q=pose(c,j/L),off=w/2+(i===0?10:i===6?2.7:3.8)
    let x=q.x+side*Math.cos(q.yaw)*off,z=q.z-side*Math.sin(q.yaw)*off
    if(roadAt(x,z,1.65)>=0||i===0&&z<1790||i===7)continue
    if(i===6){
     if(j%120<12)continue
     part(x,z,.36,.78,.72,2.98,j%12<6?blue:yellow,q.yaw);solid(x,z,.78,2.95,q.yaw)
    }else if(i===2){
     for(let k=0;k<3;k++)part(x,z,.28+.55*k,1,1,1,k===1?red:black,0,tire)
     solid(x,z,1,1)
    }else{
     part(x,z,.74,.22,1.48,.22,white)
     part(x,z,1.26,.26,.42,.26,i===5?yellow:red)
     if(i===4&&j%95===0)board(x,z,1.9,2.45,1.15,'KMX   /   SS 1',q.yaw,'#994523')
    }
   }
  }
 }
 for(let x of [4420,4580]){
  let points=Array.from({length:48},(_,k)=>[x+28*Math.sin(k*Math.PI/24),2110+28*Math.cos(k*Math.PI/24)])
  let ring=curve(points);ribbon(ring,53,0x505154,0,.058);ribbon(ring,.44,yellow,0,.136)
  for(let r of [-9,8,9.5])ribbon(ring,.6,0x2c3035,r,.119)
 }
 for(let x=5050;x<5330;x+=6)for(let s of [-1,1]){
  const z=2350+s*12
  part(x,z,.57,.36,1.2,.36,metal)
  part(x,z,.72,6.15,.4,.22,x%12<6?black:yellow)
  solid(x,z,6,.44)
 }
 for(let x of [5070,5295])for(let side of [-1,1]){
  let z=2350+side*15
  part(x,z,5,.22,10,.22,white)
  board(x-.14,z,7.6,3.5,4.6,'KMX\nAIR',-Math.PI/2,'#bf1132')
 }
 for(let x of [5115,5122,5129,5136])for(let s of [-1,1])
  lane([[x,2350+s*6],[x+4,2350]],.7,yellow,.145)
 for(let x=5160;x<=5260;x+=20){part(x,2339,.8,.2,1.6,.2,metal);board(x,2339,1.8,4,1.4,(x-5150)+' m',-Math.PI/2)}
 // Stadium banks and a small pool of local lights instead of one light per lamp.
 for(let x of [4250,4460,4810,5040,5310])for(let z of [1750,1895,2525]){
  if(roadAt(x,z,8)>=0)continue
  part(x,z,11,.46,22,.46,metal,0,tubes);part(x,z,22,6,3,.64,black)
  for(let a=-2;a<=2;a++)for(let b=-1;b<=1;b++)part(x+a,z,22+b*.85,.83,.64,.74,white,0,bulbs)
  solid(x,z,.6,.6)
 }
 let glow=new T.MeshStandardMaterial({emissive:0xffe9cb,emissiveIntensity:.32})
 const light=new T.PointLight(0xffe2bb,0,64);root.add(light)
 let clock=0,initialized=false
 const panel=document.createElement('canvas');panel.width=1024;panel.height=512
 const ctx=panel.getContext('2d'),map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace
 const screen=new T.Mesh(new T.PlaneGeometry(20,10),new T.MeshBasicMaterial({map}))
 screen.position.set(4830,H(4830,1610)+10,1610.48);root.add(screen)
 part(4830,1610,10,20.6,10.6,.8,black)
 for(let x of [4823,4837]){part(x,1610,3,.7,6,.7,metal);solid(x,1610,.8,.8)}
 let last=''
 function display(r){
  let key=r?r.name+Math.floor(r.t):'records'
  if(last===key)return
  last=key
  ctx.fillStyle='#09131d';ctx.fillRect(0,0,1024,512)
  ctx.fillStyle='#cc1234';ctx.fillRect(0,0,1024,90);ctx.fillStyle='white';ctx.font='italic 900 55px Arial'
  ctx.fillText(r?'KMX    /    LIVE TIMING':'KMX    /    PERSONAL BESTS',32,64)
  if(r){
   ctx.font='bold 70px Arial';ctx.fillText(r.name.toUpperCase(),33,200,940)
   ctx.fillStyle='#ffe260';ctx.font='bold 108px monospace';ctx.fillText(r.t<0?'START '+Math.ceil(-r.t):Math.floor(r.t)+' s',32,343,950)
   ctx.font='bold 54px Arial';ctx.fillText('LAP '+(r.lap+1)+' / '+r.laps+'     CP '+r.index+' / '+r.count,35,453)
  }else{
   ctx.font='bold 38px Arial'
   events.forEach(([name],i)=>{ctx.fillStyle='#fff';ctx.fillText(name.toUpperCase(),32,138+i*49);ctx.fillStyle='#fbc845';ctx.fillText((globalThis.localStorage?.['kmxBest'+i]||'—')+' s',740,138+i*49)})
  }
  map.needsUpdate=true
 }
 display(null)
 const animate=(dt,night,quality,p)=>{
  if(!initialized){for(let obj of root.children)if(obj.geometry===bulbs)obj.material=glow;initialized=true}
  glow.emissiveIntensity=night?2.3:.23
  light.visible=night&&quality!=='low'&&p.x>4100&&p.x<5500&&p.z>1350&&p.z<2750
  if(light.visible){let x=Math.round(p.x/100)*100,z=Math.round(p.z/100)*100;light.position.set(x,H(x,z)+20,z);light.intensity=800}
  clock+=dt
  if(detail.visible)for(let person of staff)if(person.mesh.position.distanceTo(p)<95)person.animate(0,clock)
 }
 return {animate,display}
}

