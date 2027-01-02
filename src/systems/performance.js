// One sample per second of active play. Never raise mobile above its safe tier.
export class AutoQuality {
  constructor(canPromote){this.canPromote=canPromote;this.reset();}
  reset(){this.fast=this.slow=this.cooldown=0;}
  sample(fps,tier,atCap){
    if(this.cooldown>0){this.cooldown--;return tier;}
    this.slow=tier==='medium'&&fps<26?this.slow+1:0;
    this.fast=this.canPromote&&tier==='low'&&atCap&&fps>=48?this.fast+1:0;
    if(this.slow<3&&this.fast<6)return tier;
    const next=this.slow>=3?'low':'medium';
    this.reset();
    // A demotion indicates post-processing may be too costly on this GPU.
    if(next==='low')this.cooldown=45;
    return next;
  }
}

export class FrameHistory {
  constructor(){this.values=new Float32Array(180);this.index=this.count=this.stalls=0;}
  add(seconds){
    if(!(seconds>0&&Number.isFinite(seconds)))return;
    this.values[this.index]=seconds*1000;
    this.index=(this.index+1)%this.values.length;
    this.count=Math.min(this.count+1,this.values.length);
    if(seconds>=.1)this.stalls++;
  }
  report(){
    const sorted=this.values.slice(0,this.count).sort();
    return {p95ms:Math.round(sorted[Math.ceil(this.count*.95)-1]||0),stalls:this.stalls};
  }
}

// Reuse the array, but refresh its contents on the first collision query of
// each step so moving vehicles never leave stale contacts.
export class VehicleProbe {
  constructor(){this.vehicles=[];this.x=this.z=Infinity;}
  collect(x,z,...fleets){
    this.vehicles.length=0;
    this.x=x;this.z=z;
    for(const fleet of fleets)if(fleet)for(const v of fleet){
      const p=v?.mesh?.position;
      if(p&&Math.abs(p.x-x)<64&&Math.abs(p.z-z)<64)this.vehicles.push(v);
    }
    return this;
  }
}
