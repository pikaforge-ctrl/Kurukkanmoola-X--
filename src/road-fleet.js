import {cabinLayout,furnish,cabinLamp} from './systems/cabin.js';
import {populateCabin} from './systems/riders.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {materials as M,box,beam,mesh,sign,mat} from './materials.js';

export const fleet={
 hatch:['Maruti Suzuki Alto 800','#bfc4ce'],taxi:['Honda City','#f7f5ee'],suv:['Mahindra Scorpio','#20232c'],
 jeep:['Munnar Estate Jeep','#eee4ce'],highrange:['Munnar Estate Jeep','#eee4ce'],
 bus:['KSRTC Fast Passenger','#be3329'],private:['Angel • Kottayam','#138ddb'],van:['Sabarimala Traveller','#fffaf0'],
 truck:['Kerala Quarry Tipper','#ffba08'],mini:['Laterite Mini Tipper','#1376cb'],load:['Rubber Plantation Pickup','#274738'],
 bike:['Yamaha RX100','#991e24'],sport:['Royal Enfield Himalayan 411','#eee9df'],moped:['Fish Delivery Moped','#823335'],bicycle:['Toddy Tapper’s Cycle','#252729'],
 mm540:['Kerala Police MM540','#faf4e6',3.9,1.85,24],bolero:['Kerala Police Bolero','#fffaf0',4.9,2,31],
 timber:['Kerala Timber Lorry','#bd3826',8.2,2.5,22],tea:['Munnar Tea Estate Truck','#22513d',6.4,2.2,22],
 milk:['Milma Delivery Van','#fffdf4',4.6,1.9,20],post:['India Post','#ca1a2c',4,1.7,23]
};
const cache=new Map(), sides=[-1,1], black=M.black,steel=M.steel,red=mat('#e52a23'),blue=mat('#0758ba'),yellow=mat('#ffb817'),cream=mat('#ffdf98'),glass=mat('#253747',.17,.36);
const wood=mat('#865335');
const glazing=new T.MeshStandardMaterial({color:'#afd2db',metalness:.06,roughness:.14,transparent:true,opacity:.205,depthWrite:false,side:T.DoubleSide});
glazing.forceSinglePass=true;
const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.21});
export function roadModel(spec,batch,patrol=false){
 const cabin=cabinLayout(spec);
 const {id:k,length:L,width:W,color}=spec,key=k+patrol;
 if(!cache.has(key)){
 const g=new T.Group(),wheels=[],paint=mat(color),X=W/2,F=-L/2,R=L/2;
 const b=(...a)=>box(g,...a), rod=(...a)=>beam(g,...a);
 const round=(w,h,d,x,y,z,m,r=.06)=>mesh(new RoundedBoxGeometry(w,h,d,1,r),m,g,x,y,z);
 const oval=(x,y,z,w,h,d,m)=>mesh(new T.SphereGeometry(1,10,7),m,g,x,y,z).scale.set(w,h,d);
 const label=(t,w,h,x,y,z,m='#152029',c='#ffffff',a=Math.PI)=>sign(g,t,w,h,x,y,z,m,c).rotation.y=a;
 const cycle=k==='bicycle',fish=k==='moped',adv=k==='sport',two=cycle||fish||adv||k==='bike';
 const bus=k==='bus'||k==='swift'||k==='private',van=k==='van'||k==='post',cargo=['truck','mini','tea','milk','load','timber'].includes(k);
 const jeep=['jeep','mm540','highrange'].includes(k),cop=k==='mm540'||k==='bolero',suv=k==='suv'||k==='bolero',car=k==='hatch'||k==='taxi';
 const r=two?(cycle?.34:fish?.265:.31):bus?.51:L>6?.46:jeep||suv?.39:.33;
 // Curved panels. Each row runs around the cross section from left to right.
 function skin(rows,m,reverse=false){
  const p=[],idx=[],n=rows[0].length;
  rows.forEach((row,j)=>row.forEach((pt,i)=>{
   p.push(...pt);
   if(i&&j){const a=j*n+i;idx.push(a-n-1,a-1,a,a-n-1,a,a-n)}
  }));
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setIndex(reverse?idx.reverse():idx);geo.computeVertexNormals();
  return mesh(geo,m,g);
 }
 const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
 const trim=mat('#101216'),chrome=mat('#c9d1d6'),amber=mat('#ff8315'),lens=mat('#b4d5e0');
 const pipe=(points,radius,m)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),Math.max(points.length*2,8),radius,6,false),m,g);
 const arc=(parent,x,y,z,radius,t,m,a=0,len=Math.PI*2)=>{
  const part=mesh(new T.TorusGeometry(radius,t,6,32,len),m,parent,x,y,z);
  part.rotation.order='YXZ';part.rotation.y=Math.PI/2;part.rotation.z=a;return part;
 };
 const sedan=k==='taxi',alto=k==='hatch',scorpio=k==='suv';
 function openShell(rows,from,to){
  // Retain the bonnet, boot and side skins. Leave the passenger cell hollow.
  const n=Math.floor(rows[0].length/2)-3;
  skin(rows.map(row=>row.slice(0,n+1)),paint);
  skin(rows.map(row=>row.slice(-n-1)),paint);
  for(const part of [rows.filter(row=>row[0][2]<=from),rows.filter(row=>row[0][2]>=to)]){
   if(part.length>1)skin(part.map(row=>row.slice(n,-n)),paint);
  }
 }
 function passenger(){
  const top=alto?1.54:sedan?1.48:1.81;
  const sill=car?.225:.32,mid=car?.924:1.13,ax=L*.32;
  const bonnet=alto?-1.14:sedan?-1.33:-1.23;
  const finish=alto?R-.145:sedan?R-.77:R-.105;
  const start=bonnet+(alto?.78:sedan?.93:.51),stop=finish-(alto?.345:sedan?.86:.185);
  const archR=r+.057;
  const edge=z=>Math.min(1,(R-Math.abs(z))/(car?.45:.33));
  const width=z=>X*(1-(1-edge(z))**2*(car?.225:.135)-.013*Math.cos(z*3));
  const shoulder=z=>mid+(car?.044:.018)*z/R-(z<bonnet?(car?.205:.108)*((bonnet-z)/(bonnet-F))**2:z>finish?.072*((z-finish)/(R-finish))**2:0);
  
  const stations=[F,F+.035,F+.085,F+.17,F+.29,bonnet,finish,R-.32,R-.15,R-.06,R,...seq(24,t=>F+t*L)];
  for(const s of sides)stations.push(...seq(18,t=>s*ax+archR*Math.cos(Math.PI*t)),s*ax-archR-.022,s*ax+archR+.022);
  const rows=[...new Set(stations)].sort((a,b)=>a-b).map(z=>{
   const h=shoulder(z),w=width(z),dz=Math.abs(Math.abs(z)-ax);
   const low=dz<=archR+.00001?r+Math.sqrt(Math.max(0,archR**2-dz**2)):sill;
   const half=[[w*.84,low],[w*.967,low],[w*.99,low+.026],[w,(low+h)*.5],[w*1.002,h-.091],[w*.996,h-.052],[w*.95,h-.008],[w*.84,h+.016],[w*.695,h+.036],[w*.56,h+.042],[w*.32,h+.051],[0,h+.056]];
   return [...half.map(([x,y])=>[-x,y,z]),...half.slice(0,-1).reverse().map(([x,y])=>[x,y,z])];
  });
  openShell(rows,bonnet,finish);
  for(const [row,s] of [[rows[0],-1],[rows.at(-1),1]]){
   const h=shoulder(s*R);
   skin([row,row.map(([x,y,z])=>[x*.91,(sill+h)*.5,z])],paint,s<0);
   round(X*1.61,h-sill,.157,0,(sill+h)/2,s*(R-.057),paint,.077);
  }
  round(W*.81,.14,L-.2,0,sill+.046,0,trim);
  // Taper both ends of the canopy. The windshield follows the crown of the roof.
  const roofWidth=X*(car?.742:.873);
  const line=z=>shoulder(z)+.02;
  function pillar(t,back){
   const z=back?finish+(stop-finish)*t:bonnet+(start-bonnet)*t;
   return [X*(.933*(1-t)+roofWidth/X*t+.022*Math.sin(t*Math.PI)),line(z)*(1-t)+(top-.092)*t+.023*Math.sin(t*Math.PI),z];
  }
  function screen(t,u,back){
   const [x,y,z]=pillar(t,back),q=1-u*u;
   return [x*u,y+q*(.031+.022*t),z+(back?1:-1)*q*(.102-.054*t)];
  }
  for(const back of [false,true]){
   skin(seq(10,t=>seq(20,j=>screen(t,2*j-1,back))),glass,back);
   for(const t of [0,1])pipe(seq(9,j=>screen(t,2*j-1,back)),.021,trim);
   if(!back)for(const s of sides){
    const q=s*.455;
    rod(screen(.05,q-.26,false),screen(.137,q+.26,false),.012,trim);
   }
  }
  const sidePt=(s,t,u)=>{
   const a=pillar(t,false),c=pillar(t,true);
   return [s*(a[0]+.018*Math.sin(u*Math.PI)),a[1]*(1-u)+c[1]*u+.04*t*Math.sin(u*Math.PI),a[2]*(1-u)+c[2]*u];
  };
  const roof=seq(14,u=>seq(20,i=>{
   const v=i*2-1,[x,y,z]=sidePt(1,1,u);
   return [x*v,y+.064*(1-v**4),z+(2*u-1)*.048*(1-v*v)];
  }));
  skin(roof,paint);
  for(const s of sides){
   skin(seq(10,t=>seq(14,u=>sidePt(s,t,u))),glass,s<0);
   for(const u of [0,1])pipe(seq(6,t=>sidePt(s,t,u)),u?(sedan?.089:.068):.041,paint);
   for(const t of [0,1])pipe(seq(10,u=>sidePt(s,t,u)),t?.039:.017,t?paint:chrome);
   const div=scorpio?[.39,.731]:[.535];
   for(const f of div){
    const z=bonnet+(finish-bonnet)*f;
    pipe(seq(6,t=>sidePt(s,t,(z-pillar(t,false)[2])/(pillar(t,true)[2]-pillar(t,false)[2]))),.048,trim);
   }
   for(const z of [bonnet+.25,bonnet+(finish-bonnet)*div[0],ax-.29]){
    const y=shoulder(z);
    const endY=Math.abs(z)>ax-archR?r+Math.sqrt(Math.max(0,archR**2-(Math.abs(z)-ax)**2))+.04:sill+.09;
    pipe([[s*width(z)*.985,endY,z],[s*width(z)*1.002,(y+endY)/2,z],[s*width(z)*.997,y-.062,z]],.006,trim);
    if(z>bonnet+.3)round(.05,.036,.195,s*(width(z-.146)+.008),y-.129,z-.146,chrome,.016);
   }
   const mx=s*(X+.056);
   rod([s*X*.891,mid+.074,bonnet+.21],[mx,mid+.121,bonnet+.33],.032,black);
   oval(mx,mid+.15,bonnet+.332,.132,.079,.096,paint);
   oval(mx,mid+.148,bonnet+.391,.106,.061,.044,trim);
   oval(mx,mid+.15,bonnet+.414,.093,.05,.025,steel);
   for(const z of [-ax,ax]){
    arc(g,s*(X-.006),r,z,archR,.031,car?paint:black,0,Math.PI);
    arc(g,s*(X-.055),r,z,archR-.023,.041,trim,0,Math.PI);
   }
   pipe([[s*X*.995,sill+.072,-ax+archR],[s*X,sill+.041,0],[s*X*.996,sill+.072,ax-archR]],.035,scorpio?steel:paint);
   pipe(seq(8,t=>{const z=F+.175+(bonnet-F-.235)*t;return [s*width(z)*.684,shoulder(z)+.037,z]}),.009,steel);
   if(scorpio)pipe([[s*.699,top-.03,start],[s*.7,top+.059,start+.21],[s*.7,top+.059,stop-.19],[s*.7,top-.03,stop]],.035,trim);
  }
  const y=shoulder(F),lampY=y-.046;
  // Wrap headlight housings around the front corners and inset dual projectors.
  for(const s of sides){
   const pos=[s*X*.69,lampY,F+.057];
   const light=(dx,dy,w,h,d,m,off)=>{
    const q=mesh(new T.SphereGeometry(1,18,10),m,g,pos[0]+s*dx,pos[1]+dy,pos[2]+off+.52*dx);
    q.scale.set(w,h,d);q.rotation.order='YXZ';q.rotation.y=-s*.49;q.rotation.z=s*(alto?.43:sedan?.16:.06);
   };
   light(0,0,.292,alto?.148:.113,.119,trim,0);
   light(0,0,.276,alto?.13:.099,.113,lens,-.015);
   for(const j of [-1,1]){
    light(j*.079,j*(alto?.035:.014),.069,.067,.035,steel,-.118);
    light(j*.079,j*(alto?.035:.014),.052,.051,.026,M.lamp,-.137);
   }
   light(.177,.047,.044,.038,.027,amber,-.098);
   oval(s*X*.67,sill+.139,F-.016,.129,.078,.043,trim);
   oval(s*X*.68,sill+.145,F-.05,.05,.047,.022,lens);
   const lamp=mesh(new T.SphereGeometry(1,18,9),red,g,s*X*.732,mid-.091,R-.052);
   lamp.scale.set(alto?.137:.241,sedan?.084:.161,.128);lamp.rotation.y=s*.53;
   oval(s*X*.711,mid-.089,R+.05,.11,.027,.021,lens);
   if(scorpio)round(.13,.48,.1,s*X*.858,1.267,R-.091,red);
  }
  const gy=sill+.175;
  round(W*.54,.24,.114,0,gy,F-.012,trim,.052);
  for(let j=-1;j<=1;j++)b(W*.48,.013,.022,0,gy+j*.046,F-.073,steel);
  round(W*.505,scorpio?.317:.132,.121,0,lampY-.029,F-.021,black);
  if(scorpio){
   for(let j=-3;j<=3;j++)round(.036,.255,.052,j*.129,lampY-.032,F-.087,chrome,.018);
   round(.62,.074,.51,0,shoulder(F+.52)+.071,F+.52,black);
  }else for(const off of [-.042,.054])pipe([[-X*.51,lampY+off,F-.065],[0,lampY+off-.048,F-.103],[X*.51,lampY+off,F-.065]],.021,chrome);
  oval(0,lampY-.036,F-.107,.077,.064,.031,chrome);
  oval(0,lampY-.036,F-.129,.061,.049,.018,trim);
  for(const s of sides){
   round(W*.83,.095,.128,0,sill+.023,s*(R-.035),scorpio?black:paint);
   label('KL 05 '+(1300+Object.keys(fleet).indexOf(k)*357),.475,.127,0,s<0?gy:mid-.248,s*(R+.103),'#faf9ef','#16191c',s<0?Math.PI:0);
  }
  // Separate tailgate, inset number plate, reflectors and exhaust.
  round(W*.614,.32,.102,0,mid-.202,R+.008,paint,.05);
  round(W*.315,.161,.039,0,mid-.244,R+.074,trim,.019);
  pipe([[-X*.625,mid-.118,R+.066],[0,mid-.146,R+.078],[X*.625,mid-.118,R+.066]],.018,chrome);
  round(W*.898,.186,.233,0,sill+.122,R-.032,paint,.088);
  round(W*.76,.064,.191,0,sill+.043,R-.003,trim,.029);
  for(const s of sides){
   round(.173,.043,.048,s*X*.656,sill+.126,R+.079,red,.02);
   pipe([[s*X*.578,mid-.087,R+.068],[s*X*.584,mid-.227,R+.061],[s*X*.549,sill+.239,R+.04]],.006,black);
   if(!sedan){
    const u=s*roofWidth;
    rod([u,top-.091,stop],[u*.92,top-.058,stop+.104],.019,trim);
   }
  }
  if(!sedan){
   round(roofWidth*1.87,.063,.235,0,top-.054,stop+.058,paint,.03);
   b(.384,.023,.03,0,top-.071,stop+.181,red);
   rod([-.118,mid+.124,finish+.076],[.351,mid+.151,finish+.045],.014,trim);
  }
  rod([X*.516,sill+.004,R-.165],[X*.516,sill+.004,R+.11],.052,steel);
  rod([X*.516,sill+.004,R+.11],[X*.516,sill+.004,R+.12],.038,trim);
  oval(0,mid-.104,R+.064,.068,.05,.024,chrome);
  rod([0,top-.006,stop-.29],[0,top+.167,stop-.057],.009,black);
 }
 const track=two?0:X-.085,tire=cycle?.045:two?.115:.24;
 for(const z of [-L*(two?.35:bus?.31:.32),L*(two?.35:.32),...(k==='truck'?[L*.18]:[])])for(const s of two?[0]:sides){
  const w=new T.Group();g.add(w);w.position.set(track*s,r,z);wheels.push(w);
  if(two){
   mesh(new T.TorusGeometry(r-tire*.48,tire*.48,7,24),M.rubber,w).rotation.y=Math.PI/2;
   mesh(new T.TorusGeometry(r-tire*.9,.012,5,24),steel,w).rotation.y=Math.PI/2;
  }else{
   const rim=r*(cargo||bus?.57:.645),outer=s*(tire*.5+.002);
   mesh(new T.CylinderGeometry(r-.017,r-.017,tire*.81,32),M.rubber,w).rotation.z=Math.PI/2;
   for(const f of sides)arc(w,f*tire*.334,0,0,r-.047,.047,M.rubber);
   mesh(new T.CylinderGeometry(r*.84,r*.84,tire,32),trim,w).rotation.z=Math.PI/2;
   arc(w,outer,0,0,r*.769,.013,black);
   arc(w,outer,0,0,rim,.016,chrome);
   mesh(new T.CylinderGeometry(rim*.88,rim*.88,tire+.006,24),black,w).rotation.z=Math.PI/2;
   const spokes=sedan?10:alto?8:6;
   for(let j=0;j<spokes;j++){
    const a=j*2*Math.PI/spokes,sy=Math.sin(a),sz=Math.cos(a);
    const m=box(w,.022,car?.035:.063,rim*.84,outer+s*.016,sy*rim*.54,sz*rim*.54,steel);
    m.rotation.x=-a;
    mesh(new T.CylinderGeometry(.011,.011,.021,6),trim,w,outer+s*.036,sy*rim*.284,sz*rim*.284).rotation.z=Math.PI/2;
   }
   mesh(new T.CylinderGeometry(rim*.34,rim*.34,tire+.066,16),steel,w).rotation.z=Math.PI/2;
   mesh(new T.CylinderGeometry(rim*.19,rim*.19,tire+.082,16),black,w).rotation.z=Math.PI/2;
   if(jeep||cargo||suv){
    for(let j=0;j<32;j++){
     const a=j*Math.PI/16;
     box(w,tire*.77,r*.079,.018,0,(r-.011)*Math.sin(a),(r-.011)*Math.cos(a),trim).rotation.x=-a;
    }
   }
  }
  if(two)for(let i=0;i<16;i++){
   const a=i*Math.PI/16;
   box(w,.008,.006,r*1.81,0,0,0,steel).rotation.x=a;
  }
  if(two)mesh(new T.CylinderGeometry(r*.18,r*.18,tire+.04,10),steel,w).rotation.z=Math.PI/2;
 }
 if(two){
  const Z=L*.35;
  for(const s of sides){
   rod([s*.08,r,-Z],[s*.08,1.07,-.42],cycle?.015:.031,steel);
   rod([s*.08,r,Z],[0,.35,0],.021,black);rod([s*.08,r,Z],[0,.84,.18],.019,black);
   b(.13,.035,.05,s*.29,1.09,-.4,black);
   if(!cycle){rod([s*.22,1.08,-.4],[s*.34,1.28,-.45],.012,steel);oval(s*.34,1.28,-.45,.073,.052,.03,black)}
  }
  rod([-.31,1.09,-.4],[.31,1.09,-.4],.019,steel);
  rod([0,.88,-.48],[0,.35,0],.034,paint);rod([0,.35,0],[0,.86,.17],.026,paint);
  if(!fish)rod([0,.84,.17],[0,.88,-.48],.025,paint);
  round(.29,.105,cycle||fish?.31:.78,0,.88,cycle||fish?.15:.31,black);
  oval(0,.98,-.56,.115,.115,.1,steel);oval(0,.98,-.63,.09,.09,.05,M.lamp);
  if(cycle||fish||adv)b(.29,.04,.47,0,.81,Z,steel);b(.13,.07,.06,0,.79,Z+.22,red);
  if(cycle){
   for(const s of sides){
    oval(s*.24,.59,Z,.16,.17,.16,wood);
    rod([s*.24,.52,Z],[0,.9,Z],.018,M.gold);
    b(.12,.035,.09,s*.16,.34+s*.13,0,black);rod([0,.34,0],[s*.16,.34+s*.13,0],.017,steel);
    for(let i=0;i<5;i++)rod([0,.87,Z],[s*i*.052,1+i*.048,Z+.43],.018,M.leafLight);
   }
   mesh(new T.TorusGeometry(.12,.035,6,16),M.gold,g,.16,.91,Z).rotation.y=Math.PI/2;
  }else{
   round(.31,.29,.36,0,.46,0,steel);for(let i=0;i<5;i++)b(.33,.016,.23,0,.48+i*.036,-.04,black);
   rod([.18,.3,0],[.18,.36,Z],.055,steel);
   if(fish){
    round(.55,.4,.48,0,1.04,Z,M.blue);b(.57,.055,.5,0,1.25,Z,M.white);
    for(const z of [Z-.16,Z+.16])b(.56,.43,.024,0,1.04,z,black);
    for(const s of sides)label('FISH',.29,.14,s*.28,1.05,Z,'#227995','#ffffff',s*Math.PI/2);
   }else{
    oval(0,.8,-.225,.218,.175,.29,paint);
    for(const s of sides){
     label(adv?'ROYAL ENFIELD':'YAMAHA',.31,.105,s*.217,.81,-.22,adv?'#222222':'#901719','#ffffff',s*Math.PI/2);
     oval(s*.16,.97,-.55,.042,.042,.04,yellow);
     if(adv){b(.035,.29,.43,s*.23,.69,.61,black);rod([s*.23,.55,.4],[s*.23,.95,.79],.022,steel)}
    }
    if(adv)round(.32,.29,.042,0,1.17,-.56,glass).rotation.x=.24;
   }
  }
  for(const s of sides){
   const x=s*(cycle?.042:.079);
   rod([x,r,Z],[x,.846,.294],.018,steel);
   if(!cycle){
    rod([x,r,Z],[x,.78,.428],.032,black);
    for(let j=0;j<8;j++)rod([x,r+.114+j*.036,Z-.064-j*.019],[x,r+.127+j*.036,Z-.072-j*.019],.041,steel);
    rod([x,r,-Z],[x,.664,-Z+.098],.036,black);
    rod([s*.21,1.097,-.42],[s*.115,1.035,-.466],.021,steel);
    arc(g,x*.73,r,-Z,.129,.014,steel);
    rod([s*.153,.486,-.016],[s*.224,.364,.17],.035,steel);
    rod([s*.224,.364,.17],[s*.216,.407,Z+.091],.049,adv?black:steel);
    oval(s*.16,.401,.004,.041,.105,.114,steel);
    oval(s*.198,.401,.004,.012,.064,.064,black);
    oval(s*.167,.83,Z+.195,.042,.032,.045,amber);
    if(!fish){
     round(.056,.156,.284,s*.115,.658,.242,adv?black:paint,.038);
     rod([s*.144,.719,.109],[s*.144,.719,.364],.009,chrome);
     rod([s*.147,.861,.398],[s*.147,.91,Z+.167],.018,steel);
     for(let j=0;j<7;j++)rod([-.127,.93,.055+j*.077],[.127,.93,.055+j*.077],.007,trim);
    }
   }
  }
  for(const s of sides){
   const radius=r+(cycle?.028:.055);
   const fender=mesh(new T.CylinderGeometry(radius,radius,cycle?.058:.132,22,1,true,-1.12,2.24),cycle?black:adv?paint:steel,g,0,r,s*Z);
   fender.rotation.z=Math.PI/2;fender.rotation.order="XZY";fender.rotation.x=-Math.PI/2;
   
   arc(g,0,r,s*Z,radius,.016,cycle?black:steel,.38,Math.PI-.76);
  }
  if(!cycle){
   rod([-.094,1.064,-.457],[.094,1.064,-.457],.048,black);
   rod([-.057,.715,-.5],[-.057,.684,-.34],.021,steel);
   pipe([[.099,.53,-.13],[.132,.336,-.245],[.19,.246,-.085],[.224,.33,.364]],.022,steel);
   round(.184,.083,.087,0,.837,Z+.233,red,.035);
   if(adv){
    for(const s of sides){
     pipe([[s*.182,.614,.335],[s*.216,.549,.713],[s*.216,.843,.824],[s*.189,.861,.351],[s*.182,.614,.335]],.019,black);
     rod([s*.117,.858,-.564],[s*.117,1.255,-.515],.013,black);
    }
   }
   if(fish){
    for(const y of [.876,1.197])b(.567,.018,.498,0,y,Z,steel);
    for(const s of sides)b(.032,.39,.499,s*.205,1.042,Z,black);
    rod([.258,.822,Z],[.31,.706,Z+.146],.011,black);
    arc(g,.311,.613,Z+.146,.094,.014,steel);
    rod([.311,.668,Z+.146],[.311,.557,Z+.146],.009,trim);
   }
  }else{
   arc(g,.074,.334,0,.106,.012,steel);
   for(const y of [.242,.425])rod([.08,y,.005],[.08,r,Z],.008,black);
   for(const s of sides){
    for(let i=0;i<3;i++)mesh(new T.TorusGeometry(.149-i*.003,.008,5,21),M.gold,g,s*.24,.57+i*.037,Z).rotation.x=Math.PI/2;
    for(let i=0;i<3;i++)arc(g,s*(.142+.022*i),.894,Z,.127,.014,M.gold);
    rod([s*.09,.808,Z+.135],[s*.09,r,Z],.013,steel);
   }
  }
 }else if(car||scorpio){passenger()}else{
  const H=bus?3.17:van?(k==='post'?2:2.43):cargo?(L>6?2.66:2.08):jeep?1.94:suv?1.81:1.54;
  const belt=bus?1.63:cargo?H*.58:van?1.12:jeep||suv?1.08:.94;
  const nose=bus?F:van?F+.36:cargo?F+(k==='load'||k==='timber'?.98:.08):jeep?-.86:suv?-1.19:-L*.297;
  const end=cargo?F+L*.346:k==='taxi'?L*.32:R-.035;
  const rake=car?L*.176:suv?.41:van?.4:.14,tail=k==='taxi'?.82:car?.39:.08;
  const cap=jeep?black:k==='bus'||k==='swift'?cream:paint;
  const face=jeep?.78:.956,front=belt-(van?.189:.073);
  const roofX=X*(jeep?.966:suv?.873:.93);
  const frontCab=nose+rake,rearCab=end-tail;
  const cargoEnd=cargo?end:R;
  const hoodColor=['timber','load','mini'].includes(k)?yellow:paint;
  round(W*.726,.213,L-.29,0,.454,0,trim);
  const edgeWidth=z=>X*(1-(1-face)*Math.max(0,1-(z-F)/.327)**2-.063*Math.max(0,1-(cargoEnd-z)/.215)**2);
  const baseHeight=z=>front+(belt-front)*Math.min(1,Math.sqrt(Math.max(0,(z-F)/Math.max(.33,nose-F))));
  const bodyStations=[F,F+.045,F+.09,F+.157,F+.26,cargoEnd-.17,cargoEnd-.055,cargoEnd,...seq(16,t=>F+(cargoEnd-F)*t)];
  for(const w of wheels)if(w.position.x>0&&w.position.z<cargoEnd)bodyStations.push(...seq(14,t=>w.position.z+(r+.053)*Math.cos(t*Math.PI)).filter(z=>z>F&&z<cargoEnd));
  const baseRows=[...new Set(bodyStations)].sort((a,b)=>a-b).map(z=>{
   const h=baseHeight(z),x=edgeWidth(z);
   let floor=jeep?.471:bus?.347:.32;
   for(const w of wheels){
    const dz=z-w.position.z;
    if(Math.abs(dz)<r+.054)floor=Math.max(floor,r+Math.sqrt(Math.max(0,(r+.053)**2-dz**2)));
   }
   const w=jeep&&z<nose?x*.826:x;
   const a=[[w*.838,floor],[w*.965,floor],[w,floor+.061],[w,(floor+h)*.5],[w,h-.096],[w*.985,h-.05],[w*.945,h-.005],[w*.788,h+.021],[w*.435,h+.036],[0,h+.046]];
   return [...a.map(([q,y])=>[-q,y,z]),...a.slice(0,-1).reverse().map(([q,y])=>[q,y,z])];
  });
  openShell(baseRows,nose,end);
  for(const s of sides){
   const f=s<0,z=f?F:cargoEnd,h=f?front:belt;
   round(W*(f?(jeep?.659:face):.945),h-.32,.225,0,(h+.32)/2,z-s*.106,paint,.099);
  }
  if(hoodColor!==paint||jeep||suv){
   const d=Math.max(.28,nose-F+.054);
   round(W*(jeep?.68:.884),.171,d,0,belt-.036,F+d*.5,hoodColor,.076);
  }
  function windshield(t,u,back=false){
   const s=back?1:-1;
   const z=back?end-tail*t:nose+rake*t;
   const width=X*.925*(1-t)+(roofX-.022)*t;
   return [u*width,belt+.025+(H-belt-.146)*t+.04*t*(1-u*u),z+s*((1-u*u)*.071+.028*Math.sin(Math.PI*t))];
  }
  for(const back of [false,true]){
   skin(seq(7,t=>seq(16,u=>windshield(t,2*u-1,back))),back&&jeep?black:glass,back);
   for(const t of [0,1])pipe(seq(9,u=>windshield(t,2*u-1,back)),.026,trim);
  }
  for(const s of sides){
   if(!jeep&&!bus)skin(seq(5,t=>seq(8,u=>{
    const a=windshield(t,s),b=windshield(t,s,true);
    return [a[0]+s*(.027+.024*Math.sin(t*Math.PI)),a[1],a[2]+u*(b[2]-a[2])];
   })),glass,s<0);
   const p=s*.465;
   const blade=(u,t)=>{const a=windshield(t,u);a[2]-=.023;return a};
   rod(blade(p-.19,.008),blade(p+.065,.244),.012,trim);
   rod(blade(p-.252,.143),blade(p+.318,.303),.018,trim);
   pipe([[s*X*.92,belt+.027,nose],[s*X*.962,belt+.012,nose+.122],[s*X*.962,belt+.012,end-.137],[s*X*.92,belt+.027,end]],.024,black);
   if(bus||cargo){
    const x=s*(X+.125);
    rod([s*X*.915,H-.244,nose+.168],[x,H-.244,nose-.082],.023,trim);
    rod([x,H-.244,nose-.082],[x,belt+.37,nose-.082],.021,trim);
    round(.167,.376,.131,x,belt+.415,nose-.082,black,.058);
    oval(x,belt+.412,nose-.015,.071,.158,.019,steel);
   }
  }
  // Rolled roof edges, raised crown and rain gutters.
  const roofStations=[frontCab-.084,frontCab-.058,frontCab,frontCab+.146,rearCab-.146,rearCab,rearCab+.058,rearCab+.084];
  const roofRows=roofStations.map((z,j)=>{
   const fade=[.056,.024,.007,0,0,.007,.024,.056][j];
   const a=roofX+.035-fade,h=H-.013-fade;
   const points=[[a*.88,H-.151],[a,H-.134],[a+.012,h-.097],[a,h-.06],[a-.029,h-.028],[a*.889,h],[a*.66,h+.038],[a*.31,h+.053],[0,h+.056]];
   return [...points.map(([x,y])=>[-x,y,z]),...points.slice(0,-1).reverse().map(([x,y])=>[x,y,z])];
  });
  skin(roofRows,cap);
  round(roofX*1.98,.103,rearCab-frontCab+.18,0,H-.093,(frontCab+rearCab)/2,cap,.047);
  for(const z of [frontCab-.07,rearCab+.07])round(roofX*1.944,.106,.121,0,H-.077,z,cap,.046);
  if(bus||k==='van'||k==='jeep'||k==='highrange'){
   const first=frontCab+.19,last=rearCab-.223;
   for(const s of sides){
    const x=s*roofX;
    rod([x,H-.098,first-.18],[x,H-.098,last+.178],.019,steel);
    for(let j=0;j<=5;j++){
     const z=first+(last-first)*j/5;
     rod([x*.78,H-.006,z],[x*.78,H+.155,z],.018,black);
     if(s>0)rod([-x*.78,H+.123,z],[x*.78,H+.123,z],.019,trim);
    }
    rod([x*.78,H+.155,first],[x*.78,H+.155,last],.018,trim);
   }
  }
  const count=bus?10:van?5:cargo?1:suv?3:2;
  for(const s of sides){
   const x=s*X,u=s*roofX;
   rod([x*.94,belt,nose],[u,H-.06,nose+rake],.052,paint);
   rod([x*.94,belt,end],[u,H-.06,end-tail],.069,cap);
   for(let i=1;i<count;i++){
    const z=nose+rake+(end-tail-nose-rake)*i/count;
    rod([x*.965,belt,z],[u,H-.06,z],.046,bus?cap:black);
    if(!bus&&!van){b(.02,belt-.38,.013,x,(belt+.38)/2,z,black);b(.03,.04,.164,x,belt-.11,z-.14,steel)}
   }
   if(!bus&&!cargo)round(.16,.115,.22,x*1.055,belt+.15,nose+rake,black);if(!bus&&!cargo)rod([x*.88,belt,nose+rake],[x*1.055,belt+.14,nose+rake],.022,steel);
   b(.045,.08,cargo?L*.32:L*.91,x,.37,cargo?F+L*.17:0,black);
   if(suv)rod([u*.88,H+.04,nose+rake+.14],[u*.88,H+.04,end-tail-.15],.036,black);
   if(bus||van){
    for(let j=0;j<2;j++)b(.032,.035,end-nose-.26,x*.965,belt+.19+j*.18,(end+nose)/2,steel);
    b(.025,bus?.32:.08,L-.26,x,belt-.35,0,k==='bus'||k==='swift'?cream:k==='private'?M.white:k==='post'?yellow:blue);
    if(k==='post'){b(.04,.81,2.19,x,H-.52,.69,paint);label('INDIA POST',1.95,.51,x+s*.026,H-.52,.69,'#c41b25','#ffdc47',s*Math.PI/2)}
    if(bus)label(k==='swift'?'SWIFT':k==='bus'?'KSRTC':'ANGEL',1.68,.48,x+s*.02,1.22,0,k==='bus'?'#ffdc92':'#1677b4',k==='bus'?'#a22b21':'#ffffff',s*Math.PI/2);
   }
   if(cop){
    for(const [y,m] of [[.93,red],[.87,blue]])b(.022,.055,L*.88,x,y,0,m);
    label('KERALA POLICE',1.21,.34,x+s*.019,.69,.26,'#fff9ec','#152231',s*Math.PI/2);
   }
   const lx=x*face*.77;


   b(.088,.072,.035,lx,front-.24,F-.028,yellow);
   b(.23,.175,.075,x*.764,.76,R,red);b(.18,.043,.08,x*.764,.71,R,M.white);
  }
  const grille=k==='mini'||k==='load'||k==='timber'?yellow:black;
  const arch=jeep||suv||cargo?black:paint;
  for(const w of wheels){
   const {x,z}=w.position;
   const lip=mesh(new T.TorusGeometry(r+.025,.038,5,16,Math.PI),arch,g,Math.sign(x)*(X+.007),r,z);
   lip.rotation.y=Math.PI/2;
  }
  for(const s of sides){
   const z=nose+(jeep?.02:-.016);
   rod([s*X*.47,belt+.078,z],[s*X*.47+.34,belt+.139,z+.009],.014,black);
   if(jeep){


    b(.22,.08,1.37,s*X,.314,0,steel);
    b(.33,.086,.68,s*X*.87,.852,-L*.32,paint);
   }
   if(cargo||bus){

    rod([s*X*.95,belt+.65,nose+.06],[s*(X+.128),belt+.48,nose+.04],.023,steel);
    if(!bus)b(.31,.157,.075,s*X*.706,.65,F-.044,steel);
    if(!bus)b(.245,.119,.08,s*X*.706,.65,F-.059,M.lamp);
    if(cargo){
     b(.22,.116,.86,s*X*.924,.374,F+L*.18,steel);
     b(.044,.044,L*.59,s*(X+.048),.963,L*.173,steel);
     if(k==='timber')for(let j=0;j<7;j++){
      const z=R-.4-j*.727;
      b(.032,.17,.17,s*X,1.27,z,cream).rotation.x=Math.PI/4;
      b(.036,.1,.1,s*X,1.27,z,blue).rotation.x=Math.PI/4;
     }
    }
   }
  }
  if(car||suv){
   b(W*.53,.04,.036,0,front-.068,F-.073,steel);
   b(W*.62,.073,.039,0,.49,F-.058,black);
   oval(0,front-.139,F-.092,.077,.052,.021,steel);
  }
  if(k==='mini'||k==='timber'||k==='load'){
   b(W*.89,.172,.115,0,front-.056,F-.025,yellow);
   b(W*.5,front-.634,.043,0,(front+.29)/2,F-.072,black);
   for(let i=0;i<4;i++)b(W*.48,.02,.032,0,.534+i*(front-.75)/4,F-.102,steel);
  }
  round(W*face,.172,.237,0,.422,F,black,.062);round(W*.94,.14,.197,0,.422,R,black,.048);
  b(W*.52,front-.44,.061,0,(front+.44)/2,F-.012,grille);
  if(suv||k==='load')for(let i=-3;i<=3;i++)round(.053,front-.52,.035,i*W*.065,(front+.44)/2,F-.056,jeep?paint:steel,.016);
  else for(let i=0;i<4;i++)b(W*.5,.025,.035,0,.52+i*(front-.56)/4,F-.053,steel);
  for(const s of sides)label('KL 05 '+(1300+Object.keys(fleet).indexOf(k)*357),.53,.155,0,.475,s*(R+.143),bus||cargo||van?'#ffc728':'#f5f3ec','#141518',s<0?Math.PI:0);
  // Inset radiator and bumper hardware
  if(!jeep){
   const grilleH=bus?.502:van?.274:Math.min(.494,front-.584),cy=.617+grilleH*.5;
   round(W*.562,grilleH+.066,.095,0,cy,F-.074,steel,.04);
   round(W*.53,grilleH,.098,0,cy,F-.085,trim,.041);
   for(let j=1;j<7;j++){
    if(suv||k==='load')round(.047,grilleH*.932,.032,(j-3.5)*W*.073,cy,F-.136,steel,.014);
    else b(W*.49,.014,.019,0,.617+j*grilleH/7,F-.135,k==='bus'?red:steel);
   }
   oval(0,cy,F-.159,.109,.097,.022,chrome);
   oval(0,cy,F-.172,.081,.072,.021,trim);
   rod([-.045,cy+.035,F-.194],[.045,cy+.035,F-.194],.009,steel);
   rod([0,cy+.034,F-.194],[0,cy-.046,F-.194],.009,steel);
   for(const s of sides){
    const lx=s*X*.725;
    if(!bus){
     round(W*.197,.224,.153,lx,.741,F-.031,black,.071);
     round(W*.161,.147,.14,lx,.747,F-.063,lens,.061);
     for(const f of sides)oval(lx+f*.057,.746,F-.128,.055,.053,.019,M.lamp);
     round(.071,.135,.09,s*X*.881,.744,F-.068,amber,.031);
    }
    round(.365,.119,.138,lx,.429,F-.058,trim,.045);
    round(.157,.068,.047,lx,.436,F-.122,lens,.028);
    for(let j=0;j<3;j++)round(.154,.072,.067,s*X*.842,.741+j*.095,R+.03,j===2?amber:j===1?red:lens,.031);
   }
  }else{
   round(W*.626,.693,.128,0,.763,F-.035,paint,.063);
   for(let i=-3;i<=3;i++)round(.053,.523,.062,i*.087,.764,F-.091,trim,.026);
   for(const s of sides){
    const x=s*X*.487;
    oval(x,.919,F-.104,.152,.152,.034,black);
    oval(x,.919,F-.122,.128,.128,.042,chrome);
    oval(x,.919,F-.15,.107,.107,.043,M.lamp);
    oval(x,.656,F-.101,.06,.06,.046,amber);
    round(.232,.113,.164,s*X*.851,.863,F+.201,paint);
    round(.122,.068,.078,s*X*.851,.876,F+.102,amber);
   }
  }
  if(cargo){
   const floor=k==='milk'?1.06:1;
   if(k==='milk'){
    for(const s of sides){
     const x=s*X*.843;
     rod([x,1.053,R+.027],[x,2.329,R+.027],.024,steel);
     for(const y of [1.179,2.194])b(.122,.051,.056,x,y,R+.049,steel);
    }
    b(.023,1.445,.038,0,1.721,R+.014,steel);
    for(let j=0;j<5;j++)b(.57,.014,.03,0,2.251+j*.036,end-.162,black);
   }else{
    for(const x of [-.882,-.52,0,.52,.882]){
     const h=k==='tea'?1.226:k==='load'?.597:k==='timber'?.471:.912;
     b(.061,h,.074,x*X,floor+h*.5,R+.01,k==='truck'?steel:paint);
     b(.101,.071,.057,x*X,1.078,R+.055,trim);
    }
    for(const s of sides)for(let j=0;j<8;j++){
     const z=end+.127+j*L*.088;
     oval(s*(X+.05),1.153,z,.026,.026,.026,chrome);
    }
   }
  }
  if(van||bus){
   b(.038,H-belt-.16,.057,0,(H+belt)/2,R+.044,trim);
   for(let j=0;j<6;j++)b(W*.46,.029,.039,0,.766+j*.065,R+.012,bus?black:paint);
   if(bus){
    for(const x of [.829,1.109])rod([x,.583,R+.124],[x,H+.082,R+.124],.026,steel);
    for(let i=0;i<9;i++)rod([.829,.719+i*.308,R+.124],[1.109,.719+i*.308,R+.124],.021,steel);
   }
   if(k==='post'){
    for(const s of sides){
     round(.435,.491,.052,s*.367,1.516,R+.042,paint,.025);
     for(let j=0;j<3;j++)rod([s*.063,1.357+.059*j,R+.086],[s*.486,1.552+.059*j,R+.086],.019,yellow);
    }
   }
  }
  if(bus||van||cop||k==='tea'){
   const text={private:'ANGEL',swift:'KSRTC SWIFT',bus:'KSRTC   കോട്ടയം',van:'ശരണം അയ്യപ്പാ',post:'INDIA POST',tea:'MUNNAR TEA ESTATE'}[k]||'POLICE';
   label(text,W*.78,bus?.42:.22,0,H-(bus?.34:.21),nose+rake*(1-(bus?.34:.21)/(H-belt))-.107,cop?'#fff5ed':'#171d24',cop?'#e12123':k==='van'?'#ffc728':'#ffffff');
  }
  if(k==="mm540"){mesh(new T.CylinderGeometry(.104,.133,.071,16),trim,g,0,H+.083,nose+.464);mesh(new T.CylinderGeometry(.079,.09,.144,16),red,g,0,H+.178,nose+.464)}else if(cop&&!patrol){b(1,.07,.23,0,H+.046,0,black);for(const s of sides)round(.46,.132,.21,s*.24,H+.137,0,s<0?red:blue)}
  if(bus||van){
   const isPrivate=k==='private';
   for(const s of sides){
    const x=s*(X+.035);
    for(let i=0;i<(bus?9:4);i++){
     const z=frontCab+.32+i*(rearCab-frontCab-.55)/(bus?8:3);
     b(.034,.035,.112,x,.617,z,cream);
     if(bus)rod([x,.785,z],[x,1.039,z],.009,steel);
    }
    if(bus){
     for(const z of [F+1.117,R-1.092]){
      if(s===1||z>0&&k==='bus')continue;
      round(.097,2.383,.864,x,1.596,z,trim,.042);
      for(const dz of [-.195,.195]){
       b(.041,1.17,.033,x+s*.049,2.072,z+dz,steel);
       b(.05,.76,.331,x+s*.052,1.039,z+dz,paint);
      }
      for(let j=0;j<3;j++)b(.088,.032,.795,x+s*.061,.415+.125*j,z,steel);
      rod([x+s*.094,.984,z+.289],[x+s*.094,1.715,z+.289],.019,chrome);
     }
     for(let j=0;j<3;j++)b(.026,.02,L-.221,x,.758+j*.146,0,j===1?cap:steel);
    }
    if(k==='van'){
     rod([s*.898,.893,F-.121],[s*.898,H+.147,F-.121],.014,steel);
     const flag=skin([[[s*.898,H+.12,F-.121],[s*.898,H-.214,F-.121]],[[s*.933,H-.12,F+.32],[s*.933,H-.209,F+.359]]],amber);
     const other=flag.geometry.clone();other.setIndex([...other.index.array].reverse());other.computeVertexNormals();mesh(other,amber,g);
    }
   }
   if(bus){
    for(let i=0;i<10;i++)oval((i-4.5)*.21,H-.056,F+.041,.046,.038,.04,i===0||i===9?amber:cream);
    for(const s of sides){
     round(.565,.348,.121,s*X*.722,.779,F-.057,trim);
     for(const p of isPrivate?[-.109,.109]:[0]){
      oval(s*X*.722+p,.783,F-.13,.112,.112,.037,steel);
      oval(s*X*.722+p,.783,F-.152,.084,.084,.033,M.lamp);
     }
     round(.141,.066,.082,s*X*.868,1.101,F-.044,amber);
     if(isPrivate)for(let j=0;j<4;j++)oval(s*(.739+.1*j),.456+.061*Math.sin(j*2),F-.083,.054,.038,.024,j%2?cream:red);
    }
   }
  }
  if(jeep||suv){
   for(const s of sides){
    const x=s*X;
    if(jeep){
     round(.322,.132,.918,s*X*.863,.853,-L*.32,paint,.058);
     rod([s*.587,.968,F+.118],[s*.587,.981,nose],.017,steel);
     round(.061,.583,.744,x*.987,1.414,end-.359,black);
     for(let j=0;j<4;j++)rod([x*.992,1.11,end-.69+j*.179],[x*.992,H-.116,end-.69+j*.179],.009,steel);
     rod([x*.919,1.06,nose+.077],[x*.919,H-.083,nose+.148],.028,trim);
     b(.043,.149,.123,x,.627,nose+.073,steel);
    }else for(let i=0;i<3;i++){
     const z=-.849+i*.918;
     rod([x,.471,z],[x,1.069,z],.009,trim);
     round(.048,.057,.154,x,1.024,z+.19,trim);
    }
   }
   if(jeep){
    round(W*.895,H-belt-.137,.081,0,(H+belt)/2-.04,end-.023,black,.037);
    mesh(new T.CylinderGeometry(.367,.367,.207,32),trim,g,0,1.153,R+.063).rotation.x=Math.PI/2;
    mesh(new T.CylinderGeometry(.209,.209,.222,24),steel,g,0,1.153,R+.063).rotation.x=Math.PI/2;
    for(let i=0;i<6;i++)oval(.129*Math.sin(i*1.047),1.153+.129*Math.cos(i*1.047),R+.176,.039,.039,.017,trim);
   }
  }
  if(cargo){
   for(const s of sides){
    const x=s*X;
    const z=end-.172;
    rod([x,.686,z],[x,belt-.04,z],.009,trim);
    round(.039,.056,.181,x,belt-.123,z-.125,black);
    for(let j=0;j<2;j++)round(.203,.057,.55,x*.948,.297+.146*j,end-.392,steel,.024);
    round(.408,.403,L*.158,x*.73,.636,.054,steel);
    for(const f of sides)b(.43,.417,.045,x*.73,.636,.054+f*L*.049,black);
    for(const f of [-1,1]){
     const z=L*.32*f+.536;
     b(.301,.334,.043,x*.877,.343,z,trim);
    }
    if(k==='tea')for(let j=0;j<18;j++)rod([x,1.024,end+.165+j*L*.036],[x,2.237,end+.165+j*L*.036],.012,steel);
    if(k==='truck'||k==='mini')for(let j=0;j<7;j++){
     const z=end+.146+j*L*.098;
     rod([x,.984,z],[x,1.941,z-.13],.046,k==='truck'?steel:paint);
    }
   }
  }
  if(k==='van')for(let i=0;i<11;i++){oval((i-5)*.148, .65+Math.abs(i-5)*.085,F-.1,.095,.089,.061,i%3?yellow:red);if(i<6)round(.94,.28,.48,0,H+.14,i*.53-.87,[red,blue,black][i%3])}
  if(cargo){
   const D=R-end-.09,Z=R-D/2,bed=k==='truck'?black:paint;
   b(W,.19,D,0,.91,Z,bed);
   if(k==='milk'){
    round(W,1.48,D,0,1.73,Z,paint);
    for(const s of sides){b(.03,.34,D,s*X,1.21,Z,blue);label('milma   മിൽമ',D*.86,.78,s*(X+.02),1.84,Z,'#fffefa','#0054a3',s*Math.PI/2)}
    b(.77,.26,.3,0,2.33,end,steel);label('milma',1.25,.62,0,1.73,R+.01,'#ffffff','#0054a3',0);
   }else{
    const h=k==='load'?.66:k==='timber'?.51:k==='tea'?1.24:.92;
    for(const s of sides){
     for(let i=0;i<4;i++)b(.08,h*(k==='tea'||k==='load'?.13:.25),D,s*(X-.055),1+h*(i+.5)/4,Z,bed);
     for(let i=0;i<=7;i++)b(.089,h+.1,.082,s*X,1+h/2,Z-D*.49+i*D*.14,bed);
     b(.036,.053,D,s*(X+.049),1.09,Z,yellow);
    }
    for(const z of [R-.05,end+.12])b(W,h,.095,0,1+h/2,z,bed);
    if(k==='timber'){
     for(let j=0;j<3;j++)for(let i=0;i<5-j;i++)rod([(i-2+j*.5)*.44,1.31+j*.39,end+.1],[(i-2+j*.5)*.44,1.31+j*.39,R+.04],.218,wood);
     for(const z of [Z-1.5,Z,Z+1.5])mesh(new T.TorusGeometry(.99,.033,5,12),black,g,0,1.59,z).scale.y=.81;
     label('★   KERALA   ★',2.2,.49,0,H+.13,nose,'#a82016','#ffdb67');
    }else if(k==='load'){
     for(const s of sides)mesh(new T.CylinderGeometry(.34,.34,.91,14),blue,g,s*.4,1.46,Z+.45);
     for(let i=0;i<6;i++)round(1.44,.14,.97,0,1.07+i*.13,Z-.49,wood);
    }else for(let i=0;i<5;i++)for(let j=0;j<9;j++){
     const m=k==='tea'?(j%2?M.leaf:M.leafLight):k==='mini'?M.red:i%2?steel:M.stone;
     mesh(new T.IcosahedronGeometry(1,(i+j)%2),m,g,(i-2)*W*.163+.041*Math.sin(j*77),1+h-.113+.096*Math.sin(i*7+j)+.117*(2-Math.abs(i)),Z+(j-4)*D*.099).scale.set(W*.117,.27+.058*Math.cos(i*11+j),D*.087);
     g.children.at(-1).rotation.set(.14*Math.sin(i+j),.28*Math.cos(j*7),.3*Math.sin(i*13+j));
     if(k==='tea')for(let leaf=0;leaf<3;leaf++)mesh(new T.OctahedronGeometry(.118),leaf===1?M.leafLight:M.leaf,g,(i-2)*W*.163+.081*leaf,1+h+.105+.09*Math.sin(i*7+j)+.125*(2-Math.abs(i)),Z+(j-4)*D*.099).scale.set(.54,1.2,.67);
    }
   }
  }
 }
 if(cabin)furnish(g,cabin);
 // Bake opaque paint into one vertex-coloured batch, preserving lamps and signs.
 g.traverse(o=>{
  if(!o.isMesh||o.material.map||o.material===M.lamp||o.material===cabinLamp)return;
  if(o.material===glass){o.material=glazing;return}
  const geo=o.geometry=o.geometry.clone(),a=new Float32Array(geo.attributes.position.count*3);

  const positions=geo.attributes.position,normal=geo.attributes.normal;
  geo.computeBoundingBox();
  const min=geo.boundingBox.min.y,height=Math.max(.01,geo.boundingBox.max.y-min);
  const c=new T.Color(),sky=new T.Color('#879eac');
  for(let i=0;i<positions.count;i++){
   const v=(positions.getY(i)-min)/height;
   c.copy(o.material.color);
   if(o.material===paint||o.material===wood||o.material===steel){
    const up=normal.getY(i);
    c.multiplyScalar(.81+.19*v+.09*up).lerp(sky,.029*Math.max(0,up));
   }
   c.toArray(a,i*3);
  }
  geo.setAttribute('color',new T.BufferAttribute(a,3));o.material=enamel;
 });
 batch(g,wheels);wheels.forEach(w=>{w.name='axle';batch(w)});
 cache.set(key,{g,r});
 }
 const {g,r}=cache.get(key),visual=g.clone(),root=new T.Group(),wheels=visual.children.filter(w=>w.name==='axle');
 root.add(visual);
 const v={cabin,mesh:root,visual,wheels,lights:[],spec,speed:0,steer:0,radius:W*.57,length:L,kind:k,
 roll(distance,steer=0){for(const w of wheels){w.rotation.order='YXZ';w.rotation.x-=distance/r;if(w.position.z<0)w.rotation.y=steer}}};
 if(cabin)populateCabin(v);
 return v;
}


