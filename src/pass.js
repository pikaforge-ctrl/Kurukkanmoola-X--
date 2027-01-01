import {animalRenderer} from './systems/animal-models.js';
import {crossing} from './crossing.js'
import {estateRoad,harvest} from './world-layout.js'
import {settlement,greenBelt,amber} from './highlands.js'
import {passDynamics} from './pass-drive.js'
import {decorate, batchPass} from './pass-detail.js'
import * as T from 'three'
import {stops,roadChains,terrainHeight,surfaceHeight,nearestRoad} from './world-layout.js'
import {box,beam,cylinder,sphere,sign,mat,materials as M} from './materials.js'
import {createVehicle,createPerson} from './entities.js'
import {mulberry32} from './kit/util.js'
export function highPass(scene,world,say,bank,car,audio,refresh){
 const stone=M.stone,wood=M.wood,cream=mat(0xffedca),red=mat(0x923e27),green=mat(0x17534c),gold=mat(0xf9b544),glass=new T.MeshPhysicalMaterial({color:0x85dfef,transparent:true,opacity:.46,roughness:.13}),light=new T.MeshBasicMaterial({color:0xffd477})
 const chunks=[],motions=[],random=mulberry32(771),route=roadChains.at(-1)
 const hint=document.createElement('div')
 hint.style.cssText='position:fixed;bottom:19%;left:50%;transform:translateX(-50%);background:#102e2dee;color:ivory;border-left:4px solid #ffc865;padding:9px 15px;font:600 14px system-ui;pointer-events:none;z-index:12;text-align:center'
 document.body.append(hint);hint.hidden=true
 let gorgeGroup,gorgeFloor,atHarvest=false,honked=-10,gate,slide,closed=false,permit=0,t=0,current=-1,tea=false,spice=false,hire,busy=false,menu=0
 function group(s){
 const g=new T.Group();scene.add(g);g.position.set(s.x,s.y+.16,s.z);g.rotation.y=s.rot;chunks.push(g);return g
 }
 function point(s,u,v){return [s.x+u*Math.cos(s.rot)+v*Math.sin(s.rot),s.z-u*Math.sin(s.rot)+v*Math.cos(s.rot)]}
 function local(s,x,z){return [(x-s.x)*Math.cos(s.rot)-(z-s.z)*Math.sin(s.rot),(x-s.x)*Math.sin(s.rot)+(z-s.z)*Math.cos(s.rot)]}
 const solid=(s,u,v,w,d)=>{let [x,z]=point(s,u,v);world.collision.add({x,z,w,d,rot:s.rot,baseY:s.y-3,height:9})}
 stops.forEach((s,j)=>{
 if(j===4){gorgeGroup=group(s);gorgeFloor=crossing(gorgeGroup,motions,s);return}
 const g=group(s),b=(...a)=>box(g,...a),post=(x,z,h=3)=>b(.16,h+2,.16,x,h/2-1,z,wood)
 const label=(str,w,h,x,y,z,bg)=>{let m=sign(g,str,w,h,x,y,z,bg);m.rotation.y=Math.PI;return m}
 {
 // Match the driveable apron to the road cross section before levelling out.
 const lip=u=>surfaceHeight(...point(s,u,3.78))+.06
 const geo=new T.BoxGeometry(j===6?18:13,3,16,8,1,4)
 const pos=geo.attributes.position
 for(let n=0;n<pos.count;n++){
 const u=pos.getX(n),v=pos.getZ(n)+12
 if(pos.getY(n)>0&&v<8)pos.setY(n,1.5+lip(u)-s.y-.22)
 }
 geo.computeVertexNormals()
 const slab=new T.Mesh(geo,j===5?M.soil:j===10||j===17||j===0?M.stone:M.paving);slab.position.set(0,-1.44,12);slab.receiveShadow=true;if(j!==5)g.add(slab)
 s.lip=lip
 }
 settlement(g,j,s,(...args)=>solid(s,...args),label,random)
 if(j===0||j===3||j>=8){
 if(![13,14].includes(j)){
 const n=createPerson('traveller',j%2===0);g.add(n.mesh);n.mesh.position.set(j===16?3:1,.08,j===10?12.7:13.6);n.mesh.rotation.y=Math.PI;motions.push([g,t=>n.animate(0,t)])
 }
 if(!j){gate=b(.15,.18,8,0,1,0,red);for(let k=-3;k<=3;k++)box(g,.17,.19,.42,0,1,k,cream).userData.gate=true}
 if(j===17||j===18)for(let k=0;k<4;k++)cylinder(g,.54,.54,.26,3,.22+k*.27,10,mat(0x232729))
 }else if(j!==5){
 if(j!==6){label(s.name,5,1,-3,2,6);post(-5,6,2);post(-1,6,2)}else{label('Highland camp',2.6,.53,-8,1.25,8);post(-8.9,8,1.22);post(-7.1,8,1.22)}
 for(let x of [1,4]){b(2,.15,.55,x,.59,9,wood);for(let a of [-.7,.7])b(.12,.6,.4,x+a,.3,9,wood)}
 if(j===2){
 b(4,.14,24,0,0,32,glass)
 for(let k of [-2,2]){b(.14,.27,24,k,0,32,wood);b(.09,.09,24,k,1.2,32,cream);solid(s,k,32,.15,24);for(let z=20;z<=44;z+=3)post(k,z,1.2)}
 solid(s,0,44,4,.14)
 }
 if(j===6){

 for(let i=0;i<30;i++)b(2.5,.18,1,0,terrainHeight(...point(s,0,20+i))-s.y-.18,20+i,wood)
 }
 if(j===7)for(let x of [-40,0,40]){
 const y=terrainHeight(...point(s,x,42))-s.y
 cylinder(g,.58,1.55,33,x,y+16,42,cream)
 const rotor=new T.Group();g.add(rotor);rotor.position.set(x,y+33,40)
 for(let i=0;i<3;i++){const a=i*2.0944;box(rotor,1,15,.35,-7.5*Math.sin(a),7.5*Math.cos(a),0,cream).rotation.z=a}
 motions.push([g,t=>rotor.rotation.z=t*.56])
 }
 
 }
 if([1,2,6,7].includes(j))decorate(g,j,s,random,motions)
 })
 function anchor(i){
 const [x,z]=route.pts[i],[a,b]=route.pts[i+1]
 return {x,z,y:route.ys[i],rot:Math.atan2(z-b,a-x)}
 }
 const mud=anchor(155),brown=mat(0x633c25),wet=mat(0x566469,.09,.25)
 slide=group(mud)
 for(let i=0;i<13;i++)sphere(slide,random()*3,0,random()*8-4,1,random()*1.4+.3,1,i%3?stone:brown)
 slide.visible=false
 const leaves=mat(0x508539),holes=[],pools=[]
 for(let i=4;i<360;i+=6){
 if(i>=64&&i<=80||i===94||i===112)continue
 const s=anchor(i),g=group(s),y=(x,z)=>terrainHeight(...point(s,x,z))-s.y-.16
 if(i%18===4){
 const dist=Math.round(Math.hypot(s.x,s.z)/1000)
 box(g,.7,1.5,.42,0,.45,-5,cream)
 sign(g,'കുറുക്കൻമൂല\n'+dist+' km',1.6,.65,0,.81,-4.76)
 }
 if(i%36===4){
 const foot=Math.min(-1.5,y(0,-7)-.42);cylinder(g,.12,.21,9.5-foot,0,(foot+9.5)/2,-7,stone)
 box(g,1.2,1.5,1,0,6,-7,green)
 const next=anchor(i+2),[a,b]=local(s,...point(next,0,-7))
 const base=y(a,b),top=Math.max(base+8.8,next.y-s.y+9)
 if(nearestRoad(...point(s,a,b),true).distance>5.4){
 cylinder(g,.12,.19,top-base+.6,a,(base+top)/2-.23,b,stone)
 const cable=t=>[a*t,9+(top-9)*t-4*t*(1-t)*.83,-7+(b+7)*t]
 for(let k=0;k<8;k++)beam(g,cable(k/8),cable((k+1)/8),.025,wood)
 }
 beam(g,[0,7.9,-7],[0,8.5,-4.6],.065,stone)
 box(g,.46,.15,1.1,0,8.46,-4.55,stone)
 box(g,.36,.08,.96,0,8.36,-4.55,light)
 const panel=sign(g,'കണ്ണാടിക്കൽ  →  Dam\n←  ചുരുളി  Churuli',4,1,0,3,-5);panel.rotation.y=1.1
 box(g,.14,4,.14,0,1,-5,wood)
 }
 if(i%24===4){
 const runoff=box(g,7,.025,.18,0,.035,-3.35,wet)
 pools.push(runoff)
 motions.push([g,t=>{runoff.position.x=t*4%7-3.5;runoff.position.y=.04+(route.ys[i+1]-s.y)*runoff.position.x/Math.hypot(route.pts[i+1][0]-s.x,route.pts[i+1][1]-s.z);runoff.rotation.z=Math.atan2(route.ys[i+1]-s.y,Math.hypot(route.pts[i+1][0]-s.x,route.pts[i+1][1]-s.z))}])

 s.offset=i%48===4?1.4:-1.4;const pitch=Math.atan2(route.ys[i+1]-s.y,Math.hypot(route.pts[i+1][0]-s.x,route.pts[i+1][1]-s.z));const p=sphere(g,0,.067,s.offset,1.1,.024,.56,wet);p.rotation.z=pitch;pools.push(p);sphere(g,0,.052,s.offset,1.22,.023,.64,brown).rotation.z=pitch
 holes.push(s)
 }
 if(i>=10&&i<85&&Math.abs(i-72)>10){
 const inst=new T.InstancedMesh(new T.SphereGeometry(1,6,4),leaves,300),obj=new T.Object3D()
 for(let k=0;k<60;k++){
 const x=random()*78-39,z=-10-random()*33,h=y(x,z)
 for(let l=0;l<5;l++){
 obj.position.set(x,h+.83,z);obj.rotation.set(.8,l*1.26,0,'YXZ');obj.scale.set(.27,1.36,.14);obj.updateMatrix();inst.setMatrixAt(k*5+l,obj.matrix)
 }
 if(k%11===0){
 const tall=15+random()*9
 cylinder(g,.14,.4,tall,x,h+tall*.5-.4,z,cream,7)
 for(let l=0;l<4;l++){
 const dx=Math.sin(l*2.4)*2.3,dz=Math.cos(l*2.4)*2.3,cy=h+tall-l*1.14
 beam(g,[x,cy-4,z],[x+dx,cy,z+dz],.13,wood)
 sphere(g,x+dx,cy,z+dz,2.25,2.85,2.1,l%2?green:leaves)
 }
 }
 if(k%4===0)sphere(g,x,h+.53,z+2,.21,.21,.21,k%8?gold:cream)
 }
 g.add(inst);motions.push([g,t=>inst.rotation.z=.003*Math.sin(t*2+i)])
 }
 }
 
 // Exposed cut, seepage and road maintenance lay-by.
 for(let i of [52,148,160]){
 const s=anchor(i),g=group(s)
 for(let k=-6;k<=6;k++){
 const h=terrainHeight(...point(s,k*2,-9))-s.y
 sphere(g,k*2,h+1,-9,2.6,4+random()*4,3,k%4?stone:green)
 solid(s,k*2,-9,2.1,5)
 if(k%3===0)pools.push(box(g,.25,5,.06,k*2,h+2,-6,wet))
 }
 for(let k=0;k<6;k++)sphere(g,k*.78,.22,-4.7,.46,.28,.38,cream)
 box(g,4,.44,.2,0,1,-4.7,gold)
 for(let x of [-1.6,1.6])box(g,.1,2,.1,x,.4,-4.7,red)
 }
 
 for(let i=63;i<82;i++){
 const s=anchor(i),g=group(s),[a,b]=route.pts[i+1],len=Math.hypot(a-s.x,b-s.z),rise=route.ys[i+1]-s.y
 for(const side of [-1,1]){
 solid(s,len/2,side*4.05,len+.3,.24)
 beam(g,[0,.82,side*4.05],[len,rise+.82,side*4.05],.094,cream)
 for(let k=0;k<3;k++){
 box(g,.16,1,.18,k*len/3,k*rise/3+.37,side*4.05,wood)
 box(g,.18,.14,.2,k*len/3,k*rise/3+.82,side*4.05,light)
 }
 }
 box(g,Math.hypot(len,rise)+.14,.74,8.2,len/2,rise/2-.55,0,stone).rotation.z=Math.atan2(rise,len)
 }
 // Stone-lined drains and shallow streams feeding the valley.
 for(const i of [120,194,238,320]){
 const s=anchor(i),g=group(s)
 const ripples=new T.InstancedMesh(new T.BoxGeometry(.46,.04,.09),cream,24),mx=new T.Matrix4();g.add(ripples);ripples.frustumCulled=false
 for(let side of [-1,1]){
 const h=v=>terrainHeight(...point(s,0,v))-s.y-.16
 const z=5.1*side
 cylinder(g,.69,.69,1.2,0,h(z)+.26,z,stone).rotation.x=Math.PI/2
 cylinder(g,.49,.49,1.24,0,h(z)+.26,z,brown).rotation.x=Math.PI/2
 for(let n=0;n<12;n++){
 const a=side*(5.6+n*1.3),b=a+side*1.3,y0=h(a)+.12,y1=h(b)+.12
 const water=box(g,1.1,.09,Math.hypot(1.3,y1-y0)+.09,0,(y0+y1)/2,(a+b)/2,wet)
 water.rotation.x=-Math.atan((y1-y0)/(b-a))
 for(const k of [-1,1])sphere(g,k*.71,y0,a,.42,.34,.88,n%3?stone:green)
 const index=n+(side>0?12:0)
 motions.push([g,(t,rain)=>{
 const f=(t*(rain?2.3:1.1)+n*.137)%1,r=y0>y1?f:1-f
 ripples.setMatrixAt(index,mx.makeTranslation(.22*Math.sin(n+t),T.MathUtils.lerp(y0,y1,r)+.065,T.MathUtils.lerp(a,b,r)));if(index===23)ripples.instanceMatrix.needsUpdate=true
 }])
 }
 }
 }
 const animals=[]
 for(const [i,kind,size] of [[28,'deer',1],[90,'elephant',2.3],[112,'monkey',.52],[136,'boar',.85]]){
 const s=anchor(i),g=group(s),a=new T.Group();g.add(a);a.scale.setScalar(size)
 const m=kind==='elephant'?mat(0x625e59):brown
 sphere(a,0,1,0,.48,.51,.83,m);sphere(a,0,1.43,.68,.36,.39,.38,m)
 let legs=[]
 for(let k of [-1,1]){
 for(let l of [-1,1])legs.push(cylinder(a,.13,.1,.87,.25*k,.44,.42*l,m))
 if(kind==='deer')beam(a,[k*.13,1.7,.68],[k*.38,2.13,.58],.04,m)
 if(kind==='elephant')sphere(a,k*.38,1.45,.6,.32,.44,.1,m)
 }
 if(kind==='elephant')beam(a,[0,1.5,.95],[0,.27,1.27],.12,m)
 if(kind==='monkey')beam(a,[0,1,-.6],[0,2,-1.3],.06,m)
 animals.push({s,a,kind})
 const renderer=animalRenderer(g)
 const actor={kind:kind==='monkey'?'macaque':kind,state:'walk',x:0,phase:i,scale:1}
 motions.push([g,t=>{
   const z=12*Math.sin(t*.135+i)
   a.position.set(0,surfaceHeight(...point(s,0,z))-s.y-.16,z)
   a.rotation.y=Math.cos(t*.135+i)>0?0:Math.PI
   Object.assign(actor,{z,y:a.position.y,yaw:a.rotation.y})
   a.visible=!renderer.draw(actor,t)
   if(a.visible)legs.forEach((m,k)=>m.rotation.x=Math.sin(t*6+k*3)*.32)
 }])
 }
 greenBelt(scene,world,route,group,random,motions);const detail=batchPass(chunks,gate,slide,pools)
 const food={3:[['Coffee',25]],10:[['Tea',10],['Pazhampori',15],['Vada',12]],12:[['Homemade chocolate',45]],15:[['Kerala meals',80],['Appam & stew',65]]}
 function action(){
 const j=current,f=food[j]
 if(f)return f[menu%f.length].join(' ₹')+(f.length>1?' · ] next':'')
 return ({0:'Vehicle inspection',5:atHarvest?'Harvest cardamom':'Estate track · enter through gate',8:'Talk to resident',9:tea?'Tea loaded · drive to Tea depot':'Take tea delivery job',11:spice?(spice==='estate'?'Sell cardamom ₹65':'Sell back ₹40'):'Buy cardamom ₹45',16:'Hire jeep ₹100',17:'Replace tyre ₹25',18:'Repair vehicle ₹70',19:tea?'Deliver tea ₹350':'Tea jobs at factory'})[j]||'Explore on foot'
 }
 async function use(){
 const j=current,v=car()
 if(j<0)return say('High Range Pass · follow Kannadikal Switchback east to Dam Road')
 if(busy||Math.abs(v?.speed||0)>1)return say('Stop first')
 busy=true
 try{
 if([0,17,18].includes(j)&&!v)return say('Bring your vehicle here')
 if(j===0){permit=t+32;return say('Inspection passed · proceed slowly')}
 if(j===8)return say('The tea factory hires drivers. Take a load to the depot near Dam Road.')
 if(j===9){tea=true;return say('Deliver tea to Tea depot near Dam Road · ₹350')}
 if(j===19&&tea){if(!v)return say('Bring the delivery vehicle');if(await bank(350)){tea=false;say('Tea delivered · ₹350 earned')}return}
 if(j===5){if(!atHarvest)return say('Follow the muddy track to Elamala harvest shed');if(spice)return say('You already have a sack');spice='estate';return say('One sack collected · sell at Spice exchange')}
 
 if(j===11){if(await bank(spice?(spice==='estate'?65:40):-45)){spice=!spice;say(spice?'Cardamom purchased':'Cardamom sold')}return}
 if(j===16){
 if(hire||v)return say(hire?'Your jeep is already hired':'Exit your vehicle first')
 const [x,z]=point(stops[j],-3,8)
 if(await bank(-100)){hire=createVehicle('jeep');hire.fuel=100;hire.mesh.rotation.y=stops[j].rot;hire.mesh.position.set(x,Math.max(stops[j].y+.22,surfaceHeight(x,z))+.08,z);scene.add(hire.mesh);world.parked.push(hire);say('Jeep ready by the stand')}
 return
 }
 if(j===17||j===18){if(await bank(j===17?-25:-70)){v.flat=false;v.tyreWear=0;if(v.machine){v.machine.puncture=false;v.machine.wear=0;if(j===18)Object.assign(v.machine,{brakes:0,damage:0,shock:0,hitSide:0})}if(j===18){v.passWear=v.kmxWear=v.heat=0}say('Service complete')}return}
 if(food[j]){const [name,cost]=food[j][menu%food[j].length];if(await bank(-cost)){refresh();say(name+' · served fresh')};return}
 say(stops[j].name+' · '+action())
 }finally{busy=false}
 }
 const near=(s,x,z,d)=>Math.abs(x-s.x)<d&&Math.abs(z-s.z)<d
 return {use,
 limit(p,player,fx,fz,want){
 const ahead=(x,z)=>(x-p.x)*fx+(z-p.z)*fz
 if(closed&&near(mud,p.x,p.z,32)&&ahead(mud.x,mud.z)>0)return Math.min(want,Math.max(0,(ahead(mud.x,mud.z)-8)*.62))
 for(const {s,a} of animals)if(near(s,p.x,p.z,23)&&Math.abs(a.position.z)<5&&ahead(s.x,s.z)>0)return Math.min(want,Math.max(0,ahead(s.x,s.z)-6))
 const d=ahead(player.x,player.z)
 if(d>0&&d<28&&Math.abs((player.x-p.x)*fz-(player.z-p.z)*fx)<2.3){
 if(t-honked>8){
 honked=t
 const [ctx,out]=audio()
 if(ctx&&out&&ctx.state==='running')for(const f of [392,493]){
 const o=ctx.createOscillator(),gain=ctx.createGain();o.frequency.value=f;o.type='triangle';gain.gain.value=.09;gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.32);o.connect(gain).connect(out);o.start();o.stop(ctx.currentTime+.34)
 }
 }
 return Math.min(want,Math.max(0,(d-6)*.45))
 }
 return Math.min(want,8)
 },
 next(){menu++},
 floor(x,z){
 const localBed=gorgeFloor(x,z)
 for(const s of stops)if(s!==stops[4]&&s!==stops[5]&&near(s,x,z,48)){
 const [u,v]=local(s,x,z)
 if(Math.abs(u)<(s===stops[6]?9:6.5)&&v>=4&&v<8)return T.MathUtils.lerp(s.lip(u),s.y+.22,(v-4)/4)
 if((Math.abs(u)<(s===stops[6]?9:6.5)&&v>=8&&v<=20)||(s.i===34&&Math.abs(u)<2&&v>20&&v<=44))return s.y+.22
 }
 return localBed
 },
 blocks(x,z,r){
 for(const s of [stops[0],mud])if(near(s,x,z,9)&&(s===mud?closed:t>=permit&&!!car())){
 const [u,v]=local(s,x,z);if(Math.abs(u)<r+.4&&Math.abs(v)<4)return true
 }
 return false
 },
 damage(v,lost){if(current>=0||nearestRoad(v.mesh.position.x,v.mesh.position.z).road.name===route.name){v.passWear=.22;if(lost>12)v.flat=true}},
 drive(v,input,dt){return passDynamics(v,input,dt,holes,mud,local)},
 tick(p,time,night,weather,active,q){
 t=time
 amber.emissiveIntensity=night?1.7:.02
 const rain=weather==='rain'
 for(const g of chunks)g.visible=g.position.distanceToSquared(p)<(q==='low'?165:q==='high'?380:265)**2
 gorgeGroup.userData.riverUpdate(p,q);detail(p,q);for(const [g,fn] of motions)if(g.visible)fn(t,rain)
 for(const m of pools)m.visible=rain
 closed=rain&&t%105<23&&(closed||!near(mud,p.x,p.z,12));if(t>=permit&&permit>0&&near(stops[0],p.x,p.z,6))permit=t+1;slide.visible=closed&&near(mud,p.x,p.z,300)
 gate.visible=t>=permit;for(const c of gate.parent.children)if(c.userData.gate)c.visible=gate.visible
 const atShed=Math.hypot(p.x-harvest[0],p.z-harvest[1])<22;const j=atShed?5:stops.findIndex(s=>Math.hypot(s.x-p.x,s.z-p.z)<23)
 if(current!==j)menu=0
 current=j;atHarvest=atShed
 const v=car(),wild=animals.find(({s,a})=>near(s,p.x,p.z,45)&&Math.abs(a.position.z)<6)
 let msg=j>=0?stops[j].name+(v?.machine?'  ·  Shift+O  ':'  ·  O  ')+action():closed&&near(mud,p.x,p.z,95)?'Landslide · clears in '+Math.ceil(23-t%105)+' s':wild?'Wildlife crossing · '+wild.kind:v?.flat?'Flat tyre · visit Tyre service':v?.heat>.72?'Hot brakes · slow down':tea?'Tea depot · '+Math.round(Math.hypot(p.x-stops[19].x,p.z-stops[19].z))+' m':''
 hint.hidden=!active||!msg;if(hint.textContent!==msg)hint.textContent=msg
 if(p.z>1950&&p.x<1200&&p.y>120){
 const fog=Math.max(0,Math.sin(t*.108+p.x*.004+p.z*.005))
 scene.fog.density=Math.max(scene.fog.density,.0027*Math.min(1,(p.y-120)/80))
 scene.fog.density+=Math.min(1,(p.y-120)/160)*fog*fog*(rain?.012:weather==='cloud'?.007:.002)
 }
 }}
}
