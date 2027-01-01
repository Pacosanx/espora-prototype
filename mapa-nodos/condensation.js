 
 
 
 
 
import {MAGNUS} from './base-de-datos/componentes.js';

export function dewPoint(temperatura,humedad){
 const {a,b,tMin,tMax}=MAGNUS.valor;
 if(!Number.isFinite(temperatura)||!Number.isFinite(humedad)||humedad<=0||humedad>100||temperatura<tMin||temperatura>tMax)return null;
 const g=Math.log(humedad/100)+a*temperatura/(b+temperatura);
 return b*g/(a-g);
}
const grados=v=>`${v.toFixed(1).replace('.',',')} °C`;
export function condensationReading(temperatura,humedad){
 const td=dewPoint(temperatura,humedad);
 if(td===null)return {estado:'sin-ambiente',texto:'Se calcula con la temperatura y la humedad relativa del ambiente (propias o conectadas).',lecturas:null};
 return {estado:'calculada',texto:`Una superficie a menos de ${grados(td)} junta agua (punto de rocío, fórmula de Magnus).`,
  lecturas:{cobertura:'—',rocio:grados(td),diferencial:grados(temperatura-td),fuente:'Magnus (literatura)'}};
}
