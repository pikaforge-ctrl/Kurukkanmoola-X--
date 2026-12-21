export const places=[
["Green Valley Villa","ഹരിത ഭവനം"],["Garden Cafe","ചായക്കട"],
["Art Museum","കലാ മ്യൂസിയം"],["Kerala Arts Academy","കലാലയം"],
["St Mary's Basilica","സെന്റ് മേരീസ് ബസിലിക്ക"],["Parish Hall","പാരിഷ് ഹാൾ"],
["Malabar Kitchen","മലബാർ ഭക്ഷണശാല"],["Grand Juma Masjid","ജുമാ മസ്ജിദ്"],
["Mahadeva Temple","മഹാദേവ ക്ഷേത്രം"],["Oottupura","ഊട്ടുപുര"],
["Mittayi Theruvu","മിഠായി തെരുവ്"],["Nila Bakery","ബേക്കറി"],
["Central Market","ചന്ത"],["Textile House","വസ്ത്രാലയം"],
["City Library","വായനശാല"],["Town Hall","നഗരസഭ"],
["Cooperative Bank","സഹകരണ ബാങ്ക്"],["Post Office","തപാൽ ഓഫീസ്"],
["Akshaya Centre","അക്ഷയ കേന്ദ്രം"],["Ration Shop","റേഷൻ കട"],
["Milma Booth","മിൽമ"],["Spice Exchange","സുഗന്ധവ്യഞ്ജനങ്ങൾ"],
["University","സർവകലാശാല"],["Student Canteen","കാന്റീൻ"],
["Medical College","മെഡിക്കൽ കോളേജ്"],["Pharmacy","മരുന്നുകട"],
["Cyber Park","ഐടി പാർക്ക്"],["Conference Hall","സമ്മേളന ഹാൾ"],
["Bus Waiting Hall","യാത്രക്കാരുടെ വിശ്രമകേന്ദ്രം"],["Tea House","ചായക്കട"],
["Boat Club","വള്ളംകളി ക്ലബ്"],["Lake Inn","കായൽ ഭവൻ"]
].map(([name,ml],i)=>({name,ml,i,x:i%2?2850:2750,z:1900-Math.floor(i/2)*140,grand:[4,7,8].includes(i)}))
export const reserved=(x,z)=>Math.abs(x-2800)<88&&z<1950&&z>-410&&places.some(p=>Math.abs(p.x-x)<36&&Math.abs(p.z-z)<40)

export const halls=places.filter(p=>p.grand)
export function local(p,site){
 const dir=site.x<2800?1:-1
 return [dir*(site.z-p.z),dir*(p.x-site.x)]
}
export function atSite(p){
 if(p.x<2710||p.x>2890||p.z< -240||p.z>1940)return
 const row=Math.round((1900-p.z)/140),s=places[row*2+Number(p.x>2800)]
 if(!s)return
 const [a,b]=local(p,s)
 if(Math.abs(a)<(s.grand?21:12)&&b>-(s.grand?21:10)&&b<(s.grand?34:18))return s
}
export function gallery(x,z,y){
 if(x<2728||x>2872||z<1319||z>1361&&z<1459||z>1501&&z<1599||z>1641)return -Infinity
 const s=atSite({x,z})
 if(!s?.grand||s.i===8)return -Infinity
 const [a,b]=local({x,z},s)
 if(a>=-9.36&&a<=-7.12&&b>=-3&&b<10)return 85.08+(b+3)*5.2/13
 if(y>89.7&&a>=-9.36&&a<=9.36&&b>=9.96&&b<=18.65)return 90.28
 return -Infinity
}
