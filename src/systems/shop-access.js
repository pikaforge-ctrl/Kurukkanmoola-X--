// Shared shop interaction geometry: a roof, basement or neighboring unit is not a shop interior.
export const shopLocal=(r,x,z)=>{
 const dx=x-r.x,dz=z-r.z,c=Math.cos(r.rot),s=Math.sin(r.rot);
 return [dx*c-dz*s,dx*s+dz*c];
};
export const shopWorld=(r,x,z)=>[r.x+x*Math.cos(r.rot)+z*Math.sin(r.rot),r.z-x*Math.sin(r.rot)+z*Math.cos(r.rot)];
export function shopAt(shops,x,z,y=null){
 return shops.find(r=>{
  if(Math.abs(x-r.x)>30||Math.abs(z-r.z)>30)return false;
  if(y!==null&&(y<r.y-.6||y>r.y+2.8))return false;
  const [a,b]=shopLocal(r,x,z);
  return Math.abs(a)<r.info.hw&&b<r.info.hd&&b>-r.info.hd;
 });
}
export function findShopEntry(r,u,clear){
 const [a,b]=[u.x0,u.x1],mid=(a+b)/2,y=r.y+.101;
 for(const d of [.7,1.05,1.45])for(const off of [0,.4,-.4,.8,-.8]){
  const lx=mid+off;if(lx<a+.32||lx>b-.32)continue;
  const [x,z]=shopWorld(r,lx,r.info.hd-d);
  if(clear(x,z,y))return {x,y,z};
 }
 return null;
}
