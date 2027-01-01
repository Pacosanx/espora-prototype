 
export const AGAR_RADIUS=4.3;
export const clamp=v=>Math.max(0,Math.min(1,v));
export function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u);}
export {dayAtTime} from '../cultivation-scenario.js';
import {dayAtTime,plateGrowthAtDay,plateDayAtGrowth,plateLag,INOCULUM_LAG} from '../cultivation-scenario.js';
export const colonizationAt=t=>plateGrowthAtDay(dayAtTime(t));
 
 
import {timeAtDay,DAY_SPAN} from '../cultivation-scenario.js';
let vegetativeRate=1;
export const setVegetativeRate=value=>{vegetativeRate=Number.isFinite(value)&&value>=0?value:1;};
export const thermalTime=t=>vegetativeRate===1?t:timeAtDay(1+(dayAtTime(t)-1)*vegetativeRate);
 
export const clockKey=()=>[vegetativeRate,plateLag(),DAY_SPAN].join('|');
export const maturationAt=t=>smooth(2,15,dayAtTime(t));
 
export const primordiaSites=[[.8,.55,22],[1.85,-.8,24],[-1.25,.95,26]];
 
 
export const primordiumBirth=birth=>birth+plateLag()-INOCULUM_LAG['Tejido de carpóforo'].days;
 
export function matPatch(x,y){const waves=.5+.25*Math.sin(x*2.2+Math.sin(y*1.7))+.25*Math.cos(y*2.8-x*.9);return smooth(.20,.85,waves);}
export function localMaturation(t,x,y){const r=Math.hypot(x,y),outward=smooth(.3,AGAR_RADIUS,r),arrival=plateDayAtGrowth(clamp(r/AGAR_RADIUS));return smooth(.5,6,dayAtTime(t)-arrival)*(1-.94*outward)*(.18+.82*matPatch(x,y));}
export const phaseAt=t=>dayAtTime(t)<3?'Establecimiento del inóculo':dayAtTime(t)<9?'Colonización y densificación':dayAtTime(t)<15?'Micelio colonizado · densificación':'Micelio maduro';
