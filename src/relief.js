export function alpine(x,z){
 function gradient(a,b){
  let h=Math.imul(a,374761393)^Math.imul(b,668265263)
  h=Math.imul(h^(h>>>13),1274126177)
  return (h^(h>>>16))&7
 }
 function perlin(x,z){
  const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b
  function dot(i,j){
   const k=gradient(a+i,b+j),p=u-i,q=v-j
   return k<4?((k&1?-p:p)+(k&2?-q:q))*.7071:(k&1?p:q)*(k&2?-1:1)
  }
  const fade=t=>t*t*t*(t*(t*6-15)+10),s=fade(u),t=fade(v)
  return (dot(0,0)*(1-s)+dot(1,0)*s)*(1-t)+(dot(0,1)*(1-s)+dot(1,1)*s)*t
 }
 let y=0
 for(let i=0,f=.0016,amp=164;i<5;i++,f*=2.03,amp*=.48)y+=amp*perlin(x*f+7.3,z*f-2.2)
 return y
}
