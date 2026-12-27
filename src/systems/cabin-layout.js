const busKinds=['bus','swift','private'];
const trucks=['load','mini','tea','timber','milk','truck','tanker','garbage'];
const jeeps=['jeep','mm540','highrange'];
const compact=['taxi','hatch'];
const sides=[-1,1];
const layouts=new Map();
export function cabinLayout(spec){
 const {id:k,width:w,length:l}=spec;
 const key=k+"-"+w+"-"+l;
 if(layouts.has(key))return layouts.get(key);
 const bus=busKinds.includes(k),van=k==='van',post=k==='post',truck=trucks.includes(k),jeep=jeeps.includes(k);
 if(!bus&&!truck&&!van&&!post&&!jeep&&!compact.includes(k)&&!['bolero','suv'].includes(k))return null;
 const front=-l/2, rear=l/2, small=compact.includes(k);
 const floor=bus?.96:truck?(l>6?.85:.653):van?.624:post?.52:small?.335:.525;
 const ceiling=bus?3.01:van?2.27:post?1.85:truck?(l>6?2.49:1.93):jeep?1.79:small?1.407:1.675;
 const hipY=floor+(small?.285:bus?.492:.392);
 const z=bus?front+1.135:truck?front+(k==='load'?1.19:k==='timber'?1.82:l>6?1.29:1.03):van||post?front+1.27:jeep?-.039:-.203;
 const x=w*(bus?.287:.245);
 const end=truck?front+l*.346-.085:post?z+.41:rear-.175;
 const driver={x,z,y:hipY,driver:true},seats=[];
 const add=(x,z,row)=>seats.push({x,z,y:hipY,row});
 if(bus){
  const rows=k==='private'?8:9;
  for(let j=0;j<rows;j++){
   const p=front+2.61+j*(l-3.5)/(rows-1);
   for(const s of sides){
    if(k==='private'&&s<0&&j===rows-1)continue;
    add(s*.493,p,j);add(s*.946,p,j);
   }
  }
 }else{
  add(-x,z,0);
  const rows=truck||post?0:van?3:k==='suv'||k==='bolero'?2:1;
  for(let j=1;j<=rows;j++)for(const s of (small||jeep||k==='suv'||k==='bolero')?[-1,0,1]:sides)add(s*x,z+j*(van?.99:small?.846:.898),j);
 }
 const layout={k,bus,van,truck,jeep,small,w,l,front,end,floor,ceiling,driver,seats,
   walk:bus||van,minZ:bus?front+1.91:van?z+.35:z+.51,maxZ:end-.332,eye:bus?2.537:2.04};
 layouts.set(key,layout);return layout;
}

