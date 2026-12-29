export const categories=['Motocross','Enduro','ATV','Trials','Rally','4×4','Drift','Drag','Buggy','Circuit']
export const tyres=['MX knobby','Enduro','Mud terrain','Rock crawler','Rally gravel','All terrain','Drift','Drag slick','Baja','Circuit slick','Wet race']
export const brands=['KMX','Malabar Works','Karimala','Kurinji','Vayu','Highrange','Kadal','Agni','Laterite','Vega']
const rows=[
 // Name, length, width, height, axle span, tyre radius, kg, hp, Nm, km/h, layout, paint, geometry profile
 [
 ['KMX Thunder 250',2.13,.81,1.23,1.46,.337,106,42,29,121,'RWD','ee3532',0],
 ['KMX Raptor 450',2.19,.84,1.29,1.50,.345,114,58,50,142,'RWD','2ec07d',1],
 ['KMX Blaze 450R',2.16,.83,1.26,1.48,.341,110,63,53,151,'RWD','f48116',2]],
 [
 ['WildTrail EX300',2.21,.86,1.31,1.51,.342,121,49,41,134,'RWD','d9dc3c',0],
 ['MountainX 350',2.23,.89,1.36,1.54,.34,129,53,44,146,'RWD','2998d0',1],
 ['TerraStorm 500',2.29,.91,1.4,1.57,.352,148,65,57,159,'RWD','ff8542',2]],
 [
 ['MudKing 700',2.18,1.22,1.26,1.36,.325,310,52,66,106,'4WD','e96427',0],
 ['BeastX 850',2.31,1.28,1.35,1.47,.36,366,79,86,129,'4WD','6e9a43',1],
 ['TerraQuad 1000',2.42,1.33,1.39,1.53,.39,405,95,104,143,'4WD','b52442',2]],
 [['BalanceX 250',1.98,.77,1.08,1.33,.32,69,26,31,82,'RWD','f4da43',0],
 ['RockRider 300',2.05,.8,1.13,1.37,.337,74,32,36,93,'RWD','159daa',1]],
 [['Falcon RS',4.03,1.81,1.52,2.52,.328,1190,287,374,207,'FWD','207bc1',0],
 ['Thunder WRX',4.48,1.85,1.48,2.65,.345,1345,341,455,227,'AWD','2361da',1],
 ['Vortex Rally',4.18,1.88,1.56,2.59,.351,1262,318,419,217,'AWD','f5bc29',2],
 ['Storm GT-R',4.61,1.96,1.41,2.76,.348,1460,436,512,256,'AWD','b6c4cd',3]],
 [['Malanad 4X4',3.84,1.87,1.95,2.4,.435,1644,164,361,144,'4WD','597640',0],
 ['Sahyadri Beast',4.86,2.06,2.02,3.04,.476,2165,295,575,176,'4WD','ba3b24',1],
 ['Kattalan Extreme',4.13,2.18,2.16,2.65,.52,2010,336,644,154,'4WD','d2ad54',2],
 ['Churuli MudKing',4.52,2.11,2.09,2.83,.495,2080,358,712,169,'4WD','227969',3]],
 [['Phantom S15',4.43,1.89,1.28,2.55,.316,1210,428,511,246,'RWD','7853cf',0],
 ['Venom RX',4.24,1.93,1.24,2.45,.322,1132,482,493,263,'RWD','d3214b',1],
 ['Shadow E36',4.51,1.84,1.36,2.72,.321,1325,394,469,235,'RWD','374351',2],
 ['NightFury GT',4.68,1.99,1.3,2.8,.34,1430,565,702,281,'RWD','16bcac',3]],
 [['Bullet X',4.79,1.98,1.34,2.94,.366,1280,738,837,308,'RWD','e9c931',0],
 ['Torque Demon',5.04,2.03,1.46,3.09,.391,1610,962,1204,332,'RWD','9b263c',1],
 ['Rapid RS',4.32,1.87,1.27,2.62,.339,1145,652,689,295,'AWD','308adb',2],
 ['Hellstorm V8',5.29,2.13,1.39,3.31,.42,1520,1150,1440,356,'RWD','e44619',3]],
 [['SandViper',3.19,1.84,1.57,2.27,.392,580,144,167,159,'RWD','ffc032',0],
 ['MudSpider',3.42,1.91,1.75,2.41,.435,702,172,218,168,'4WD','a9d437',1],
 ['TrailCrusher',3.68,2.08,1.84,2.58,.458,828,236,319,184,'AWD','db562a',2],
 ['Baja Thunder',4.05,2.19,1.72,2.87,.445,987,372,451,204,'RWD','2487a1',3]],
 [['Apex GT3',4.58,2.01,1.19,2.69,.327,1240,544,615,292,'RWD','ea312d',0],
 ['Velocity R',4.7,2.03,1.12,2.81,.338,1138,603,672,314,'RWD','1da497',1],
 ['Titan Motorsport',4.92,2.12,1.26,2.96,.355,1330,681,773,326,'AWD','4057b0',2],
 ['Inferno GT',4.83,2.09,1.09,2.88,.342,1098,747,802,342,'RWD','fc7327',3]]
]
export const fleet=[]
for(const [cat,models] of rows.entries())for(const [name,length,width,height,wheelbase,r,mass,hp,torque,top,drive,color,shape] of models){
 const index=fleet.length,bike=cat<4&&cat!==2,off=cat<6||cat===8
 const limit=Math.round(Math.max(5300,hp*7121/torque*1.14)/100)*100
 fleet.push({id:'kmx'+String(index+1).padStart(2,'0'),index,name,cat,shape,length,width,height,wheelbase,r,mass,hp,torque,top,max:top/3.6,drive,color:'#'+color,bike,off,limit,
 spring:[92,78,67,61,110,56,131,150,74,185][cat]+shape*4,grip:[.86,.89,.73,.85,1.05,.78,.99,1.22,.84,1.38][cat]+shape*.012,
 aero:[.61,.64,.92,.54,.79,1.39,.66,.57,1.14,.72][cat],brand:brands[cat],travel:([.29,.26,.23,.17,.16,.29,.088,.071,.38,.064][cat]+shape*.005)})
}
export const lookup=Object.fromEntries(fleet.map(s=>[s.id,s]))
const num=(x,min,max,f)=>Number.isFinite(+x)?Math.min(max,Math.max(min,+x)):f
export function tune(s,c={}){
 c=c||{}
 return {paint:/^#[0-9a-f]{6}$/i.test(c.paint)?c.paint:s.color,number:Math.round(num(c.number,1,99,10+s.index)),tyre:Math.round(num(c.tyre,0,10,s.cat)),rim:Math.round(num(c.rim,0,2,0)),livery:Math.round(num(c.livery,0,2,s.shape%3)),spring:num(c.spring,.7,1.3,1),ratio:num(c.ratio,.82,1.2,1),power:num(c.power,1,1.2,1)}
}
export function newState(s){
 return {gear:1,rpm:1150,manual:false,awd:s.drive==='AWD'||s.drive==='4WD',shift:0,slip:0,lateral:0,ax:0,angle:0,heat:65,wear:0,brakes:0,mud:0,damage:0,puncture:false,lights:1,indicator:0,lean:0,shock:0,spin:0,compression:[0,0,0,0],velocity:[0,0,0,0]}
}
export function impact(v,lost,side=1){
 const a=v.machine
 if(lost<4)return
 a.damage=Math.min(1,a.damage+(lost-4)*.009);a.hitSide=side||1;a.hitEnd=v.speed<0?1:-1;a.shock=Math.min(1,lost/20)
 a.puncture ||= lost>32||a.damage>.82
}
export function shift(a,n){a.gear=Math.min(6,Math.max(1,a.gear+n));a.shift=.115}
const ratios=[0,3.54,2.29,1.65,1.28,1.05,.86]
const dry=[.83,.88,.68,.78,1,.81,.94,1.09,.84,1.13,.94],loose=[1.19,1.12,1.16,1.21,.96,1.04,.59,.4,1.09,.54,.72]
export function simulate(v,state,input,dt,power=1){
 const a=v.machine,s=v.spec,c=v.config,layout=s.drive,gearFinal=s.limit*s.r*.10472/(s.max*ratios[6])*c.ratio
 let dx=0,dz=0,n=Math.max(1,Math.ceil(dt*120)),h=dt/n
 const throttle=Number(input.forward)-Number(input.backward),dirt=input.surfaceGrip<.95
 const road=(dirt?loose:dry)[c.tyre]*(input.surfaceGrip||1)*(input.wet?(c.tyre===10?.97:c.tyre===7||c.tyre===9?.56:.78):1)
 a.braking=input.brake||state.speed*throttle<0
 for(let k=0;k<n;k++){
  const u=state.speed,b=Math.abs(u),sign=Math.sign(u),ratio=ratios[a.gear]*gearFinal
  a.shift=Math.max(0,a.shift-h)
  const rpm=Math.max(1050+Math.abs(throttle)*Math.max(0,1-b/6)*s.limit*.27,b*ratio*9.5493/s.r)
  a.rpm+=(Math.min(s.limit*1.03,rpm)-a.rpm)*Math.min(1,h*19)
  if(!a.manual&&!a.shift){if(a.rpm>s.limit*.93&&a.gear<6)shift(a,1);else if(a.gear>1&&a.rpm<s.limit*.54)shift(a,-1)}
  const m=s.mass+(s.cat<4?74:0),boost=c.power*(a.heat>115?.6:1)*(1-a.damage*.52)
  const torque=s.torque*(1-.94*(a.rpm/s.limit-.61)**2)*boost
  let engine=a.shift||a.rpm>s.limit?0:throttle*torque*ratio*.89/(s.r*m)*power
  let grip=s.grip*road*(1-a.wear*.29)*(a.puncture?.45:1)*(1+(s.cat===9?.000083:.000012)*b*b)
  const load=a.awd?1:layout==='FWD'?.66-a.ax*.015:.68+a.ax*.012
  const traction=grip*9.81*Math.max(.35,load)
  a.slip=Math.max(0,Math.abs(engine)/Math.max(.5,traction)-1)
  let force=Math.max(-traction,Math.min(traction,engine))
  const resistance=.61*s.aero*b*b/m+(dirt?.75:.22)+(throttle?0:.65*b/(b+3))
  if(a.braking)force=-sign*Math.min(b/h,grip*(input.fade??1)*(input.brake?7.2:10.1)*(a.brakes>600?.68:1))
  const accel=force-9.81*Math.sin(input.slope||0)
  const f=u+accel*h
  state.speed=Math.sign(f)*Math.min((f<0?9:s.max/c.ratio)*power,Math.max(0,Math.abs(f)-resistance*h))
  a.ax+=((state.speed-u)/h-a.ax)*h*8
  const steer=(Number(input.left)-Number(input.right))*.57/(1+.049*b)+(a.puncture?.025:0)+(a.hitSide||0)*Math.max(0,a.damage-.31)*.058
  state.steer+=(steer-state.steer)*(1-Math.exp(-h*(s.bike?12:7.5)*Math.sqrt(1000/Math.max(600,m))))
  let yaw=Math.tan(state.steer)*u/s.wheelbase,cap=grip*9.81/Math.max(1,b)
  yaw=Math.max(-cap,Math.min(cap,yaw))*(layout==='FWD'?.91:1)
  const drift=input.brake&&b>4&&!s.bike
  const slide=drift?1.18:s.cat===6?.47:.12
  a.lateral+=(Math.max(-.84,Math.min(.84,yaw*b*.044*slide))-a.lateral)*h*(drift?6:3.9)
  state.yaw+=yaw*h*(drift?1.65:1)
  a.lean+=(Math.atan(yaw*u/9.81)-a.lean)*h*6
  const heading=state.yaw-a.lateral
  dx-=Math.sin(heading)*state.speed*h;dz-=Math.cos(heading)*state.speed*h
  a.spin-=state.speed*h/s.r*(1+Math.min(.52,a.slip*.1))*(input.brake?.38:1)
  const pitchTarget=s.bike?(input.lift&&u>3&&throttle>0?.35:input.brake&&u>6?-.17:0):0
  a.balance=(a.balance||0)+(pitchTarget-(a.balance||0))*Math.min(1,h*6.5)
  a.heat+=h*((a.rpm/s.limit)**2*2.35-(a.heat-63)*.024*(1-a.mud*.5))
  a.brakes=Math.max(0,a.brakes+h*((a.braking?b*2:0)-a.brakes*.12))
  a.mud=Math.min(1,Math.max(0,a.mud+h*(dirt?b*.0018:input.wet?-.09:-.001)))
  a.wear=Math.min(1,a.wear+h*b*(.000006+Math.abs(a.lateral)*.0004))
  a.shock=Math.max(0,a.shock-h*3)
 }
 return {dx,dz}
}
