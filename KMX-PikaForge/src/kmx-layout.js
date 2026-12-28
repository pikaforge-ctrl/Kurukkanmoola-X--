import * as T from 'three'
export const gate={x:4100,z:1500,name:'🏁 Kurukkanmoola Motorsports Park'}
export const inside=p=>p.x>4100&&p.x<5500&&p.z>1350&&p.z<2750
export const reserve=(x,z)=>x>4060&&x<5540&&z>1310&&z<2790||x>3690&&x<4100&&z>1430&&z<1570
export const nearGate=p=>Math.abs(p.x-4100)<35&&Math.abs(p.z-1500)<19
export function perimeter(put){
 for(let x of [4100,5500])for(let [a,b] of x===4100?[[1350,1490],[1510,2750]]:[[1350,2750]])put(x,(a+b)/2,.4,b-a)
 for(let z of [1350,2750])put(4800,z,1400.4,.4)
}
export const curve=(points,closed=true)=>new T.CatmullRomCurve3((points.length===2?[points[0],points[0].map((n,i)=>(n+points[1][i])/2),points[1]]:points).map(([x,z])=>new T.Vector3(x,0,z)),closed,'catmullrom',.36)
function circuit(scale){
 let c=curve([[4350,1700],[4810,1700],[5300,1700],[5410,1760],[5410,2080],[5350,2180],[5420,2320],[5390,2590],[5220,2660],[5020,2660],[4910,2580],[4810,2660],[4480,2660],[4230,2600],[4180,2470],[4180,2310],[4260,2220],[4180,2080],[4180,1810]].map(([x,z])=>[4800+(x-4800)*scale,1700+(z-1700)*scale]))
 c.arcLengthDivisions=3000;return c
}
export const main=circuit(4500/circuit(1).getLength())
export const events=[
 ['Grand Prix',main,14],['Quarter mile',curve([[4350,1840],[4752,1840]],false),16],
 ['Drift eight',curve([[4500,2110],[4420,2040],[4350,2110],[4420,2180],[4500,2110],[4580,2040],[4650,2110],[4580,2180]]),34],
 ['4×4 trail',curve([[4760,2010],[4840,1990],[4900,2070],[4820,2140],[4930,2190],[4760,2240],[4720,2110]]),12],
 ['Monsoon rally',curve([[5010,2000],[5210,1970],[5290,2030],[5150,2100],[5270,2190],[5070,2230],[5000,2160],[5090,2080]]),11],
 ['Motocross',curve([[4360,2340],[4530,2340],[4610,2400],[4530,2460],[4430,2400],[4340,2490],[4290,2420]]),10],
 ['Kart sprint',curve([[4730,2320],[4910,2320],[4960,2360],[4880,2395],[4870,2415],[4890,2435],[4950,2470],[4770,2480],[4790,2420],[4770,2390],[4690,2420]]),8],
 ['Jump run',curve([[5040,2350],[5270,2350]],false),18]]
export function pose(c,t){
 const u=c.closed?(t%1+1)%1:Math.max(0,Math.min(t,1)),p=c.getPointAt(u),v=c.getTangentAt(u)
 return {...p,yaw:Math.atan2(-v.x,-v.z)}
}
export function advance(c,index,p){
 const count=Math.ceil(c.getLength()/25),q=pose(c,(index+1)/count)
 return index+(Math.hypot(p.x-q.x,p.z-q.z)<14&&(index+1<count||-(p.x-q.x)*Math.sin(q.yaw)-(p.z-q.z)*Math.cos(q.yaw)>=-0.001)?1:0)
}


