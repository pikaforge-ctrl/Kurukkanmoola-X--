import * as THREE from 'three';

export function expression(body,seed){
 const state=new THREE.Vector4();
 const clock=()=>performance.now()/1000;
 let start=-20,end=-10,mood='',voice=null,blink=clock()+.65+(seed*1.57)%3,second=false;
 body.speak=(seconds=3,audio=null,delay=0)=>{start=clock()+delay;end=start+seconds;voice=audio};
 let level=0,lastVoice=-1;
 body.voiceLevel=value=>{level=value;lastVoice=clock()};
 body.blink=()=>{blink=clock()};
 body.expressions=[(_,emotion)=>{mood=emotion}];
 return ()=>{
  const now=clock(),age=now-start;
  if(now>blink+.27){
   second=!second&&Math.random()<.105;
   blink=now+(second?.08:2.1+Math.random()*4.2);
  }
  const elapsed=now-blink;
  const ease=THREE.MathUtils.smoothstep;
  const shut=ease(elapsed,0,.074)*(1-ease(elapsed,.096,.245));
  const t=voice&&!voice.paused?voice.currentTime:age;
  const live=level*(1-ease(now-lastVoice,.072,.19));
  const active=age<0?0:voice&&!voice.paused?1:voice?.ended?0:ease(end-now,0,.18);
  const beat=Math.sin(25*t)+.55*Math.sin(37*t+seed)+.38*Math.cos(11*t);
  const open=active*ease(age,0,.08)*ease(beat,-.8,1.55);
  return state.set(shut,Math.max(open,live),(mood==='anger'?-.65:mood==='fear'?.75:0)+active*(.35+.36*Math.sin(5*t)),mood==='happy'?.9:mood==='anger'?-.4:active*.45);
 };
}
