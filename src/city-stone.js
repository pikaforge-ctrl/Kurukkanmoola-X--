// Stone arch with a curved intrados and a recessed reveal, in local coordinates.
export function arcade(w,K,x,y,z,rx,ry,thick,tint,axis=0,sign=1){
 const uv=K.r('stone'),n=14
 function point(i,r,d){
  const angle=i*Math.PI/n,u=(rx+r)*Math.cos(angle),v=(ry+r)*Math.sin(angle)
  return axis?[x+d*sign,y+v,z-u*sign]:[x+u*sign,y+v,z+d*sign]
 }
 for(let j=0;j<n;j++){
  const a=point(j,0,.21),b=point(j,thick,.21),c=point(j+1,thick,.21),d=point(j+1,0,.21)
  const e=point(j,0,-.21),f=point(j+1,0,-.21),g=point(j+1,thick,-.21),h=point(j,thick,-.21)
  w.quad(a,b,c,d,uv,tint,j%2?.95:1);w.quad(e,f,g,h,uv,tint,.8)
  w.quad(a,d,f,e,uv,tint,.64);w.quad(b,h,g,c,uv,tint,.91)
 }
}
export function rose(w,K){
 const uv=K.r('wall')
 const pt=(n,r,z)=>[r*Math.cos(n*Math.PI/24),13.85+r*Math.sin(n*Math.PI/24),z]
 for(let n=0;n<48;n++){
  const col=n%4===0?[.85,.62,.26]:n%2?[.065,.22,.46]:[.42,.065,.05]
  w.tri(pt(n,0,19.61),pt(n,2.22,19.61),pt(n+1,2.22,19.61),uv.slice(0,2),[uv[2],uv[1]],uv.slice(2),col)
  for(const r of [.46,1.64,2.21])w.quad(pt(n,r,19.64),pt(n,r+.14,19.64),pt(n+1,r+.14,19.64),pt(n+1,r,19.64),uv,[.95,.75,.44])
 }
}
