import {arcade,rose} from './city-stone.js'
import {buildTowers} from './city-towers.js'
import {places} from './new-plan.js'
import {terrainHeight} from './world-layout.js'
import {rgb} from './kit/batcher.js'

export function buildCity(K,collision){
 for(const {x,z,i,grand} of places){
  const dir=x<2800?1:-1,y=terrainHeight(x,z),w=K.newWriter(x,y,z,dir*Math.PI/2)
  const cream='#fff3db',gold='#e9af42',teal='#157564',wood='#713d25',red='#973721',white='#fffdfa'
  const hit=(a,b,u,v,h)=>collision.add({x:x+dir*b,z:z-dir*a,w:v,d:u,height:h,baseY:y,kind:'building'})
  function box(a,b,c,u,h,v,color=cream,t='wall',solid=false){
   w.box(a,b,c,u,h,v,K.r(t),rgb(color),'px nx py ny pz nz')
   if(solid)hit(a,c,u,v,h)
  }
  function cyl(a,b,c,r,R,h,color,n=12){w.cyl(a,b,c,r,R,h,n,K.r('wall'),rgb(color))}
  if(i===8){buildTowers(K,{i},w,box,cyl,hit);continue}
  const A=grand?16:9,D=grand?19:8,H=grand?11:4.6,temple=i===8,church=i===4,mosque=i===7
  const trim=temple?wood:mosque?teal:church?'#b78647':[teal,red,wood][i%3]
  box(0,-.13,0,2*A+9,.3,2*D+10,'#c6b59b','stone')
  box(0,-.12,D+5+(38-D)/2,6,.29,38-D,'#d8c9ab','stone')
  box(0,.025,0,A*2,.07,D*2,mosque?teal:temple?'#675750':'#e3dacc','stone')
  box(0,H/2,-D,2*A,H,.45,cream,'wall',true)
  box(0,H,0,A*2+1,.35,D*2+1,cream)
  for(const s of [-1,1]){
   box(s*A,H/2,0,.45,H,D*2,cream,'wall',true)
   box(s*(A+2)/2,H/2,D,A-2,H,.5,cream,'wall',true)
   for(let c=-D+3;c<D-1;c+=5){
    box(s*(A-.3),H*.54,c,.18,H*.56,2.6,white,'winA')
    box(s*(A+.3),H*.54,c,.18,H*.56,2.6,white,'winA')
    if(grand){
     const a=s*10
     cyl(a,0,c,.46,.38,H,temple?wood:white)
     hit(a,c,1,1,H)
     for(const b of [.1,H-1,H-.5])cyl(a,b,c,.7,.65,.36,gold)
    }
   }
   for(let a=4;a<A;a+=4)box(s*a,H*.48,D+.28,2,H*.53,.14,white,'winC')
   box(s*2.17,1.9,D+.28,.35,3.8,.55,trim)
  }
  box(0,H-.25,D+.4,A*2+1,.55,1,trim)
  if(!grand)box(0,4,D+.9,grand?11:8,.25,2.7,trim)
  K.sign(w,'city'+i,0,grand?7.65:4.95,grand?D+1.23:D+2.28,grand?10:6,grand?2.5:1.5)
  if(grand){
      buildTowers(K,{i},w,box,cyl,hit)
   // A covered ambulatory with a deep fascia and a clear central procession route.
   const edge=temple?wood:mosque?teal:cream
   for(const s of [-1,1]){
    for(const a of [4,8,12,16]){
     const u=s*a
     cyl(u,0,23,.3,.24,4.6,edge,temple?8:14)
     hit(u,23,.64,.64,4.6)
     for(const b of [.12,.5,4,4.35])cyl(u,b,23,.47,.41,.22,b===.12?'#544834':gold)
    }
    for(const a of [3,7,11,15]){
     box(s*a,7.6,19.4,.33,5.6,.4,edge)
     box(s*a,9.94,19.5,.62,.37,.52,gold)
    }
   }
   box(0,4.65,22,34,.28,3.4,edge)
   box(0,4.86,23.6,34.3,.16,.24,gold)
   if(temple){
    K.shed(w,-17.3,17.3,19,24.3,6.25,4.87,[.85,.63,.5])
    for(let a=-17;a<=17;a+=.55)box(a,4.61,23.85,.19,.27,.86,wood,'woodDark')
    for(let n=0;n<2;n++){
     const width=10.5-n*4.5,b=13.5-n*4.5
     for(let a=-width;a<=width;a+=.7)box(a,14.1+n*6,b+.04,.16,5.6,.22,'#b16a39','woodDark')
     for(const h of [0,1,2])box(0,15.4+n*6+h*.37,b+.2,width*2+.6,.19,.24,gold)
    }
    box(0,27.55,0,9.4,.7,.8,wood)
    box(0,26.7,0,8.6,1.4,1.4,wood)
    for(const s of [-1,1])for(let a=4;a<=12;a+=4){
     box(s*a,7.85,19.48,2.6,3.3,.24,wood,'woodDark')
     for(let j=-1;j<=1;j+=.25)box(s*a+j,7.85,19.68,.09,3.15,.16,'#d18a4a')
    }
   }else{
    arcade(w,K,0,2.38,23,3.82,1.98,.26,rgb(edge))
    for(let bay=-4;bay<4;bay++)if(bay!==-1&&bay!==0)arcade(w,K,bay*4+2,2.82,23,1.8,1.56,.25,rgb(edge))

    if(mosque){
     for(let a=-15;a<=15;a+=1.5){
      cyl(a,11.1,19,.5,.3,.68,cream,8);cyl(a,11.78,19,.32,.02,.58,teal,8)
     }
     for(const a of [-11,11]){
      cyl(a,11,12,3.4,3.4,1.4,white,18)
      domeSmall(a)
     }
     function domeSmall(a){
      for(let j=0;j<7;j++){
       const t=j*Math.PI/14,u=t+Math.PI/14
       cyl(a,12.4+3.4*Math.sin(t),12,3.4*Math.cos(t),3.4*Math.cos(u),3.4*(Math.sin(u)-Math.sin(t)),teal,18)
      }
      cyl(a,15.8,12,.15,0,1.5,gold)
     }
    }else{
     const rect=K.r('wall')
     w.tri([-12,10.9,19.36],[12,10.9,19.36],[0,19,19.36],rect.slice(0,2),[rect[2],rect[1]],rect.slice(2),rgb(cream))
     for(const s of [-1,1]){
      const a=[12*s,10.9,19.42],b=[0,19,19.42],c=[0,19.43,19.42],d=[12*s,11.33,19.42]
      w.quad(...(s===1?[a,d,c,b]:[a,b,c,d]),rect,rgb(trim))
     }
     box(0,20,19.4,.24,3,.25,gold);box(0,20.6,19.4,1.6,.24,.25,gold)
     rose(w,K)
    }
   }
   for(const s of [-1,1])for(let j=0;j<4;j++){
    const b=25+j*2.9
    cyl(18*s,0,b,.096,.07,9.2,trim,8)
    cyl(18*s,9.2,b,.17,.02,.42,gold,8)
    hit(18*s,b,.22,.22,9)
   }

   // Side stair and overlooking gallery. The central aisle stays open underneath.
   for(let k=0;k<26;k++){
    const h=.2*(k+1)
    box(-8.24,h/2+.08,-2.75+k*.5,2.24,h,.5,cream,'stone')
    box(-8.24,h+.08,-2.98+k*.5,2.24,.025,.06,gold)
    if(k%2===0)for(const a of [-9.31,-7.17])cyl(a,h,-2.75+k*.5,.042,.042,1.1,trim,6)
    for(const a of [-9.31,-7.17])box(a,h+1.1,-2.75+k*.5,.11,.15,.53,trim)
   }
   box(0,5.12,14.4,18.8,.32,8.8,trim,'woodDark')
   for(let j=0;j<34;j++)cyl(-6.94+j*.49,5.27,10.12,.05,.05,1.12,trim,6)
   box(1.15,6.4,10.12,16.45,.14,.16,gold)
   for(const a of [-9.32,9.32])box(a,6.32,14.5,.14,.17,9,trim)
   for(const a of [-5,0,5])box(a,5.57,16,3,.58,.6,wood,'woodDark')
   for(const c of [-13,-8,-3,2,7,12,17]){
    box(0,10.55,c,31.8,.48,.45,trim)
    for(const s of [-1,1]){
     box(s*15.54,5.45,c,.58,10.9,.47,trim)
     box(s*16.46,5.45,c,.6,10.9,.68,cream)
     for(const b of [.45,9.96,10.45])box(s*16.47,b,c,.89,.32,.94,trim)
    }
   }
   for(const s of [-1,1])for(const b of [.32,9.95,10.65])box(s*16,b,0,1.08,.24,38.7,trim)
   // Arched entrance with stepped voussoirs.
   for(let j=0;j<22;j++){
    const u=(j+.5)*Math.PI/22
    box(2.35*Math.cos(u),3.6+2.35*Math.sin(u),19.45,.39,.42,.58,j%2?trim:gold)
   }
   for(const c of [-10,0,7]){
    cyl(0,8,c,.04,.04,3,gold,6)
    cyl(0,7.7,c,1.45,.36,.35,gold,16)
    for(let j=0;j<10;j++)cyl(1.15*Math.cos(j*.628),7.6, c+1.15*Math.sin(j*.628),.1,.13,.48,cream,8)
   }

  }
  if(church){
   K.gable(K.newWriter(x,y,z,0),D,A,H,8.2,1,[.81,.72,.68],{gableCol:rgb(cream)})
   const cross=(a,b,c)=>{box(a,b+2,c,.34,4,.34,gold);box(a,b+2.6,c,2.4,.34,.34,gold)}
   for(const s of [-1,1]){

    for(let c=-11;c<15;c+=3){
     box(s*4.4,.47,c,4.5,.85,.65,wood,'woodDark',true)
     box(s*4.4,1,c+.3,4.5,.65,.12,wood)
    }
   }
   // Carved reredos and central aisle
   box(0,4.8,-18.65,14,9.6,.28,wood,'woodDark')
   box(0,4.9,-18.43,6,8,.18,'#6f2134')
   for(const s of [-1,1]){
    for(const a of [3.4,5.4,6.8]){
     cyl(a*s,.2,-18,.23,.18,8.5,cream)
     for(const b of [.25,1,8.35])cyl(a*s,b,-18,.35,.35,.25,gold)
    }
    for(let n=0;n<4;n++){
     const a=(2+n*.35)*s
     cyl(a,1.3,-15,.08,.07,.4+n*.14,white,8)
     cyl(a,1.7+n*.14,-15,.05,0,.16,gold,8)
    }
    box(s*1.37,.087,1,.06,.02,30,gold)
   }
   for(let j=0;j<4;j++)box(0,9.1+j*.24,-18,14-j*2,.16,.78,gold)
   box(0,.08,1,2.64,.02,30,'#8c2639')
   box(0,1.33,-15,7.4,.15,2.35,white)
   for(const a of [-2.8,-1.4,0,1.4,2.8])box(a,.67,-13.96,.12,1.3,.12,gold)

   cross(0,4,-D+1.2);box(0,.65,-15,7,1.3,2,cream,'stone',true)
  }else if(mosque){
   function dome(a,b,c,r){
    for(let j=0;j<10;j++){
     const t=j*Math.PI/20,u=t+Math.PI/20
     cyl(a,b+r*Math.sin(t),c,r*Math.cos(t),r*Math.cos(u),r*(Math.sin(u)-Math.sin(t)),teal,24)
    }
    cyl(a,b+r,c,.22,0,3,gold)
   }
   cyl(0,H,0,11,11,3,cream,24);dome(0,H+3,0,11)

   for(let c=-16;c<18;c+=2)box(0,.07,c,30,.02,.09,gold)
   for(const s of [-1,1]){
    for(let a=3;a<=14;a+=2){
     box(s*a,2.45,-18.64,1.9,4.9,.22,a%4===1?teal:'#194c4d')
     box(s*a,4.96,-18.59,2,.15,.35,gold)
    }
    box(s*2.6,3.8,-18.5,.26,7.6,.4,gold)
   }
   for(let j=0;j<24;j++){
    const t=(j+.5)*Math.PI/24
    box(2.55*Math.cos(t),7.5+2.4*Math.sin(t),-18.5,.4,.38,.42,gold)
   }
   for(const a of [-12,-6,0,6,12])box(a,.083,0,.05,.01,34,'#ac9054')

   box(0,3,-18.6,4,6,.3,teal)
   for(const s of [-1,1])cyl(s*2,0,-18,.24,.24,7,gold)
  }else if(temple){
   for(let n=0;n<3;n++){
    const h=11+n*6
    if(n)box(0,h-3,0,30-n*9,6,36-n*9,wood,'woodDark')
    K.hip(w,16-n*4.5,19-n*4.5,h,.42,2,[1,.75,.6])
   }
   for(let a=-4;a<=4;a+=2)cyl(a,27.9,0,.45,0,1.7,gold)
   for(const a of [-5,5]){
    cyl(a,0,27,.32,.14,a<0?16:6,gold);hit(a,27,.7,.7,16)
    for(let b=1;b<=6;b++)cyl(a,b,27,.24,.85,.24,gold)
   }
   for(const s of [-1,1]){
    for(const a of [2,3,4]){
     cyl(s*a,0,-7,.17,.13,5.8,gold,8)
     for(const b of [.35,1,5.3])cyl(s*a,b,-7,.27,.25,.16,wood)
    }
    for(let j=0;j<6;j++)cyl(s*6,j*.46,-6,.11,.38,.12,gold)
    cyl(s*6,0,-6,.13,.1,2.9,gold)
   }
   K.shed(w,-6,6,-12,-5.8,8.6,5.8,[1,.73,.6])
   for(let a=-6;a<=6;a+=.4)box(a,5.72,-6,.17,.3,.65,wood)

   box(0,3,-12,10,6,9,wood,'woodDark',true)
   box(0,3,-7.4,3,5,.25,gold)
   for(let a=-14;a<=14;a+=2)cyl(a,.1,-5,.12,.23,.6,gold)
  }else{
   if(i%3!==1)K.hip(w,A,D,H,.44,1,[1,.85,.74])
   const seats=[3,5,9,15,22,23,27,28,30].includes(i)
   for(const s of [-1,1]){
    for(let c=-5;c<6;c+=3){
     box(s*5,.46,c,4,.85,1,trim,'woodDark',true)
     if(seats)box(s*5,.33,c+1,3.5,.55,.56,wood,'woodDark',true)
     else for(let j=0;j<4;j++)box(s*5+j-.9,1.13,c,.55,.48,.6,[gold,red,teal,cream][j])
    }
   }
   box(0,2.4,-7.6,7,2,.15,trim)
   K.sign(w,'city'+i,0,2.4,-7.48,6,1.5)
  }
 }
}

