import {cabinLayout} from './systems/cabin-layout.js'
export const bus=v=>['swift','private','ksrtc','bus'].includes(v?.kind)
export const supported=v=>bus(v)||['suv','jeep','hatch','taxi','car','sedan','highrange','mm540','bolero','van','truck','mini','load','timber','milk','post','tea','tanker','garbage'].includes(v?.kind)
export const speed=v=>Math.abs(v.ai?.active?v.ai.speed:v.speed||0)
export function layout(v){
 const large=bus(v),half=v.length/2,w=v.spec.width/2
 const c=v.cabin||cabinLayout(v.spec)
 if(c){
  const counts=new Map()
  const seats=c.seats.map((p,i)=>{
   const col=counts.get(p.row)||0
   counts.set(p.row,col+1)
   return {...p,id:(p.row+1)+'ABCD'[col],fixed:v.taken?.has(i)}
  })
  return {large,half,w,seats,rows:counts.size,driver:{...c.driver,id:'Driver'}}
 }
 const rows=large?Math.max(1,Math.floor((v.length-2.25)/1.03)):2
 const seats=[]
 for(let r=0;r<rows;r++){
  const z=large?-half+2+r*1.03:r*.89-.37
  const columns=large?[-w+.27,-.49,.49,w-.27]:r?[-.49,0,.49]:[-.46]
  columns.forEach((x,i)=>seats.push({x,z,row:r,id:(r+1)+'ABCD'[i]}))
 }
 return {large,half,w,seats,rows,driver:{x:large?.65:.46,z:large?-half+.82:-.37,id:'Driver'}}
}
export function boardNPC(v,n){
 if(!supported(v)||n.aboard||n.visiting||n.onShift)return false
 const taken=v.riders??=new Map()
 for(const [id,a] of taken)if(!a.aboard)taken.delete(id)
 if([...taken.values()].includes(n))return false
 const spot=layout(v).seats.find(s=>!s.fixed&&s.id!==v.playerSeat&&!taken.has(s.id)&&!v.guests?.has(s.id))
 if(!spot)return false
 n.seatedIn=v;n.seatNumber=spot.id
 taken.set(spot.id,n)
 return true
}
export function clearExit(v,blocked){
 const {x,z}=v.mesh.position,a=v.mesh.rotation.y
 for(const side of [-1,1])for(const offset of bus(v)?[-v.length*.37,v.length*.32,0]:[0,.75,-.75]){
  const d=(v.spec.width/2+.86)*side
  const X=x+Math.cos(a)*d+Math.sin(a)*offset,Z=z-Math.sin(a)*d+Math.cos(a)*offset
  if(!blocked(X,Z,.32,v))return {x:X,z:Z}
 }
}
