export const goods=[['Milk',32],['Curd',24],['Butter',58],['Paneer',95],['Rice',72],['Atta',52],['Dal',119],['Salt',21],['Chips',20],['Cookies',35],['Tea',85],['Coffee',149],['Apple',28],['Orange',14],['Mango',45],['Melon',65]]
export const types={supermarket:['Supermarket',300000],villa:['House',550000],traditionalHouse:['House',420000],hotel:['Building',900000],shopHouse:['Shop',180000],hut:['Location',80000]}

export function plan(loc){
 const [x,z]=loc.split(',').map(Number),i=Math.abs(x*13+z)%8
 const [name,w,d]=[['Marigold',30,33],['Pearl',35,36],['Palm',40,36],['Slate',42,40],['Garden',45,42],['Teak',48,44],['Clay',52,46],['Heritage',56,50]][i]
 return {i,style:name,sq:w*d,w:w*.3048,d:d*.3048,price:w*d*300}
}
