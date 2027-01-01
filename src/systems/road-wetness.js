// Spatially stable puddle film for the regular road network. No replacement textures
// or extra render pass: blend in the existing standard-material shader.
export function installRoadWetness(materials){
  const wet={value:0},clock={value:0},detail={value:1};
  for(const m of new Set(materials.filter(Boolean))){
    const original=m.onBeforeCompile;
    const key=m.customProgramCacheKey?.()||'road';
    m.customProgramCacheKey=()=>key+'-kmx-v28-puddles';
    m.onBeforeCompile=(shader,renderer)=>{
      original?.call(m,shader,renderer);
      shader.uniforms.kmxWet=wet;shader.uniforms.kmxWetClock=clock;shader.uniforms.kmxWetDetail=detail;
      shader.vertexShader='varying vec2 kmxWetXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec4 kmxWetVertex=vec4(transformed,1.0);
        #ifdef USE_BATCHING
          kmxWetVertex=batchingMatrix*kmxWetVertex;
        #endif
        #ifdef USE_INSTANCING
          kmxWetVertex=instanceMatrix*kmxWetVertex;
        #endif
        kmxWetXZ=(modelMatrix*kmxWetVertex).xz;`);
      shader.fragmentShader=`varying vec2 kmxWetXZ;
        uniform float kmxWet,kmxWetClock,kmxWetDetail;
        float kmxWetHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float kmxWetNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(kmxWetHash(i),kmxWetHash(i+vec2(1.,0.)),f.x),mix(kmxWetHash(i+vec2(0.,1.)),kmxWetHash(i+vec2(1.,1.)),f.x),f.y);}
        `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(kmxWet>.001){
          float film=.38*kmxWet,puddle=0.;
          if(kmxWetDetail>.5){
            vec2 p=kmxWetXZ;
            float pools=.68*kmxWetNoise(p*.43)+.22*kmxWetNoise(p*1.3)+.10*kmxWetNoise(p*3.2);
            puddle=smoothstep(.50,.68,pools)*smoothstep(.18,.85,kmxWet);
            float ripple=.5+.5*sin(kmxWetClock*8.+kmxWetNoise(p*7.)*17.);
            roughnessFactor=mix(roughnessFactor,.072+.075*ripple,puddle*.88);
          }
          roughnessFactor=mix(roughnessFactor,.35,film*(1.-puddle));
          diffuseColor.rgb*=1.-film*.32-puddle*.15;
        }`);
    };
    // Wet asphalt is not a conductor. Reflections come from dielectric specular.
    m.metalness=0;m.needsUpdate=true;
  }
  return {update(dt,rain,quality){
    clock.value+=Math.max(0,dt);detail.value=quality==='low'?0:1;
    wet.value+=((rain?1:0)-wet.value)*(1-Math.exp(-Math.max(0,dt)*(rain?.72:.22)));
  },wet,clock,detail};
}
