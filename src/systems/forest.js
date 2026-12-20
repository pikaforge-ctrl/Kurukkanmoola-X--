import {watercourses,waterInfo,terrainHeight,forestZone} from '../world-layout.js';
import {mulberry32,TAU} from '../kit/util.js';

const traits={tiger:{range:19,speed:7.2,damage:24},bear:{range:13,speed:5.3,damage:30}};
const dark=0x211b18,cream=0xf4dcb2,grey=0x797773;

export function forestLife({clear,collision,field,oval,pose}){
 const rng=mulberry32(4875),predators=[],elephants=[];
 const player={vulnerable:()=>false,hit:()=>{},warn:()=>{}};
 for(const [x,z] of [[-3600,-1300],[-4200,-1000],[-3000,-1700],[-4800,-830],[-3880,-1160],[-3300,-1500]]){
  for(const [kind,side] of [['tiger',1],['bear',-1]]){
   for(let i=0;i<60;i++){
    const px=x+side*(21+rng()*14),pz=z+side*(19+rng()*12);
    if(!clear(px,pz))continue;
    predators.push({kind,x:px,z:pz,y:terrainHeight(px,pz),home:{x:px,z:pz},yaw:rng()*TAU,
     phase:0,scale:1,state:'patrol',cool:0,wind:0});
    break;
   }
  }
 }
 // Follow the river normal from open forest into a shallow stretch of water.
 function crossing(x,z,dx,dz,name){
  let shore=null,last;
  for(let i=0;i<=54;i++){
   const px=x+dx*i,pz=z+dz*i,y=terrainHeight(px,pz),w=waterInfo(px,pz);
   if(!forestZone(px,pz)||w.name!==name||field.clearance(px,pz)<2||
      collision.circleHits(px,pz,1.4)||i&&Math.abs(y-last)>.48)return;
   last=y;
   if(!i&&y-w.level<1.2)return;
   if(shore===null&&y<=w.level)shore=i;
   if(y<=w.level-1.15&&shore>=16&&w.distance<0)return {x,z,dx,dz,shore,end:i};
  }
 }
 for(const river of watercourses.filter(r=>['Kurinji River','Western River'].includes(r.name))){
  let found=0;
  for(let i=1;i<river.points.length&&found<5;i++){
   const [x,z]=river.points[i-1],[u,v]=river.points[i],len=Math.hypot(u-x,v-z);
   for(let k=65;k<len-30&&found<5;k+=37){
    const side=rng()<.5?1:-1,dx=side*(v-z)/len,dz=side*(x-u)/len;
    const route=crossing(x+(u-x)*k/len-dx*(river.width/2+26),z+(v-z)*k/len-dz*(river.width/2+26),dx,dz,river.name);
    if(!route)continue;
    elephants.push({kind:'elephant',route,river:river.name,x:route.x,z:route.z,y:terrainHeight(route.x,route.z),
     scale:1,yaw:Math.atan2(dx,dz),phase:0,state:'graze',timer:5+found*9,travel:0,bath:found%2===0});
    found++;k+=185;
   }
  }
 }
 function walk(a,yaw,step){
  for(const offset of [0,.5,-.5,1,-1,1.5,-1.5]){
   const angle=yaw+offset,x=a.x+step*Math.sin(angle),z=a.z+step*Math.cos(angle);
   if(!clear(x,z))continue;
   const y=terrainHeight(x,z);
   if(Math.abs(y-a.y)>step*.8+.025)continue;
   Object.assign(a,{x,y,z,yaw:angle});a.phase+=step*2.7;return;
  }
 }
 function hunt(a,dt,t,p){
  const cfg=traits[a.kind],dist=Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z);
  const home=Math.hypot(a.x-a.home.x,a.z-a.home.z),ang=Math.atan2(p.x-a.x,p.z-a.z);
  a.cool=Math.max(0,a.cool-dt);
  if(!player.vulnerable()||home>55||dist>cfg.range+(a.state==='patrol'?0:9)){
   a.state='patrol';a.wind=0;
   const x=a.home.x+5*Math.sin(t*.19),z=a.home.z+4*Math.cos(t*.19);
   if(Math.hypot(x-a.x,z-a.z)>.5)walk(a,Math.atan2(x-a.x,z-a.z),dt*1.3);
   return;
  }
  if(a.state==='patrol')player.warn(a.kind);
  a.state='chase';
  if(dist>1.95){a.wind=0;walk(a,ang,Math.min(dt*cfg.speed,dist-1.55));return}
  a.yaw=ang;
  if(a.cool>0||collision.circleHits((p.x+a.x)/2,(p.z+a.z)/2,.55))return;
  a.state='strike';a.wind+=dt;
  if(a.wind>=.55){a.wind=0;a.cool=1.85;player.hit(a.kind,cfg.damage)}
 }
 function drawPredator(a){
  const cat=a.kind==='tiger',fur=cat?0xe88021:0x402f26,hip=cat?.62:.69;
  const lunge=a.state==='strike'?Math.sin(a.wind*5.7)*.23:0;
  pose(a,a.y);
  oval(fur,0,hip+.16,0,cat?.31:.48,cat?.34:.51,.87);
  oval(fur,0,hip+.25,.49,.4,cat?.36:.5,.51);
  const head=hip+.42+lunge,nose=.91+lunge;
  oval(fur,0,head,nose,.335,.31,.32);
  oval(cat?cream:0xb08b65,0,head-.11,nose+.27,.213,.138,.19);
  oval(dark,0,head-.05,nose+.42,.094,.061,.07);
  for(const s of [-1,1]){
   oval(dark,.21*s,head+.24,nose-.06,.09,.111,.078);
   oval(dark,.145*s,head+.043,nose+.28,.041,.039,.031);
   if(cat){
    oval(cream,.224*s,head-.098,nose+.164,.105,.098,.115);
    for(let j=0;j<3;j++)oval(dark,s*.284,head+.145-j*.081,nose+.067,.032,.034,.13,.26);
    for(let j=0;j<9;j++){
     const z=j*.158-.65;
     oval(dark,s*(z>.15?.365:.29*Math.sqrt(1-(z/.87)**2)),hip+.24,z,.048,.205,.039,j%2?.24:-.28);
    }
   }else oval(cream,s*.12,hip+.12,.945,.16,.05,.041,0,s*.48);
   for(const f of [-1,1]){
    const swing=Math.sin(a.phase)*s*f*.38+(f===1?lunge:0);
    oval(fur,s*.198,hip*.56,.51*f+swing/2,.14,Math.hypot(hip*.6,swing*.5),.153,-Math.atan2(swing,hip));
    oval(dark,s*.214,.085,.51*f+swing+.055,.131,.09,.168);
   }
  }
  if(cat)for(let i=0;i<10;i++)oval(i%2?dark:fur,.035*i*Math.sin(a.phase*.25),.81-.041*i,-.78-i*.104,.068,.071,.1);
 }
 function visit(a,dt){
  const r=a.route,goal=a.bath?r.end:r.shore-1;
  if(a.state==='out'||a.state==='return'){
   const out=a.state==='out',step=Math.min(dt*1.42,out?goal-a.travel:a.travel);
   a.travel+=out?step:-step;a.phase+=step*1.9;
   a.yaw=Math.atan2(r.dx,r.dz)+(out?0:Math.PI);
   if(out&&a.travel>=goal){a.state=a.bath?'bathe':'drink';a.timer=a.bath?24:15}
   if(!out&&a.travel<=0){a.state='graze';a.timer=55+rng()*70;a.bath=!a.bath}
  }else if((a.timer-=dt)<=0)a.state=a.state==='graze'?'out':'return';
  a.x=r.x+r.dx*a.travel;a.z=r.z+r.dz*a.travel;a.y=terrainHeight(a.x,a.z);
 }
 function drawElephant(a,t){
  const bath=a.state==='bathe',drink=a.state==='drink',walk=a.state==='out'||a.state==='return';
  pose(a,a.y+(bath?.105*Math.sin(t*2):0));
  oval(grey,0,1.79,0,.91,1,1.55);
  oval(grey,0,2.15,1.28,.72,.79,.72);
  for(const s of [-1,1]){
   oval(0x615e5b,s*.72,2.04,1.24,.38,.67,.19,.12,s*(.27+.14*Math.sin(t*2)));
   oval(dark,s*.45,2.22,1.815,.066,.052,.06);
   oval(cream,s*.33,1.67,2.09,.075,.082,.5,.11);
   for(const f of [-1,1]){
    const swing=walk?.29*s*f*Math.sin(a.phase):0;
    oval(grey,s*.52,.78,f*.88+swing*.5,.267,.886,.287,-swing*.59);
    oval(0x66635f,s*.52,.162,f*.88+swing,.286,.184,.31);
   }
  }
  const lift=bath?1.42+.4*Math.sin(t*2):drink?.08:.48+.22*Math.sin(t*1.6);
  let z=1.82,y=2.27;
  for(let j=0;j<15;j++){
   const angle=.13+lift*(j/14)**2*2.12,r=.217-j*.008;
   y-=.147*Math.cos(angle);z+=.147*Math.sin(angle);
   oval(grey,0,y,z,r,r+.035,r);
  }
  if(bath)for(let j=0;j<12;j++){
   const u=(t+j/12)%1;
   oval(0x89cde3,Math.sin(j*4)*u*.52,y+4*u-5*u*u,z-2.8*u,.055,.09,.055);
  }
 }
 function update(dt,t,p){
  for(const a of predators){
   if(Math.hypot(a.x-p.x,a.z-p.z)>165)continue;
   if(dt>0)hunt(a,dt,t,p);
   drawPredator(a);
  }
  if(player.crossing && Math.hypot(player.crossing.x-p.x,player.crossing.z-p.z)<150)drawElephant(player.crossing,t);
  for(const a of elephants){
   if(dt>0)visit(a,dt);
   if(Math.hypot(a.x-p.x,a.z-p.z)<230)drawElephant(a,t);
  }
 }
 return {predators,elephants,player,update};
}
