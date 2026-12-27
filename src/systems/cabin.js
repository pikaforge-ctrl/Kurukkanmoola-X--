import * as T from 'three';
import {box,beam,mesh,mat,materials as M,sign} from '../materials.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export {cabinLayout} from './cabin-layout.js';
const sides=[-1,1];
const metal=mat('#a7b4b7',.31,.52),gold=mat('#eeb032'),dark=mat('#23262a'),ink=mat('#121a21'),paper=mat('#eee8d5');
const muted=mat('#56656b'),red=mat('#ca2a29'),rubber=mat('#303438'),mint=mat('#a3cec1');
const lamp=new T.MeshStandardMaterial({color:0xfff5da,emissive:0xffedbd,emissiveIntensity:.7});
export function furnish(g,c){
 const {k,bus,van,truck,jeep,small,w,l,front,end,floor,ceiling,driver:d,seats}=c;
 const priv=k==='private',X=w/2,roof=ceiling-.018;
 const rail=priv?metal:gold,frame=priv?ink:gold;
 const cloth=mat(priv?'#204e86':bus?'#4c6376':small?'#48474a':'#444b50');
 const back=mat(priv?'#aeb6bc':bus?'#65778a':'#343941');
 const b=(...args)=>box(g,...args),bar=(...args)=>beam(g,...args);
 const round=(x,y,z,W,H,D,m,r=.045)=>mesh(new RoundedBoxGeometry(W,H,D,1,r),m,g,x,y,z);
 const label=(t,x,y,z,W,H,bg='#202832',fg='#fff1cf')=>sign(g,t,W,H,x,y,z,bg,fg);
 const ring=(x,y,z,r,t,m)=>mesh(new T.TorusGeometry(r,t,6,22),m,g,x,y,z);
 const start=bus?front+.173:d.z-(truck?.65:van?.858:.737);
 const span=end-start,mid=(start+end)/2;
 b(w*.925,.077,span,0,floor-.041,mid,rubber);
 const panelTop=bus?1.626:truck?(l>6?1.526:1.18):van||k==='post'?1.099:small?.875:1.045;
 for(const s of sides){
  b(.046,panelTop-floor,span,s*(X-.077),(panelTop+floor)/2,mid,bus?muted:dark);
  b(.068,.046,span,s*(X-.09),panelTop,mid,metal);
  if(!bus)for(const p of [d.z,...seats.filter(a=>a.x>0).map(a=>a.z)]){
   b(.083,.075,.38,s*(X-.131),panelTop-.151,p-.083,ink);
   b(.021,.036,.124,s*(X-.175),panelTop-.124,p-.157,metal);
  }
 }
 b(w*.885,panelTop-floor,.054,0,(panelTop+floor)/2,end,muted);
 // Right-hand driving position, instrument binnacle and engine cover.
 const dy=d.y+(bus?.221:small?.183:.214),dz=d.z-(bus?.692:truck?.533:.613);
 round(0,dy-.134,dz,w*.878,.258,.33,dark,.074);
 round(d.x,dy,dz+.014,.506,.18,.249,ink);
 for(const dx of [-.109,.109]){
  const v=d.x+dx;
  ring(v,dy+.012,dz+.145,.067,.008,metal);
  bar([v,dy,dz+.149],[v+dx*.32,dy+.04,dz+.149],.006,red);
  for(let j=0;j<7;j++)b(.009,.011,.011,v+.051*Math.sin(j*.7-2.1),dy+.05*Math.cos(j*.7-2.1),dz+.149,paper);
 }
 const wheelZ=d.z-.412,wheelY=d.y+(bus?.34:.292),rad=bus?.232:.171;
 bar([d.x,dy-.103,dz],[d.x,wheelY,wheelZ],.036,ink);
 ring(d.x,wheelY,wheelZ,rad,.019,ink).rotation.x=bus?-.89:-.52;
 for(const s of sides)bar([d.x,wheelY,wheelZ],[d.x+s*rad,wheelY,wheelZ],.017,ink);
 round(d.x,wheelY,wheelZ,.126,.078,.065,muted);
 for(let i=0;i<5;i++)b(.034,.027,.026,-.107+i*.053,dy-.076,dz+.172,i===1?red:metal);
 round(0,floor+(bus?.286:.121),d.z,.39,bus?.543:.244,bus?1.231:.74,dark);
 bar([.088,floor+.19,d.z],[.104,d.y+.146,d.z-.115],.017,metal);
 round(.104,d.y+.156,d.z-.115,.077,.08,.077,ink);
 if(bus){
  for(let j=0;j<10;j++)b(.35,.017,.052,0,floor+.557,d.z+.542-j*.115,muted);
  b(.353,.122,.316,0,floor+.624,d.z-.157,ink);
  b(.252,.022,.167,0,floor+.694,d.z-.16,metal);
 }
 if(!jeep){
  const mz=bus?front+.38:van||truck||k==='post'?d.z-.404:d.z+.011;
  b(.028,.143,.026,0,roof-.025,mz,ink);
  round(0,roof-.109,mz,.312,.108,.034,ink,.014);
  b(.284,.078,.012,0,roof-.109,mz+.02,metal);
 }
 function seat(p){
  const {x,y,z}=p,bench=bus&&!p.driver,W=bench?.441:van?.464:p.row>0?.421:.483,H=bench?.668:small?.44:.513;
  b(W*.7,y-floor-.07,.249,x,(floor+y-.07)/2,z,ink);
  round(x,y-.074,z-.088,W,.121,.438,cloth,.043);
  const pad=round(x,y+H*.46,z+.153,W,H,.103,cloth,.042);pad.rotation.x=.084;
  if(!bench){
   b(W*.85,H*.82,.058,x,y+H*.456,z+.207,back).rotation.x=.084;
   for(const s of sides)b(.016,.122,.014,x+s*.085,y+H,z+.181,metal);
   round(x,y+H+.057,z+.192,.281,.156,.101,jeep?dark:cloth);
  }else{
   b(W-.052,H-.083,.044,x,y+H*.46,z+.219,back).rotation.x=.084;
   if(priv){
    round(x,y+H-.068,z+.166,W-.012,.168,.161,mint,.031);
    b(.262,.077,.05,x,y+H-.172,z+.239,ink);
    for(const s of sides){
     b(.053,.539,.018,x+.179*s,y+.252,z+.249,cloth).rotation.x=.084;
     for(let j=0;j<6;j++)b(.029,.038,.026,x+s*.18,y+.047+j*.075,z+.245+j*.006,j%2===0?red:gold).rotation.z=.56;
    }
    b(.178,.033,.056,x,y+H-.172,z+.241,back);
    for(let j=0;j<5;j++)for(const s of sides){
     b(.025,.054,.024,x+s*.18,y+.048+j*.096,z+.093+j*.008,j%2?red:gold).rotation.z=.52;
    }
   }
  }
 }
 seat(d);seats.forEach(seat);
 if(!bus)return;
 b(w*.91,.033,span,0,roof,mid,priv?paper:metal);
 for(const s of sides){
  b(.221,.053,span,s*(X-.163),roof-.047,mid,priv?paper:metal).rotation.z=-s*.48;
  b(.156,.041,span,s*(X-.082),roof-.132,mid,priv?paper:metal).rotation.z=-s*1.06;
  bar([s*.435,roof-.026,start],[s*.435,roof-.026,end],.009,metal);
  for(let j=0;j<12;j++)b(.031,.035,.024,s*.435,roof-.043,start+j*span/12,dark);
 }
 b(.481,.014,span,0,floor+.005,mid,muted);
 for(let j=0;j<span/.209;j++)b(.44,.006,.014,0,floor+.014,start+j*.209,metal);
 const first=front+1.95,last=end-.079;
 for(const s of sides){
  const railX=s*.318;
  for(const x of [.27,.58])bar([s*x,roof-.155,first],[s*x,roof-.155,last],.022,rail);
  for(let i=0;i<5;i++)bar([s*(.796+i*.079),roof-.293,first],[s*(.796+i*.079),roof-.293,last],.013,metal);
  bar([s*.796,roof-.189,first],[s*.796,roof-.189,last],.016,rail);
  for(let j=0;j<6;j++){
   const z=first+(last-first)*j/5;
   bar([s*.797,roof-.29,z],[s*1.15,roof-.29,z],.019,metal);
   bar([s*.797,roof-.29,z],[s*.797,roof,z],.017,metal);
   bar([railX,roof,z],[s*.27,roof-.156,z],.018,rail);
   if(j%2===0)bar([railX,floor,z],[railX,roof-.125,z],.021,rail);
   if(priv){
    bar([s*.27,roof-.162,z+.122],[s*.27,roof-.281,z+.122],.013,dark);
    ring(s*.27,roof-.35,z+.122,.066,.012,gold);
   }
  }
  for(const p of seats.filter(p=>Math.abs(p.x)<.6&&p.x*s>0)){
   const z=p.z+.254,y=p.y;
   for(const x of [.28,1.156])bar([s*x,floor,z],[s*x,y+.68,z],.016,frame);
   bar([s*.28,y+.68,z],[s*1.156,y+.68,z],.017,frame);
   b(.067,.052,.35,s*.288,y+.165,p.z-.014,ink);
   bar([s*.288,y,p.z-.084],[s*.288,y+.155,p.z-.084],.014,metal);
  }
  for(const j of [1,4]){
   const z=first+j*1.18;
   round(s*.977,roof-.192,z,.287,.188,.556,j===1?dark:cloth);
   b(.299,.198,.048,s*.977,roof-.19,z,metal);
  }
 }
 for(let i=0;i<7;i++){
  const z=first+i*(last-first)/6;
  b(w*.892,.034,.034,0,roof-.026,z,metal);
  if(i%2===0)b(.138,.047,.431,0,roof-.048,z,lamp);
 }
 bar([.289,1.947,first],[X-.113,1.947,first],.022,metal);
 bar([.289,floor,first],[.289,roof,first],.025,metal);
 round(.729,1.381,first,.886,.794,.058,muted);
 for(let j=0;j<10;j++)b(.799,.009,.013,.729,1.044+.071*j,first+.032,metal);
 b(w*.877,.238,.067,0,roof-.135,front+.309,priv?dark:muted);
 label(priv?'ANGEL   •   PALA':k==='swift'?'KSRTC   SWIFT':'KSRTC   •   KOTTAYAM',-.522,roof-.15,front+.35,.874,.193);
 if(priv){
  // Decorated header, first-aid cabinet and route card behind the driver.
  for(let j=0;j<43;j++){
   const t=j/42,x=-1.073+2.146*t,y=roof-.233-.119*Math.sin(t*Math.PI*3)**2;
   mesh(new T.IcosahedronGeometry(.056,0),[gold,red,M.leaf,red,paper][j%5],g,x,y,front+.409);
  }
  b(.404,.279,.103,.809,roof-.201,first,paper);
  b(.051,.181,.014,.809,roof-.201,first+.06,red);b(.171,.05,.014,.809,roof-.201,first+.06,red);
  label('KOTTAYAM\nPALA',.799,2.394,first+.074,.465,.418,'#ffebb0','#77331c');
  b(.207,.209,.028,.149,roof-.199,first-.024,paper);ring(.149,roof-.199,first,.117,.016,metal);
  bar([.149,roof-.199,first],[.149,roof-.121,first],.007,dark);
  bar([.149,roof-.199,first],[.205,roof-.224,first],.007,dark);
  for(const s of sides)b(.061,.096,last-first,s*1.136,roof-.438,(first+last)/2,red);
 }
}
export {lamp as cabinLamp};

