import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {crowdCap} from './city-calendar.js'
import {halls,local} from './new-plan.js'

// Assemble one articulated rig for the whole crowd. Each rigid part uses
// one instance buffer, with a different pose and fabric colour per visitor.
export function festivalCrowd(scene){
 const root=new T.Group();scene.add(root);root.visible=false
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86})
 function part(spec){
  const pieces=spec.map(([shape,x,y,z,a,b,c,tint])=>{
   const g=shape===0?new T.SphereGeometry(1,a<.04?4:8,a<.04?3:5):new T.CylinderGeometry(shape,1,1,7)
   g.scale(a,b,c);g.translate(x,y,z)
   const rgb=new T.Color(tint),n=g.attributes.position.count,colors=new Float32Array(n*3)
   for(let i=0;i<n;i++)rgb.toArray(colors,3*i)
   g.setAttribute('color',new T.BufferAttribute(colors,3));return g
  })
  const obj=new T.InstancedMesh(mergeGeometries(pieces),material,72)
  pieces.forEach(g=>g.dispose());obj.frustumCulled=false;root.add(obj);return obj
 }
 const head=part([[.86,0,1.52,0,.066,.17,.061,'#fff0dd'],[0,0,1.655,0,.105,.14,.108,'#ffe3cb'],
 [0,0,1.732,-.016,.113,.09,.114,'#2e201b'],[0,0,1.66,-.071,.107,.101,.054,'#271c1b'],
 [0,0,1.646,.102,.021,.029,.026,'#f6c59e'],...[-1,1].flatMap(s=>[[0,.041*s,1.675,.098,.013,.008,.009,'#261c17'],[0,.103*s,1.645,0,.019,.035,.019,'#ffcba5']])])
 const shirt=part([[1.07,0,1.19,0,.19,.54,.13,'#f6f4ec'],[0,0,1.414,0,.235,.091,.138,'#fffdf6'],[.78,0,1.49,0,.104,.06,.093,'#ded6c5']])
 const legs=part([[1.44,0,-.206,0,.07,.432,.073,'#fffefa']])
 const calves=part([[1.21,0,-.201,0,.052,.402,.058,'#eee8de'],[0,0,-.389,.044,.074,.056,.14,'#3c3027']])
 const arms=part([[1.21,0,-.108,0,.062,.267,.07,'#ece5de']])
 const hands=part([[1.3,0,-.368,.018,.044,.282,.042,'#eccbb5'],[0,0,-.537,.041,.045,.075,.04,'#ffe7cd']])
 const dress=part([[.65,0,.603,0,.277,.84,.21,'#fffbeb'],[.99,0,.2,0,.28,.049,.213,'#c39746']])
 const shadows=new T.InstancedMesh(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.2,depthWrite:false,color:0x311e16}),36)
 shadows.frustumCulled=false;root.add(shadows)
 const palette=['#872840','#f5ebcd','#1c696c','#df9e32','#31527a','#799681','#f1d19e','#7b4682','#a54630']
 const skin=['#894c30','#b4724c','#c98958','#794933','#ba7850']
 const rig=new T.Object3D(),limb=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color()
 function pose(obj,x,y,z,angle,tint){
  limb.position.set(x,y,z);limb.rotation.x=angle;limb.updateMatrix()
  const n=obj.count++;obj.setMatrixAt(n,matrix.multiplyMatrices(rig.matrix,limb.matrix))
  obj.setColorAt(n,color.set(tint))
 }
 let last=-1,previous,limit=36,slow=0,fast=0,stamp=0
 return function update(p,t,q,events){
  if(Math.abs(p.x-2800)>140||p.z<1230||p.z>1750){root.visible=false;return}
  let s,dist=100**2
  for(const h of halls){if(h.i===8)continue;
   const d=(p.x-h.x)**2+(p.z-h.z)**2
   if(events[h.i]&&d<dist){s=h;dist=d}
  }
  if(!s){root.visible=false;return}
  const dt=t-stamp;stamp=t
  if(dt>0&&dt<.25){
   slow=dt>.036?slow+1:Math.max(0,slow-1)
   fast=dt<.021?fast+1:0
   if(slow>=14){limit=Math.max(6,limit-4);slow=0}
   if(fast>=90){limit=Math.min(36,limit+2);fast=0}
  }
  if(root.visible&&previous===s&&t-last<(dist>2500?.09:q==='low'?.055:.031))return
  root.visible=true;last=t;previous=s
  root.position.set(s.x,85.11,s.z);root.rotation.y=s.x<2800?Math.PI/2:-Math.PI/2
  const [px,pz]=local(p,s),N=Math.min(limit,crowdCap[q]||22,dist>4900?8:36)
  for(const obj of root.children)obj.count=0
  for(let i=0;i<N;i++){
   const side=i%2?1:-1,j=Math.floor(i/2),walking=j%3===0
   const phase=t*.205+j*Math.PI/9+side*.48
   let x=side*(walking?10+5.4*Math.cos(phase):4.2+((j%6)*2.2)),z=walking?30+4.1*Math.sin(phase):[24.9,30,35.35][Math.floor(j/6)]
   if(s.i===8&&Math.abs(Math.abs(x)-5)<1.3&&Math.abs(z-27)<1.3)x=side*6.45
   let yaw=walking?Math.atan2(-side*5.4*Math.sin(phase),4.1*Math.cos(phase)):Math.atan2(-x,23-z)+.22*Math.sin(t*.8+i)
   if(Math.hypot(x-px,z-pz)<1.1&&p.y<87)x+=x>px?.85:-.85
   const scale=.88+(i*17%13)*.014,step=walking?t*5.5+i:0,swing=.44*Math.sin(step),height=walking?.026*Math.abs(Math.cos(step)):.005*Math.sin(t*2+i)
   rig.position.set(x,height,z);rig.rotation.y=yaw;rig.scale.setScalar(scale);rig.updateMatrix()
   const cloth=palette[(i*5+s.i)%9],face=skin[i%5],trouser=i%3===1?'#eee2c4':'#303949'
   pose(head,0,0,0,0,face);pose(shirt,0,0,0,0,cloth)
   if(i%3!==0)pose(dress,0,0,0,0,i%3===1?'#faf1d7':cloth)
   for(const side of [-1,1]){
    const angle=side*swing,knee=walking?.48*Math.max(0,side*Math.cos(step)):0
    pose(legs,side*.092,.88,0,angle,trouser)
    pose(calves,side*.092,.88-.424*Math.cos(angle),-.424*Math.sin(angle),angle+knee,trouser)
    const arm=-angle*.76-.09
    pose(arms,side*.224,1.405,0,arm,cloth);pose(hands,side*.224,1.405,0,arm,face)
   }
   limb.position.set(x,-.015,z);limb.scale.set(.33,1,.24);limb.rotation.x=0;limb.updateMatrix();shadows.setMatrixAt(i,limb.matrix);limb.scale.setScalar(1)
  }
  shadows.count=N
  for(const obj of root.children){obj.instanceMatrix.needsUpdate=true;if(obj.instanceColor)obj.instanceColor.needsUpdate=true}
 }
}
