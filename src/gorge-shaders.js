import * as T from 'three'
import {relief} from './ridge-materials.js'
import {wetness,snow,wind} from './ridge-uniforms.js'

export function gneiss(atlas){
 const m=new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{mineral:atlas.albedo,reliefNR:atlas.normal,streamed:atlas.ready,grain:{value:relief()},rainLevel:wetness,frost:snow})
  s.vertexShader='attribute vec3 outcrop; varying vec3 geoP;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 wp=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;
   #else
   wp.xyz=outcrop;
   #endif
   geoP=wp.xyz;
   #include <project_vertex>`)
  s.fragmentShader=`varying vec3 geoP;uniform sampler2D grain,mineral,reliefNR;uniform float streamed,rainLevel,frost;
   vec4 quarry(vec3 p,vec3 w){
    return texture2D(grain,p.xz)*w.y+texture2D(grain,p.xy)*w.z+texture2D(grain,p.zy)*w.x;
   }
   `+s.fragmentShader.replace('#include <map_fragment>',`
    vec3 gn=normalize(cross(dFdx(geoP),dFdy(geoP)));
    vec3 w=pow(abs(gn),vec3(4.));w/=max(.001,w.x+w.y+w.z);
    vec4 q=quarry(geoP*.038,w);
    vec4 r=quarry(geoP*.23+q.r*.15,w);
    vec4 f=quarry(geoP*.83,w);
    float slope=abs(gn.y);
    float seam=abs(fract(geoP.y*.47+geoP.x*.164+q.r*1.7+r.r*.42)-.5);
    float grass=smoothstep(.24,.79,slope*.78+.69*(q.r-.36)+.48*(r.r-.42)+.12*smoothstep(4.,48.,geoP.y));
    grass*=smoothstep(2.,8.,abs(geoP.z));
    float damp=max(rainLevel*.64,(1.-smoothstep(8.,25.,abs(geoP.x)))*.86);
    vec3 stone=mix(vec3(.033,.039,.042),vec3(.31,.273,.22),smoothstep(.21,.86,.45*q.r+.55*r.r));
    stone*=mix(.52,1.,smoothstep(.0,.061,seam))*(.77+f.a*.38);
    vec3 moss=mix(vec3(.011,.052,.024),vec3(.19,.367,.035),smoothstep(.21,.88,r.r*.67+f.r*.33));
    diffuseColor.rgb=mix(.53,1.,smoothstep(1.,6.,abs(geoP.z)))*mix(stone,moss,grass)*r.g*(.48+.98*f.r)*(1.-.24*damp);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.85,.89),frost*smoothstep(.42,.84,slope+q.r*.3));
    vec4 oxide=vec4(.2,.2,.2,0.),micro=vec4(.5,.5,1.,.84);
    if(streamed>.5){
     vec2 mapUV=(w.x>w.y&&w.x>w.z?geoP.zy:w.y>w.z?geoP.xz:geoP.xy)*.31+q.rr*.19;
     oxide=texture2D(mineral,mapUV);micro=texture2D(reliefNR,mapUV);
     diffuseColor.rgb*=mix(vec3(1.),oxide.rgb*3.6,.56*(1.-grass))*micro.b;
    }
    float grainH=f.r*.03+r.r*.10+seam*.018;
   `).replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=mix(.65+.31*micro.a,.18+.31*f.b,damp*(1.-grass));`)
   .replace('#include <normal_fragment_maps>',`
    metalnessFactor=oxide.a;
    vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);
    vec3 n1=cross(dp2,normal),n2=cross(normal,dp1);
    float det=dot(dp1,n1);
    normal=normalize(normal+vec3(micro.xy-.5,0.)*.27-sign(det)*(n1*dFdx(grainH)+n2*dFdy(grainH))/max(.000001,abs(det)));
   `)
 }
 return m
}

export function whitewater(){
 const m=new T.MeshPhysicalMaterial({side:T.DoubleSide,roughness:.17,ior:1.333,transparent:true,depthWrite:true,opacity:.98})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{grain:{value:relief()},runTime:wind,rainLevel:wetness})
  s.vertexShader='attribute vec4 current;varying vec4 cascade;varying vec2 waterUV;uniform float runTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;cascade=current;waterUV=uv;
    transformed.y+=.045*sin(position.x*3.7+position.z*2.8+runTime*6.)+.034*cos(position.x*4.9+position.z*4.3+runTime*4.);
   `)
  s.fragmentShader='uniform sampler2D grain;uniform float runTime,rainLevel;varying vec4 cascade;varying vec2 waterUV;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    float plunge=cascade.y;
    float t=runTime*(.57+.24*rainLevel);
    vec2 coord=waterUV*vec2(.24,.082);
    vec2 drift=vec2(.035*cascade.w,.7+.6*plunge);
    vec2 uvA=coord+drift*fract(t);
    vec2 uvB=coord+drift*fract(t+.5);
    float phase=abs(fract(t)*2.-1.);
    vec4 ripple=mix(texture2D(grain,uvA),texture2D(grain,uvB),phase);
    vec4 mist=texture2D(grain,waterUV*vec2(.39,.046)+vec2(.08*ripple.r,t*.91));
    // Advect fine jets separately from the slower rolling surface.
    vec2 jet=waterUV*vec2(.86,.103)+vec2(.17*mist.r+.12*ripple.r,t*1.39);
    float threads=texture2D(grain,jet).r;
    float froth=texture2D(grain,vec2(jet.x*.81,waterUV.y*.66+t*5.1)+ripple.r*.34).r;
    float air=clamp(.5+1.4*(threads-.5)+.95*(froth-.5),0.,1.);
    float edge=(air-.5)*.62+cascade.x+.7*(ripple.r-.46)+.34*(mist.r-.5)+rainLevel*.21;
    if(edge<0.)discard;
    float depth=smoothstep(.0,1.3,edge);
    float foam=smoothstep(.43,1.16,.31*plunge+.31*cascade.z+.4*(air-.43)+.68*mist.r+.46*ripple.r-.17+.12*rainLevel);
    vec3 shallow=mix(vec3(.033,.09,.075),vec3(.032,.16,.164),ripple.r);
    vec3 deep=vec3(.012,.062,.074);
    vec3 faceN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));vec3 bent=refract(-normalize(vViewPosition),faceN,.75);
    vec2 bottomUV=waterUV*.15+(bent.xy+(ripple.ra-.5)*.19)*depth*.15;
    shallow*=.58+texture2D(grain,bottomUV).r;
    float fresnel=.02+.98*pow(1.-min(1.,abs(dot(faceN,normalize(vViewPosition)))),5.);
    diffuseColor.rgb=mix(mix(shallow,deep,depth),vec3(.79,.91,.94)*(.53+.51*air+.16*mist.r),foam);
    diffuseColor.a=smoothstep(0.,.17,edge)*mix(.73,.99,max(foam,fresnel));
   `).replace('#include <normal_fragment_maps>',`
    normal=normalize(normal+vec3(threads-.5,froth-.5,.0)*.67);
   `).replace('#include <roughnessmap_fragment>','float roughnessFactor=.12+foam*.49;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*foam*.095;')
 }
 return m
}
