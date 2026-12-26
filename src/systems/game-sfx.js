const samples = {
  grass:['grass_step_01','grass_step_03'],
  dirt:['dirt_step_01','dirt_step_02','dirt_step_03','dirt_step_04'],
  hard:['dirt_step_04','dirt_step_02'],
  wet:['water_step_01'], door:['car_door_01'], bell:['bicycle_bell_02'],
  reward:['job_reward_01','job_reward_03']
};

export function surface({road,distance}, shore, rain, raised, radius){
  if(raised || Math.abs(radius-39)<=6.4) return 'hard';
  if(distance<=road.width/2) {
    if(shore<0) return 'hard';
    return ['trail','forest'].includes(road.type)?'dirt':'hard';
  }
  if(shore<2 || (rain && shore<16)) return 'wet';
  if(shore<16 || distance<road.width/2+1.3) return 'dirt';
  return 'grass';
}

export function createSfx(){
  let ctx,remaining=0;
  const buffers=new Map(),last={};
  function unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(!ctx){
      try{ctx=new Audio()}catch{return}
      for(const id of new Set(Object.values(samples).flat())){
        fetch(new URL('../../assets/sfx/'+id+'.wav',import.meta.url))
          .then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
          .then(buffer=>buffers.set(id,buffer)).catch(e=>console.warn('SFX unavailable',id,e));
      }
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function play(kind,volume=0.65,rate=1){
    if(ctx?.state!=='running'||document.hidden)return;
    const options=samples[kind].filter(id=>buffers.has(id));
    if(!options.length)return;
    const pool=options.length>1?options.filter(id=>id!==last[kind]):options;
    const id=last[kind]=pool[Math.floor(Math.random()*pool.length)];
    const src=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;
    src.buffer=buffers.get(id);
    src.playbackRate.value=rate;
    gain.gain.value=volume;
    if(kind==='hard'){
      const filter=ctx.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=1650;
      src.connect(filter).connect(gain);
    }else src.connect(gain);
    gain.connect(ctx.destination);
    if(kind==='wet'||kind==='hard'){
      const end=kind==='wet'?.29:.135;
      gain.gain.setValueAtTime(volume,t+end*.55);
      gain.gain.linearRampToValueAtTime(0,t+end);
      src.start(t);src.stop(t+end);
    }else src.start(t);
  }
  function walk(distance,speed,grounded,crouch,material,rain){
    if(!grounded||speed<.1){remaining=0;return}
    remaining-=distance;
    if(remaining>0)return;
    remaining=(crouch?.58:.72)+speed*.15;
    const kind=material(), strength=crouch?.17:Math.min(.55,.32+speed*.03);
    play(kind,kind==='wet'?strength*.52:strength,(kind==='hard'?1.22:1)*(.94+Math.random()*.12));
    if(rain && kind!=='wet')play('wet',strength*.21,1.18);
  }
  function door(kind){
    remaining=0;
    if(['hatch','taxi','suv','jeep','van','truck','mini','load','tanker','garbage'].includes(kind))play('door');
  }
  return {unlock,play,walk,door,context:()=>ctx};
}
