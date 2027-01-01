import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const soils={}
function surface(o,id){
 const tex=soils[id]??=new T.TextureLoader().load(new URL('../assets/soil'+id+'.jpg',import.meta.url).href)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
 const g=o.geometry,a=g.attributes.position,v=[]
 for(let i=0;i<a.count;i++)v.push(a.getX(i)*.32,(a.getZ(i)+.38*a.getY(i))*.32)
 g.setAttribute('uv',new T.Float32BufferAttribute(v,2));o.material.map=tex;o.material.color.setScalar(.87)
}
let hillside,profile
function profileAt(x,v){return profile?.[Math.round((x+30)*4)*73+Math.round((v-4)*4)]||275}
export const samples={}
function sample(mesh,count){
 const a=mesh.geometry.toNonIndexed().attributes.position.array.slice(0,count*9)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.center();g.computeBoundingBox()
 const size=g.boundingBox.getSize(new T.Vector3())
 g.scale(1/size.x,1/size.y,1/size.z);g.computeVertexNormals()
 return g
}
import * as T from 'three'
const time={value:0},parts=[]
let bank
export function eastFloor(x,z){
 const dx=x+3300,dz=z-1700,u=dx*.894427-dz*.447214,v=dx*.447214+dz*.894427
 if(profile&&Math.abs(u)<30&&v>4&&v<22){
  const a=(u+30)*4,b=(v-4)*4,i=Math.floor(a)*73+Math.floor(b),f=a%1,g=b%1
  return 275+(profile[i]*(1-f)+profile[i+73]*f)*(1-g)+(profile[i+1]*(1-f)+profile[i+74]*f)*g
 }
 if(!bank||x<44||x>=79||z< x/18+5.65-.11*Math.sin(3*x)||z>=34)return -Infinity
 const i=Math.round((x-44)*240/35),j=Math.round((34-z)*180/(28.35-x/18+.11*Math.sin(x*3)))
 const h=bank[3*(241*j+i)+1]
 return Number.isFinite(h)?85+h:-Infinity
}
export function eastTick(dt,p){
 time.value+=dt;if(hillside)hillside.visible=Math.hypot(p.x+3300,p.z-1700)<170
 const d=Math.hypot(p.x-59,p.z-15)
 for(const [o,k] of parts){
  o.visible=o.userData.kurinji?Math.hypot(p.x+5000,p.z+3048)<1200:d<(k===3?225:k===4?55:180)
  if(k===3)o.scale.y=Math.max(.001,1-T.MathUtils.smoothstep(d,95,225))
 }
}
// Load in bounded batches so startup works with small per-request limits.
async function geometry(name,count,size){
 const parts=[]
 for(let i=0;i<count;i+=3){
  const group=await Promise.all(Array.from({length:Math.min(3,count-i)},async(_,j)=>{
   const r=await fetch(new URL('../assets/'+name+'.part'+(i+j),import.meta.url))
   if(!r.ok)throw Error('Unable to load '+name+' segment '+(i+j))
   return r.arrayBuffer()
  }))
  parts.push(...group)
 }
 const data=await new Blob(parts).arrayBuffer()
 if(data.byteLength!==size)throw Error('Incomplete geometry: '+name)
 return data
}
export async function eastRoad(scene){
 hillside=(await new GLTFLoader().parseAsync(await geometry('bank.glb',8,22344148),'')).scene
 hillside.position.set(-3300,275,1700);hillside.rotation.y=Math.atan(.5);hillside.scale.z=-1
 hillside.traverse(o=>{
  if(!o.isMesh)return
  const palette={Laterite:0x914723,Basalt0:0x5b5045,Basalt1:0x383735,Basalt2:0x545932,Basalt3:0x8b694e,Sedge0:0x577221,Sedge1:0x798e27,Sedge2:0x395718,Sedge3:0xa19741,Sedge4:0x617e22}
  o.material=new T.MeshStandardMaterial({color:palette[o.name],side:T.DoubleSide,roughness:.95})
  if(o.name.startsWith('Sedge')){
   const a=o.geometry.attributes.position,c=[]
   for(let i=0;i<a.count;i++){
    const k=.42+.58*Math.min(1,Math.max(0,(a.getY(i)+275-profileAt(a.getX(i),-a.getZ(i)))*3.3))
    c.push(k,k,k*.85)
   }
   o.geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));o.material.vertexColors=true
  }
  o.receiveShadow=true
  if(o.name.startsWith('Basalt'))surface(o,7);if(o.name==='Laterite'){surface(o,1);
   profile=new Float32Array(241*73)
   const a=o.geometry.attributes.position
   for(let i=0;i<a.count;i++)profile[Math.round((a.getX(i)+30)*4)*73+Math.round((-a.getZ(i)-4)*4)]=a.getY(i)
  }
  if(o.name==='Sedge1'){samples.grass=sample(o,27);samples.grass.translate(0,.5,0)}
  if(o.name==='Basalt0'){samples.rock=sample(o,70);samples.rock.scale(2,2,2)}
 })
 scene.add(hillside)
 const data=await geometry('east.bin',3,8658624)
 for(let a=0;a<data.byteLength;){
  const [k,n,l]=new Uint32Array(data,a,3),color=new T.Color().fromArray(new Float32Array(data,a+12,3));a+=24
  const v=new Float32Array(data,a,n*3);a+=12*n
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(v,3));g.setIndex(new T.BufferAttribute(new Uint32Array(data,a,l),1));a+=4*l
  if(k===2)continue // Kurinji already has a flowing plunge pool
  if(k===6)bank=v
  if([0,4,6].includes(k)){
   for(let j=0;j<v.length;j+=3){
    const z=v[j+2],x=v[j],w=T.MathUtils.smoothstep(z-x/18,8,13)
    v[j+1]+=w*(.42+.16*Math.sin(x*.69)*Math.cos(z*.8)+.045*v[j+1]-v[j+1])
   }
  }
  const water=k===1||k===2||k===7
  g.computeVertexNormals()
  const m=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:water?.29:.92})
  if(water){m.emissive.copy(color).multiplyScalar(.34)}
  const code={
  1:'transformed.x+=.044*sin(position.y*4.+t*12.+position.x*9.);transformed.z+=.075*sin(position.y*6.+t*18.+position.x*4.);',
  2:'transformed.y+=.035*sin(position.x*4.+t*3.)+.028*sin(position.z*7.-t*4.);',
  7:'transformed.y+=.08*sin(position.x*13.+t*9.+position.z*5.);',
  4:'transformed.x+=.012*sin(position.z*2.+position.x+t*2.);'
  }[k]||''
  m.customProgramCacheKey=()=>String(k)
  m.onBeforeCompile=s=>{
   s.uniforms.t=time
   s.vertexShader='uniform float t;varying vec3 loc;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc=position;'+code)
   const shade=k===1?'diffuseColor.rgb*=.78+.48*smoothstep(.05,.91,sin(loc.y*5.+t*17.+sin(loc.x*19.)*3.));':k===2?'float r=length(loc.xz-vec2(59.,16.));diffuseColor.rgb+=vec3(.22,.32,.34)*pow(max(0.,sin(14.*r-6.*t+sin(loc.x*9.))),8.)*exp(-.32*r);':k===5||k===6?'diffuseColor.rgb*=.72+.43*fract(sin(dot(floor(loc.xz*65.),vec2(12.9898,78.233)))*43758.5453);':''
   s.fragmentShader='uniform float t;varying vec3 loc;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+shade)
  }
  const o=new T.Mesh(g,m);o.position.y=85;o.name='East road '+k;o.receiveShadow=true
  if(k===6)surface(o,1);if(k===3){o.scale.set(1.55,1,1.55);m.side=T.DoubleSide}
  if(water){
   o.userData.kurinji=true;o.name='Kurinji cascade'
   o.scale.set(10,10.85,4.5)
   o.position.set(-5590,198.4,-3086)
   o.rotation.y=0

  }
  scene.add(o);parts.push([o,k])
 }
 const drops=new Float32Array(3*320),geo=new T.BufferGeometry()
 for(let i=0;i<drops.length;i+=3){drops[i]=57.35+Math.random()*3;drops[i+1]=Math.random();drops[i+2]=Math.random()}
 geo.setAttribute('position',new T.BufferAttribute(drops,3))
 const mist=new T.Points(geo,new T.ShaderMaterial({uniforms:{t:time},transparent:true,depthWrite:false,
 vertexShader:`uniform float t; varying float life;void main(){float p=fract(position.y+t*.98);life=1.-p;float a=position.z*6.283;
 vec3 q=vec3(position.x+cos(a)*p,85.36+3.7*p*(1.-p),16.-.35*(position.x-58.)+sin(a)*p*1.5);
 gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);gl_PointSize=clamp(28./gl_Position.w,1.,5.);}`,
 fragmentShader:`varying float life;void main(){gl_FragColor=vec4(.88,.98,1.,life*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));}`}))
 mist.userData.kurinji=true
 mist.scale.set(10,7,5);mist.position.set(-5590,201.5-85.36*7,-3094)
 mist.frustumCulled=false;scene.add(mist);parts.push([mist,4])
}
