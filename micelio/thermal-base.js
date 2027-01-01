 
 
 
import {plateBase,plateCelsius} from '/espora-prototype/mapa-nodos/plate-heat.js';
let ambient;
export const thermalBase=()=>plateBase(ambient);
export const thermalCelsius=heat=>plateCelsius(heat,ambient);
export function setThermalAmbient(value){ambient=Number.isFinite(value)?value:undefined;}
export const formatCelsius=value=>value.toFixed(1).replace('.',',')+' °C';
