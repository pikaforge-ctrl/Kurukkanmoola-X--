import {arcade} from './city-stone.js'
import {rgb} from './kit/batcher.js'
import {halls} from './new-plan.js'
export const towers=[]
for(const site of halls){
 const church=site.i===4,mosque=site.i===7
 for(const a of site.i===8?[22]:[-22,22])for(const b of mosque?[-18,18]:church?[18]:[0]){
  const d=site.x<2800?1:-1
  towers.push({site,a,b,x:site.x+d*b,z:site.z-d*a,
    label:church?'Bell tower':mosque?'Minaret':'Temple watchtower',
    floors:mosque?[0,5,10,15,20,25]:church?[0,5,10,15,20]:[0,5,10,15]})
 }
}
export function towerAt(p){
 if(p.x<2725||p.x>2875||p.z<1310||p.z>1650)return
 return towers.find(t=>Math.abs(p.x-t.x)<2.82&&Math.abs(p.z-t.z)<2.82)
}
export function deck(p){
 const t=towerAt(p)
 return t?85.09+t.floors[Math.min(t.floors.length-1,Math.max(0,Math.round((p.y-85)/5)))]:-Infinity
}
export function towerWall(p,x,z){
 const t=towerAt(p)
 if(!t||p.y<88)return false
 return Math.abs(x-t.x)>2.33||Math.abs(z-t.z)>2.33
}
export function buildTowers(K,site,w,box,cyl,hit){
 for(const t of towers)if(t.site.i===site.i){
  const {a,b,floors}=t,top=floors.at(-1)+5,wood=site.i===8,church=site.i===4
  const accent=wood?'#74321a':church?'#a77d42':'#166054',stone=wood?'#975636':'#fcf4e2',gold='#e5b350'
  for(const h of floors){
   box(a,h-.08,b,5.9,.32,5.9,stone,wood?'woodDark':'stone')
   box(a,h-.25,b,6.05,.1,6.05,accent)
   for(const s of [-1,1]){
    for(const r of [-1,1]){
     const u=a+s*2.53,v=b+r*2.53
     box(u,h+2.5,v,.59,5,.59,stone,wood?'woodDark':'wall')
     if(!h)hit(u,v,.6,.6,top)
     for(const k of [.28,4.14,4.5])box(u,h+k,v,.78,.19,.78,accent)
    }
    box(a,h+4.54,b+2.55*s,5.3,.8,.42,stone)
    box(a+2.55*s,h+4.54,b,.42,.8,5.3,stone)
    if(h){
     box(a,h+.54,b+s*2.58,5.25,.9,.24,stone)
     box(a+s*2.58,h+.54,b,.24,.9,5.25,stone)
     box(a,h+1.04,b+s*2.58,5.34,.12,.36,accent)
     box(a+s*2.58,h+1.04,b,.36,.12,5.34,accent)
    }
    arcade(w,K,a,h+2.74,b+s*2.55,2.05,1.39,.24,rgb(wood?accent:stone),0,s)
    arcade(w,K,a+s*2.55,h+2.74,b,2.05,1.39,.24,rgb(wood?accent:stone),1,s)
    for(const r of [-1,1]){
     box(a+2.18*r,h+1.55,b+s*2.55,.32,2.9,.42,stone)
     box(a+s*2.55,h+1.55,b+2.18*r,.42,2.9,.32,stone)
    }
   }
   box(a-2.1,h+1.3,b-2.48,.36,.55,.22,accent)
   for(let j=0;j<3;j++)box(a-2.1,h+1.15+j*.15,b-2.35,.09,.09,.04,gold)
  }
  box(a,top,b,6.2,.42,6.2,accent)
  if(church){
   cyl(a,top,b,4.1,.12,9,'#344a56',8)
   box(a,top+10,b,.24,3,.24,gold);box(a,top+10.5,b,1.9,.24,.24,gold)
   cyl(a,top-1.9,b,.72,.35,1.46,gold)
   cyl(a,top-2,b,.86,.72,.16,gold)
   cyl(a,top-2.22,b,.14,.14,.33,gold)
  }else if(wood){
   for(const h of [top,top+2.4]){
    const u=K.newWriter(t.x,85,t.z,0)
    K.hip(u,h===top?3.1:2.1,h===top?3.1:2.1,h,.78,.7,[.9,.67,.5])
    if(h===top)box(a,h+1,b,4.1,2.5,4.1,accent,'woodDark')
   }
   cyl(a,top+4.5,b,.32,.01,1.55,gold)
  }else{
   for(let j=0;j<9;j++){
    const p=j*Math.PI/18,q=p+Math.PI/18
    cyl(a,top+3*Math.sin(p),b,3*Math.cos(p),3*Math.cos(q),3*(Math.sin(q)-Math.sin(p)),accent,20)
   }
   cyl(a,top+3,b,.22,.01,2.7,gold)
  }
 }
}

