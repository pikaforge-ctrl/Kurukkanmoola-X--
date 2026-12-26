export const key=id=>'kx-wardrobe-1-'+id;
export function outfit(id){
 const female=id==='female';
 const defaults={top:'Shirt',bottom:'Pants',color:female?'#973e32':'#275453',trousers:'#283644',border:'Gold',hair:female?'Ponytail':'Short',watch:true,pack:true,earrings:female,shades:false};
 try{return {...defaults,...JSON.parse(localStorage.getItem(key(id)))}}catch{return defaults}
}

export const fields=`<form><h2>Wardrobe</h2>
 <label>Top<select name="top"><option>Shirt</option><option>T-shirt</option><option>Jacket</option></select></label>
 <label>Top colour<input name="color" type="color"></label>
 <label>Bottom<select name="bottom"><option>Pants</option><option>Mundu</option></select></label>
 <label>Pants colour<input name="trousers" type="color"></label>
 <label>Border<select name="border"><option>Gold</option><option>Green</option></select></label>
 <label>Hair<select name="hair"><option>Short</option><option>Waves</option><option>Bun</option><option>Ponytail</option></select></label>
 <div class="pair"><label>Backpack<input name="pack" type="checkbox"></label><label>Watch<input name="watch" type="checkbox"></label><label>Sunglasses<input name="shades" type="checkbox"></label><label>Earrings<input name="earrings" type="checkbox"></label></div>
 <small>Saved on this device. Other players can see your outfit.</small>
 <div class="pair"><button type="button">Cancel</button><button class="primary" type="submit">Wear outfit</button></div></form>`;
