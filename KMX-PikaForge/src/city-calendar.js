export const timetable=[
 [5,7,8,'Vishu'],[7,9,4,'Perunnal'],[9,11,7,'Eid'],[11,14,8,'Onam'],
 [14,17,8,'Pooram'],[17,19,7,'Ramadan'],[19,21,8,'Utsavam'],[21,24,4,'Christmas']
]
export const scheduled=hour=>timetable.find(([start,end])=>hour>=start&&hour<end)
export const crowdCap={low:10,medium:22,high:36}
