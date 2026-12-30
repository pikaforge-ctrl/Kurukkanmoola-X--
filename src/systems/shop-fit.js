import * as T from 'three'
const names=['grocery','super','veg','fish','meat','restaurant','textile','mobile','pharmacy','hardware','bakery','tea','jewel']
const colors=['#6a4229','#286949','#506331','#17617e','#922f29','#78412a','#913550','#1b405f','#087f7e','#c86b24','#86462d','#425a44','#421c32']
export function shopDisplays(models,scene){
 const batches=new Map(),dummy=new T.Object3D()
 function add(u,r,key,x,y,z,w,h,d,angle){
  if(!batches.has(key))batches.set(key,{list:[],mesh:null})
  const c=Math.cos(r.rot),s=Math.sin(r.rot)
  dummy.position.set(r.x+c*x+s*z,r.y+y,r.z-s*x+c*z)
  dummy.rotation.y=r.rot+angle
  dummy.scale.set(w,h,d);dummy.updateMatrix()
  const entry=dummy.matrix.clone();entry.key=key;(u.displays??=[]).push(entry);batches.get(key).list.push(entry)
 }
 let lastX=Infinity,lastZ=Infinity
 function update(p,force=false){
  if(!force&&Math.abs(p.x-lastX)+Math.abs(p.z-lastZ)<1)return
  lastX=p.x;lastZ=p.z
  for(const [key,b] of batches){
   const near=b.list.filter(m=>!m.inUse&&(m.elements[12]-p.x)**2+(m.elements[14]-p.z)**2<21**2)
   if(!near.length){if(b.mesh)b.mesh.visible=false;continue}
   if(!b.mesh||b.mesh.instanceMatrix.count<near.length){
    if(b.mesh){scene.remove(b.mesh);b.mesh.dispose()}
    const src=models.getObjectByName(key)
    b.mesh=new T.InstancedMesh(src.geometry,src.material,Math.max(24,near.length*2))
    b.mesh.frustumCulled=false;b.mesh.receiveShadow=true
    scene.add(b.mesh)
   }
   b.mesh.visible=true;b.mesh.count=near.length
   near.forEach((m,j)=>b.mesh.setMatrixAt(j,m));b.mesh.instanceMatrix.needsUpdate=true
  }
 }
 return {update,fit({u,r,kind,x0,x1,hd,flat,box,cans,stock,lit}){
 const i=names.indexOf(kind),accent=colors[i],metal='#a5afb2',wood='#563622',ivory='#ede4ce',gold='#dba342'
 const mid=(x0+x1)/2,w=x1-x0,rear=-hd+.55
 const item=(x,y,z,a,b,c,t)=>box(x,y,z,a,b,c,t,false,stock)
 const drum=(x,y,z,d,h,t)=>cans.push([x,y,z,d,h,d,t])
 const panel=(id,x,y,z,a,b,angle=0)=>{
  if(id===14)return
  add(u,r,'Rack'+id,x,y,z,a/2,b/2,b<1?.47:.88,angle)
 }
 const top=(id,x,y,z,a,b)=>add(u,r,'Tray'+id,x,y,z,a,Math.min(1,a*1.4),b,0)
 const food=i===5||i===11, cold=i===3||i===4
 const trim=i===12?gold:cold||i===8||i===7?metal:wood
 const count=Math.max(1,Math.round((w-.4)/2.15)),span=(w-.4)/count
 box(mid,1.4,rear-.19,w-.32,2.58,.37,accent,true)
 for(let j=0;j<count;j++){
  const x=x0+.2+span*(j+.5)
  panel(i===6&&j%2?15:i,x,1.25,rear+.012,span-.065,1.97)
  box(x,2.29,rear+.04,span,.085,.18,trim)
  box(x,2.23,rear+.12,span*.84,.025,.045,i===12?'#ffdb80':'#fff6e5',false,lit)
  box(x-span/2,1.26,rear+.04,.055,2,.1,trim)
 }
 const run=hd*1.36
 for(const s of [-1,1]){
  const x=mid+s*(w/2-.29)
  box(x,1.34,-.32,.22,2.46,run,accent,true)
  const n=Math.round(run/2)
  for(let j=0;j<n;j++){
   const z=-.32-run/2+(j+.5)*run/n
   const id=i===6&&s===1?15:i===12&&s===1?13:i===5?11:i===1&&j%2?0:i===0&&j%2?1:i
   const rail=x-s*.18
   box(rail,1.42,z-run/n*.5,.14,1.94,.063,trim)
   if(food || cold || (i===2&&s===1)){
    box(rail,1.42,z,.09,1.88,run/n-.058,food?'#b78c59':'#aec7c8')
    if(j===0)panel(food?11:id,x-s*.234,1.65,z,1.12,.86,-s*Math.PI/2)
    if(cold)for(let k=0;k<4;k++)box(x-s*.24,.72+k*.43,z,.04,.012,run/n,metal)
    continue
   }
   for(let k=0;k<3;k++)box(rail,.54+k*.89,z,.21,.04,run/n,trim)
   panel(id,x-s*.12,1.43,z,run/n-.055,1.78,-s*Math.PI/2)
   box(x-s*.13,.5,z,.17,.08,run/n,trim)
  }
 }
 box(mid,2.8,.2,Math.min(2.3,w*.6),.055,.16,i===12?'#ffe48b':'#fffdf7',false,lit)
 const a=Math.min(w-1.94,food?1.38:2.45),x=x0+.45+a/2,z=food?-hd+1.57:hd-2.25
 const cos=Math.cos(r.rot),sin=Math.sin(r.rot);u.counter={cos,sin,y:r.y,hw:a/2,x:r.x+x*cos+z*sin,z:r.z-x*sin+z*cos}
 box(x,.584,z,a,.96,.72,accent,true)
 box(x,1.09,z,a+.06,.075,.81,trim)
 box(x,.22,z+.37,a,.065,.04,trim)
 if([2,10,11,12,0,1,8].includes(i))panel(i===12?13:i,x,.65,z+.37,a-.09,.74)
 if(w>4.7 && !food && i!==1){
   const q=x1-.99
   box(q,.49,.14,.88,.78,2.32,accent,true)
   for(let k=0;k<3;k++){
    const v=.14+(k-1)*.76
    top(i===12?13:i,q,.892,v,.78,.7)
    box(q,.926,v-.36,.88,.088,.035,trim)
   }
 }
 if(food){
  const tx=x0+.94,tz=1.12
  box(tx,.87,tz,.88,.09,1.65,wood,true)
  for(const side of [-1,1]){
   box(tx,.49,tz+side*.61,.63,.74,.085,wood)
   box(tx,.32,tz+side*1.09,.78,.44,.32,accent,true)
   if(i===5)top(14,tx,.922,tz+side*.4,.62,.57)
   else top(11,tx,.922,tz+side*.4,.52,.48)
  }
  top(i,x,1.132,z,a,.69)
  if(w>5){
   const q=x1-1.06
   box(q,.84,.3,1.05,.12,2.12,wood,true);box(q,.44,.3,.32,.68,1.45,wood)
   for(const side of [-1,1]){
    box(q,.45,.3+side*1.32,.86,.72,.4,accent,true)
    top(14,q,.91,.3+side*.54,.69,.58)
   }
  }
 }else if(cold||i===10||i===12){
  const id=i===12?13:i
  for(let j=0,n=Math.ceil(a/1.25);j<n;j++)top(id,x-a/2+a*(j+.5)/n,1.132,z,a/n-.04,.69)
  for(const s of [-1,1])box(x+s*(a/2-.04),1.24,z,.06,.24,.77,trim)
  if(i!==3){for(const sign of [-1,1])box(x+sign*(a/2-.04),1.41,z-.29,.05,.38,.05,trim);box(x,1.6,z-.29,a,.05,.14,trim)}
  if(i===3){box(x,1.16,z+.35,a,.07,.04,metal);drum(x,1.29,z-.3,.04,.33,metal);item(x,1.51,z-.3,.32,.14,.05,'#142e34')}
 }else{
  top(i,x,1.132,z,Math.min(a,1.35),.69)
  if(i===1&&w>5){box(mid,.85,-.76,.62,1.5,2.45,accent,true);for(const s of [-1,1])panel(1,mid+s*.32,.89,-.76,2.38,1.35,s*Math.PI/2)}
 }
 }
}
}
