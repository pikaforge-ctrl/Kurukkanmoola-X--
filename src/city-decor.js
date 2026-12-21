import {materials as M} from './materials.js'
import * as T from 'three'
import {halls} from './new-plan.js'

// One shared set of close-range detail meshes, moved only on changing halls.
export function cityDecor(scene){
 const root=new T.Group(),fest=new T.Group(),glass=new T.Group()
 scene.add(root);root.add(fest,glass);root.visible=false
 const matrix=new T.Object3D(),color=new T.Color()
 // Reuse PBR maps already loaded for the town. All additions move with the active site.
 function panel(material,w,h,rx,ry,transforms){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*rx,uv.getY(j)*ry)
  const mesh=new T.InstancedMesh(g,material,transforms.length)
  transforms.forEach(([x,y,z,a,b],i)=>{
   matrix.position.set(x,y,z);matrix.rotation.set(a,b,0);matrix.scale.setScalar(1);matrix.updateMatrix()
   mesh.setMatrixAt(i,matrix.matrix)
  })
  mesh.receiveShadow=true;root.add(mesh)
 }
 panel(M.paving,49,14,17,5,[[0,.045,31,-Math.PI/2,0]])
 panel(M.plaster,13.8,10.7,1.7,1,[[9,5.4,19.26,0,0],[-9,5.4,19.26,0,0]])
 panel(M.paving,41,4.7,14,2,[[0,.054,21.6,-Math.PI/2,0],[0,.054,-21.6,-Math.PI/2,0]])
 panel(M.plaster,38,10.8,4,1,[-1,1].flatMap(s=>[[s*15.75,5.48,0,0,-s*Math.PI/2],[s*16.25,5.48,0,0,s*Math.PI/2]]))
 panel(M.wood,18.8,8.8,7,3,[[0,5.294,14.4,-Math.PI/2,0]])

 const dots=new T.InstancedMesh(new T.SphereGeometry(1,5,3),new T.MeshBasicMaterial(),480)
 dots.frustumCulled=false;fest.add(dots)
 const flags=new T.InstancedMesh(new T.ConeGeometry(.24,.6,3),new T.MeshStandardMaterial({roughness:.88}),110)
 flags.frustumCulled=false;fest.add(flags)
 const glow=new T.PointLight(0xffce84,0,22,1.65);glow.position.set(0,6,1);root.add(glow)
 const windows=new T.InstancedMesh(new T.PlaneGeometry(2.66,6.25),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true}),28)
 windows.frustumCulled=false;glass.add(windows)
 let current,mode,active,lamps,level
 function put(mesh,x,y,z,s,tint,ry=0){
  matrix.position.set(x,y,z);matrix.rotation.set(0,ry,0);matrix.scale.setScalar(s);matrix.updateMatrix()
  const n=mesh.count++;mesh.setMatrixAt(n,matrix.matrix)
  if(tint)mesh.setColorAt(n,color.set(tint))
 }
 function finish(mesh){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 function paint(i){
  const cv=document.createElement('canvas');cv.width=256;cv.height=600
  const c=cv.getContext('2d'),church=i===4,temple=i===8
  const palette=church?['#974034','#235a87','#688fac','#edb354']:temple?['#4a2417','#814627','#9c6134','#44221b']:['#e6dbc0','#216b65','#509989','#ecd6a0']
  c.beginPath();c.moveTo(5,600);c.lineTo(5,140);c.quadraticCurveTo(12,55,128,0);c.quadraticCurveTo(244,55,251,140);c.lineTo(251,600);c.closePath();c.clip()
  c.fillStyle='#281e19';c.fillRect(0,0,256,600)
  for(let y=0;y<24;y++)for(let x=-1;x<6;x++){
   const a=x*48+(y%2)*24,b=y*26
   c.fillStyle=palette[(x*x+y*3)%4];c.beginPath();c.moveTo(a,b-24);c.lineTo(a+22,b);c.lineTo(a,b+24);c.lineTo(a-22,b);c.fill()
  }
  c.strokeStyle='#e2b469';c.lineWidth=5
  for(let r=23;r<=101;r+=26){c.beginPath();c.arc(128,170,r,0,Math.PI*2);c.stroke()}
  c.fillStyle='#331e18'
  for(const x of [0,80,169,246])c.fillRect(x,270,10,330)
  for(const y of [270,450,580])c.fillRect(0,y,256,10)
  windows.material.map?.dispose()
  windows.material.map=new T.CanvasTexture(cv);windows.material.map.colorSpace=T.SRGBColorSpace;windows.material.needsUpdate=true
  windows.count=0
  for(const s of [-1,1])for(const offset of [15.59,16.41])for(let b=-16;b<18;b+=5)put(windows,s*offset,5.94,b,1,null,Math.PI/2)
  finish(windows)
 }
 function dress(name,lit){
  dots.count=flags.count=0
  const colors=({
   Christmas:['#ff5048','#e3ffb6','#55bb75'],Perunnal:['#fff3d9','#72bfff','#ffc16a'],
   Ramadan:['#fbd586','#8afcd3','#f7fff0'],Eid:['#38dea3','#ffe89e','#90ceff'],
   Onam:['#ffa813','#feec73','#ec3850'],Vishu:['#fff242','#ffb42d','#f7efb1'],
   Pooram:['#fd472f','#f5d241','#75c3ff'],Utsavam:['#ffae40','#fff7aa','#fa5527']
  })[name]
  if(colors){
   for(let k=0;k<4;k++)for(let j=0;j<=40;j++){
    const a=(j-20)*.9,y=6.6+2.5*(a/18)**2,b=25+k*2.9,hue=colors[(j+k)%3]
    put(dots,a,y,b,.12,hue)
    if(j%2===0)put(flags,a,y-.42,b,.94,hue)
   }
   if(name==='Christmas'){
    for(let j=0;j<94;j++){
     const t=j*.43,r=1.9-j*.019
     put(dots,8+r*Math.cos(t),.3+j*.052,28+r*Math.sin(t),.19,colors[j%3])
    }
   }
   if(name==='Ramadan'||name==='Eid'){
    for(const a of [-9,9])for(let j=0;j<36;j++){
     const t=.78+j*.135
     put(dots,a+1.4*Math.cos(t),4+1.4*Math.sin(t),28,.13,'#ffda80')
    }
   }
   if(name==='Pooram'||name==='Utsavam'||name==='Vishu'){
    for(const a of [-5,5])for(let b=1;b<=6;b++)for(let j=0;j<8;j++){
     put(dots,a+.71*Math.cos(j*Math.PI/4),b+.3,27+.71*Math.sin(j*Math.PI/4),.095,'#ffb339')
    }
   }
   for(let j=0;j<144;j++){
    const t=j*Math.PI/24,r=1+Math.floor(j/48)*.48+.28*Math.cos(8*t)
    put(dots,r*Math.cos(t),.11,29+r*Math.sin(t),.15,colors[Math.floor(j/48)])
   }
  }
  if(lit)for(let j=0;j<10;j++)put(dots,1.15*Math.cos(j*.628),8.1,1.15*Math.sin(j*.628),.18,'#fff3b5')
  finish(dots);finish(flags);fest.visible=!!colors||lit
 }
 return (p,t,q,event,light)=>{
  if(Math.abs(p.x-2800)>180||p.z<1200||p.z>1800){root.visible=false;return}
  let site,nearest=(q==='low'?72:115)**2
  for(const h of halls){if(h.i===8)continue;const dist=(p.x-h.x)**2+(p.z-h.z)**2;if(dist<nearest){site=h;nearest=dist}}
  root.visible=!!site;if(!site)return
  if(current!==site){
   current=site;root.position.set(site.x,85,site.z);root.rotation.y=site.x<2800?Math.PI/2:-Math.PI/2;paint(site.i);active=null
  }
  const name=event[site.i]||'',lit=!!light[site.i]
  if(active!==site||mode!==name||lamps!==lit||level!==q){
   active=site;mode=name;lamps=lit;level=q;dress(name,lit)
   glow.visible=q!=='low'&&(lit||!!name);glow.intensity=lit?72:32
  }
  if(name)dots.material.color.setScalar(.88+.12*Math.sin(t*3))
 }
}
