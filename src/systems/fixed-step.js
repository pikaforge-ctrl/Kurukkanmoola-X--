// V28: fixed simulation clock. Rendering may run at any rate.
export class FixedStepClock {
  constructor(hz=60,maxFrame=.25) {
    if(!Number.isFinite(hz)||hz<=0||!Number.isFinite(maxFrame)||maxFrame<1/hz)throw new RangeError('Invalid simulation clock');
    this.step=1/hz;this.maxFrame=maxFrame;this.accumulator=0;this.dropped=0;
  }
  reset(){this.accumulator=0;}
  advance(seconds,tick){
    const raw=Number.isFinite(seconds)?Math.max(0,seconds):0,dt=Math.min(raw,this.maxFrame);
    this.dropped+=raw-dt;this.accumulator+=dt;
    const limit=Math.ceil(this.maxFrame/this.step)+1;
    let count=0;
    while(this.accumulator+1e-9>=this.step&&count<limit){
      this.accumulator=Math.max(0,this.accumulator-this.step);tick(this.step);count++;
    }
    return {steps:count,dt:count*this.step,alpha:Math.min(1,this.accumulator/this.step)};
  }
}
