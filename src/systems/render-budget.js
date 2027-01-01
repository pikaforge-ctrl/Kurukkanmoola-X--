// V28 render scheduling: one scale controller, independent of simulation time.
export class RenderBudget {
  constructor(){this.reset();}
  reset(){this.slow=0;this.fast=0;}
  scale(fps,current,cap,quality){
    const low=quality==='low',ultra=quality==='ultra';
    const slowLimit=low?27:ultra?40:32,fastLimit=low?46:ultra?58:53;
    this.slow=fps<slowLimit?this.slow+1:0;
    this.fast=fps>fastLimit?this.fast+1:0;
    if(this.slow<3&&this.fast<8)return current;
    const floor=cap*(low?.72:.7),next=Math.max(floor,Math.min(cap,current+(this.slow>=3?-.08:.045)));
    this.reset();return next;
  }
}
// Only static architecture/wires use this cache, never traffic or pedestrians.
export class StaticCullTracker {
  constructor(){this.last=null;}
  shouldUpdate(p,stamp,mode){
    const a=this.last;
    if(!a||mode!==a.mode||stamp<a.stamp||stamp-a.stamp>=.25||Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)>=4){
      this.last={x:p.x,y:p.y,z:p.z,stamp,mode};return true;
    }
    return false;
  }
}
