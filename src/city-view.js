// Approach the street-level clip distance gradually, with haze at the far edge.
// The projection remains unchanged in aircraft, on High and outside New City.
function fade(distance,inner,outer){
 const t=Math.max(0,Math.min(1,(outer-distance)/(outer-inner)))
 return t*t*(3-2*t)
}
export function cityFar(p,quality,exempt=false){
 if(exempt||quality==='high')return 16000
 const weight=fade(Math.abs(p.x-2800),170,500)*fade(Math.abs(p.z-850),1080,1380)*fade(p.y,90,110)
 if(!weight)return 16000
 const nearLimit=quality==='low'?520:720
 return Math.round(1/(weight/nearLimit+(1-weight)/16000))
}
export function cityView(camera,fog,p,quality,exempt,storm=false){
 const far=storm&&!exempt?Math.min(cityFar(p,quality,exempt),quality==="low"?365:quality==="medium"?610:960):cityFar(p,quality,exempt)
 if(camera.far!==far){
  camera.far=far
  camera.updateProjectionMatrix()
 }
 if(far<16000)fog.density=Math.max(fog.density,1.65*(1/far-1/16000))
}
