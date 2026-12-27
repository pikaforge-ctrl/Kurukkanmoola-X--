import {layout,supported,bus} from './src/seats.js'
export function publish(players,user,packet){
 const veh=user.vehicle
 if(supported(veh)){
  veh.speed=Math.min(100,Math.abs(Number(packet.vehicle.speed)||0))
  veh.length=bus(veh)?Math.min(14,Math.max(8,Number(packet.vehicle.length)||10)):4
  const ids=layout({...veh,spec:{width:2,id:veh.kind}}).seats.map(s=>s.id)
  veh.occupied=ids.filter(id=>Array.isArray(packet.vehicle.npcs)&&packet.vehicle.npcs.includes(id))
  veh.open=true
 }
 user.ride=null
 const req=packet.ride,driver=players.get(req?.driver),car=driver?.vehicle
 if(!req||veh||!car?.open||driver.id===user.id||Date.now()-driver.last>5000)return
 const prev=players.get(user.id)?.ride
 const continuing=prev?.driver===driver.id&&prev.kind===car.kind
 if(!continuing&&(car.speed>.35||Math.hypot(user.x-car.x,user.z-car.z,user.y-car.y)>car.length/2+3))return
 const allowed=layout({...car,spec:{width:2,id:car.kind}}).seats.map(s=>s.id)
 if(bus(car)||car.kind==='van')allowed.push('aisle')
 const used=new Set(car.occupied)
 for(const p of players.values())if(p.id!==user.id&&p.ride?.driver===driver.id&&Date.now()-p.last<5000)used.add(p.ride.seat)
 const free=id=>allowed.includes(id)&&(id==='aisle'||!used.has(id))
 const seat=free(req.seat)?req.seat:continuing&&free(prev.seat)?prev.seat:allowed.find(free)
 if(!seat)return
 user.ride={driver:driver.id,kind:car.kind,seat}
 user.riding=true
}
