 
 
 
export const MEDIDAS_SETA=Object.freeze({
 sombrero:[0,.8,2.1,3.6,5.2,7.2,10.3,15,21.6,30.1,39.9,50.1,59.8,68.2,74.9,79.8,82.7,84,84.2,84.2,84.2],
 pie:[0,.2,.8,1.9,3.5,5.7,8.1,10.7,13.2,15.4,17.2,18.5,19.1,19.4,19.4,19.4,19.4,19.4,19.4,19.4,19.4]
});
export function medidaSeta(cual,crecimiento){
 const datos=MEDIDAS_SETA[cual],x=Math.max(0,Math.min(1,Number(crecimiento)||0))*(datos.length-1),i=Math.min(datos.length-2,Math.floor(x));
 return datos[i]+(datos[i+1]-datos[i])*(x-i);
}
