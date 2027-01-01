import {engineURL} from './jeep-audio.js';
const groups={"auto": "auto", "bike": "bike", "bus": "bus", "ksrtc": "bus", "private": "bus", "goodsauto": "goodsauto", "hatch": "hatch", "jeep": "jeep", "highrange": "jeep", "mm540": "jeep", "mini": "mini", "load": "mini", "tea": "mini", "moped": "moped", "scooter": "scooter", "sport": "sport", "suv": "suv", "bolero": "suv", "swift": "swift", "taxi": "taxi", "tractor": "tractor", "truck": "truck", "timber": "truck", "tanker": "truck", "garbage": "truck", "van": "van", "milk": "van", "post": "van", "bicycle": "bicycle"};
const cache=new Map();
let active, last=0;
function buffer(ctx,name){
 if(!cache.has(name)){
  const url=new URL('../../assets/kmx-engines/'+name+'.wav',import.meta.url);
  cache.set(name,fetch(url).then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()})
   .then(b=>ctx.decodeAudioData(b)).catch(e=>{cache.delete(name);throw e}));
 }
 return cache.get(name);
}
async function begin(ctx,key){
 const session=active={key,layers:[]};
 const states=key==='bicycle'?['coast']:['idle','cruise','load'];
 let clips=await Promise.all(states.map(s=>buffer(ctx,key+'_'+s).catch(()=>null)));
 if(key==='jeep'&&!clips.some(Boolean)){
  try{clips[1]=await ctx.decodeAudioData(await (await fetch(engineURL)).arrayBuffer())}catch{}
 }
 if(active!==session)return;
 clips.forEach((clip,i)=>{
  if(!clip)return;
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  gain.gain.value=0;src.buffer=clip;src.loop=true;
  src.connect(gain).connect(ctx.destination);src.start();
  session.layers.push({src,gain,i});
 });
 last=-1;
}
export function driveAudio(ctx,v){
 const key=ctx&&v&&!v.machine?groups[v.kind]:undefined;
 if(active?.key!==key){
  for(const {src,gain} of active?.layers||[]){
   const t=src.context.currentTime;
   gain.gain.setTargetAtTime(0,t,.018);src.stop(t+.12);
  }
  active=null;
  if(key)begin(ctx,key);
 }
 if(!active||!active.layers.length||ctx.currentTime-last<.03)return;
 last=ctx.currentTime;
 const speed=Math.abs(v.speed||0),x=Math.min(1,speed/(v.spec?.max||25));
 const pos=x<.35?x/.35:1+(x-.35)/.65;
 const layers=active.layers;
 const weights=layers.map(({i})=>Math.max(0,1-Math.abs(pos-i)));
 if(!weights.some(Boolean))weights[pos<1?0:weights.length-1]=1;
 layers.forEach(({src,gain,i},j)=>{
  const cycle=key==='bicycle';
  const level=cycle ? 0.14*Math.min(1,speed/3):(.24+.12*x)*Math.sqrt(weights[j]);
  gain.gain.setTargetAtTime(level,last,.075);
  src.playbackRate.setTargetAtTime(cycle ? 0.68+x:1+.18*(pos-i),last,.08);
 });
}
