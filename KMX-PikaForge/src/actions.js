export const actions=['Dodge','Aim','Reload','Fold mundu','Drink tea','Handshake','Wave','Dance','Sit','Sleep','Eat','Phone call','Laugh','Cry','Anger','Fear']
export function pose(p,name,t){
 const {visual:b,arms:a,legs:l,knees:k,elbows:e,wrap}=p
 const w=Math.min(1,t*5),pulse=Math.sin(t*8),sway=Math.sin(t*4)
 const arm=(i,x,y,z=0)=>{a[i].rotation.x+=x*w;e[i].rotation.x+=y*w;a[i].rotation.z+=z*w}
 const bend=d=>{b.position.y-=d*.45;for(let i=0;i<2;i++){l[i].rotation.x+=d;k[i].rotation.x-=1.6*d}}
 switch(name){
 case 'Jump':bend(.48);b.position.y+=.2;arm(0,.7,.3);arm(1,-.5,.4);break
 case 'Crouch':bend(1);b.rotation.x-=.21;break
 case 'Dodge':bend(.85*w);b.rotation.z=.56*w;arm(0,.7,1);break
 case 'Aim':arm(0,1.68,0,.15);arm(1,1.42,.4,-.28);break
 case 'Reload':arm(0,1,1);arm(1,.65+.35*sway,1.35,-.45);break
 case 'Fold mundu':b.rotation.x=-.42*w;arm(0,.65,.7*w);arm(1,.65,.7*w);if(wrap){wrap.scale.y=1-.42*w;wrap.position.y=.4*w}break
 case 'Drink tea':case 'Eat':arm(1,.74+.18*sway,2.04,-.23);break
 case 'Handshake':arm(1,1.22+.14*pulse,.45);break
 case 'Wave':arm(1,1.85,.95,.65+.32*pulse);break
 case 'Dance':b.rotation.z=.18*sway;b.position.y+=.1*Math.abs(pulse);arm(0,2+sway,.65,-.5);arm(1,2-sway,.65,.5);break
 case 'Sit':bend(1.52*w);k.forEach(o=>o.rotation.x=-1.52*w);break
 case 'Sleep':b.rotation.x=1.56*w;b.position.y+=.2*w;break
 case 'Phone call':arm(1,.45,2.5,.14);break
 case 'Laugh':b.rotation.x=.2+.12*pulse;arm(0,.5,1.5,.4);break
 case 'Cry':b.rotation.x=-.25+.04*pulse;arm(0,.85,2.1,.25);arm(1,.85,2.1,-.25);break
 case 'Anger':b.rotation.x=-.16;arm(0,.6,1.66,-.4);arm(1,.8+.3*pulse,1.6,.4);break
 case 'Fear':b.rotation.z=.05*Math.sin(24*t);arm(0,1.35,1,-.4);arm(1,1.35,1,.4);break
 case 'Enter':case 'Exit':bend(.8*w);b.rotation.z=.32*w;arm(1,1.25,.3)
 }
}
