// Search outward, testing a disc for a walker or overlapping discs along
// the entire chassis. Never change the original pose without a valid match.
export function nearbyLanding(origin,{height,dry,blocked,length=0,width=.8,yaw=0}){
  const s=Math.sin(yaw),c=Math.cos(yaw),radius=Math.max(.4,width*.55);
  const half=Math.max(0,(length-width)/2),steps=Math.ceil(half/radius);
  function fits(x,z,y){
    for(let i=-steps;i<=steps;i++){
      const offset=steps?half*i/steps:0;
      const px=x+s*offset,pz=z+c*offset;
      if(blocked(px,pz,radius,y))return false;
      for(const side of [-radius,0,radius]){
        const sx=px+c*side,sz=pz-s*side;
        const delta=height(sx,sz)-y;
        if(!Number.isFinite(delta)||Math.abs(delta)>.45||!dry(sx,sz))return false;
      }
    }
    return true;
  }
  for(const distance of [1.5,3,5,8,12]){
    for(let i=0;i<16;i++){
      const a=yaw+i*Math.PI/8,x=origin.x+Math.sin(a)*distance,z=origin.z+Math.cos(a)*distance;
      const y=height(x,z);
      if(Number.isFinite(y)&&Math.abs(y-origin.y)<=2&&fits(x,z,y))return {x,y,z};
    }
  }
  return null;
}
