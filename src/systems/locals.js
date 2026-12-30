import {isWater} from '../world-layout.js'
export const locals=[
 ['Leela','Tea plucker','Tea Plantations',-3900,1100,true,'#96445c','Bun','We pick the bud and the two tender leaves. The baskets go to the factory before dusk.'],
 ['Jose','Rubber tapper','Kannadikal Rubber Estate',1194,1750,false,'#596c43','Waves','I collect the latex before the sun warms the trees.'],
 ['Naseema','Birder','Eco Park',2600,2100,true,'#34685e','Ponytail','Listen for the hornbill across the reservoir.'],
 ['Suresh','Dam operator','Kannadikal Dam',1600,2240,false,'#ae6431','Short','You can see the spillway from the road across the dam.'],
 ['Anjali','Botany student','N.S.S. Hindu College',850,-250,true,'#5381a5','Ponytail','My field notebook is full of ferns from Kurinji Falls.'],
 ['Rajan','Chaya master','Padma Cafe',520,180,false,'#f6e5bb','Short','The banana fritters are just out of the oil. Tea with less sugar?'],
 ['Fathima','Hill guide','Churuli View Point',-4400,2850,true,'#963e27','Bun','The fog usually lifts here before the afternoon rain.'],
 ['Venu','Boatman','Contour Backwaters',-1050,-950,false,'#347186','Waves','I take the boat out at first light, before the wind turns.'],
 ['Meera','Photographer','Sunset View Point',800,-1900,true,'#735279','Waves','The water turns copper just before the sun disappears.'],
 ['Balan','Spice trader','Town Center',0,0,false,'#974333','Short','This cardamom came down from the hills this morning.']
]
export function outfit(i){
 const [, , , , , ,color,hair]=locals[i]
 return {color,hair,face:i%6,local:i,top:[2,6,8].includes(i)?'Jacket':'Shirt',bottom:[1,5,7,9].includes(i)?'Mundu':'Trousers',border:i===9?'Gold':'Green',shades:i===7,trousers:['#413833','#344952','#43303c'][i%3]}
}
export function placeLocal(i,field,collision,height){
 const [,,,x,z]=locals[i]
 for(let k=0;k<3200;k++){
  const r=1.6*Math.sqrt(k),a=k*2.39996,X=x+r*Math.cos(a),Z=z+r*Math.sin(a),y=height(X,Z)
  if(!Number.isFinite(y)||isWater(X,Z)||field.clearance(X,Z)<1||collision.circleHits(X,Z,.63))continue
  if(Math.abs(height(X+.6,Z)-y)+Math.abs(height(X,Z+.6)-y)>.36)continue
  return [X,Z,a+Math.PI/2]
 }
}
