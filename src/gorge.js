import {alpine} from './relief.js'
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const profile=[[-57,-314],[-54,-190],[-50,-104],[-46,-63],[-40,-47],[-32,-32],[-28,-29],[-25,-21],[-21,-19],[-17,-11],[-13,-9],[-9,-5.7],[-5,-4.8],[5,-4.25],[8,-3.5],[12,.5],[16,1.35],[19,3.3],[21,10.5],[24,11.6],[31,13],[34,18],[43,20],[51,29],[58,30],[71,41],[97,48],[130,52],[165,39],[184,-80],[194,-315]]
export function level(z){
 let i=1
 while(i<profile.length-1&&z>profile[i][0])i++
 const [a,h]=profile[i-1],[b,k]=profile[i],t=(z-a)/(b-a)
 return mix(h,k,mix(t,smooth(0,1,t),.5))
}
export const noise=(x,z)=>alpine(205+x*38,63+z*38)/84
export function stream(j,z){
 const merge=smooth(23,65,z),turn=Math.sin(.093*z)*3.3
 const center=mix([-10,1,9][j]+Math.sin(z*.22+j*2)*1.64,Math.sin(z*.146)*5,merge)+turn
 const width=[1.68,3.9,1.16][j]*(1+.23*Math.sin(z*.53+j)+.18*Math.cos(z*.31+j*3))*(1-.48*merge)
 return [center,width]
}
export function channel(x,z){
 let edge=Infinity
 for(let j=0;j<3;j++){const [c,w]=stream(j,z);edge=Math.min(edge,Math.abs(x-c)-w)}
 return edge
}
export function bed(x,z){
 const d=channel(x,z),bank=smooth(-.6,4,d),broad=smooth(4,65,d)
 const relief=noise(x,z),mass=noise(x*.27,z*.27)
 const side=(14+mass*15+Math.sin(x*.09+z*.053)*9)*broad
 const hill=level(z)-.114*x-.62+bank*(1.35+relief*3.6)+side+noise(3*x,3*z)*.46
 const apron= -5.9-.114*x-.023*Math.abs(x)
 const y=mix(apron,hill,smooth(5.3,12,z-.00054*x*x)+smooth(5,11,-z))
 const end=smooth(83,116,Math.abs(x)-mass*9)
 return mix(y,-321,Math.max(end,smooth(155,194,z),smooth(45,57,-z)))
}
// Height samples and triangles are shared by the renderer and walking surface.
export function gorgeGrid(){
 const xs=[],zs=[]
 for(let i=-104;i<=104;i++)xs.push(Math.sign(i)*(Math.abs(i)<=48?Math.abs(i)*.5:24+(Math.abs(i)-48)*1.75))
 for(let i=-114;i<=140;i++)zs.push(i*.5)
 for(let z=72;z<=194;z+=2)zs.push(z)
 const w=xs.length,values=new Float32Array(w*zs.length)
 zs.forEach((z,j)=>xs.forEach((x,i)=>values[j*w+i]=bed(x,z)))
 function index(a,x){
  let l=0,h=a.length-1
  while(h-l>1){const k=(h+l)>>1;if(a[k]>x)h=k;else l=k}
  return l
 }
 function sample(x,z){
  if(x<xs[0]||x>xs.at(-1)||z<zs[0]||z>zs.at(-1))return -Infinity
  const i=index(xs,x),j=index(zs,z),k=j*w+i,u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j])
  const a=values[k],b=values[k+1],c=values[k+w],d=values[k+w+1]
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(b-d)*(1-v)+(c-d)*(1-u)
 }
 return {xs,zs,values,sample}
}
