const clamp=x=>Math.max(0,Math.min(1,x));
export function mix(hour,rain,forest,distance,inside,vehicle,paused){
  const day=clamp(Math.min(hour-5.5,19.5-hour));
  const falls=clamp(1-distance/320);
  const level=(paused?.25:1)*(inside?.12:vehicle?.55:1);
  const wildlife=level*(forest?1:.64)*(rain?.23:1)*(1-.8*falls);
  return {grove:.48*day*wildlife,night:.15*(1-day)*wildlife,
    rain:rain?.36*level:0,falls:.38*falls*level};
}
export function soundscape(ctx,output){
  const beds={},effects={},last={};
  const bus=ctx.createGain();bus.connect(output);
  for(const id of ['grove','night','rain','falls','horn','chain','hop','thud']){
    fetch(new URL('../../assets/atmosphere/'+id+'.wav',import.meta.url))
      .then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
        if(['horn','chain','hop','thud'].includes(id)){effects[id]=buffer;return}
        const src=ctx.createBufferSource(),gain=ctx.createGain();
        src.buffer=buffer;src.loop=true;gain.gain.value=0;
        src.connect(gain).connect(bus);src.start();beds[id]=gain;
      }).catch(e=>console.warn('Missing sound',id,e));
  }
  function cue(id,volume,rate=1){
    const t=ctx.currentTime;
    if(!effects[id]||ctx.state!=='running'||document.hidden||t-(last[id]??-1)<(id==='horn'?.45:.17))return;
    last[id]=t;
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=effects[id];src.playbackRate.value=rate;gain.gain.value=volume;
    src.connect(gain).connect(ctx.destination);src.start();
  }
  function fade(levels){
    for(const [id,node] of Object.entries(beds))
      node.gain.setTargetAtTime(levels[id]*5,ctx.currentTime,.65);
  }
  return {cue,fade};
}
