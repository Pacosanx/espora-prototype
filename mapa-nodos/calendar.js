import {FIRST_DAY,LAST_DAY,DAY_SPAN,FRUITING_DAY,REFERENCE_DURATIONS} from './cultivation-scenario.js';
 
 
const ADULT_SPAN=REFERENCE_DURATIONS.adult;
export {FIRST_DAY,LAST_DAY,DAY_SPAN,FRUITING_DAY};
 
const minutesSpan=()=>(LAST_DAY-FIRST_DAY)*1440;
const clamp=v=>{const n=Math.max(0,Math.min(1,Number(v)||0));return n<1e-10?0:n>1-1e-10?1:n;};
export const clampTime=clamp;
 
let fruitingRate=1;
export const setFruitingRate=value=>{fruitingRate=Number.isFinite(value)&&value>=0?value:1;};
export const growthAt=time=>clamp(((clamp(time)*(LAST_DAY-FIRST_DAY)-(FRUITING_DAY-FIRST_DAY))*fruitingRate)/ADULT_SPAN);
export const timeAtGrowth=growth=>((FRUITING_DAY-FIRST_DAY)+clamp(growth)*ADULT_SPAN/(fruitingRate||1))/(LAST_DAY-FIRST_DAY);
export function calendarAt(time){
 const minutes=Math.min(minutesSpan(),Math.floor(clamp(time)*minutesSpan()+1e-7)),day=FIRST_DAY+Math.floor(minutes/1440),within=minutes%1440;
 return {day,hour:String(Math.floor(within/60)).padStart(2,'0')+':'+String(within%60).padStart(2,'0')};
}
export function timeAtDate(day,hour='00:00'){
 const [h,m]=hour.split(':').map(Number);
 return clamp(((Math.max(FIRST_DAY,Math.min(LAST_DAY,Number(day)||FIRST_DAY))-FIRST_DAY)*1440+(Number.isFinite(h)?h:0)*60+(Number.isFinite(m)?m:0))/minutesSpan());
}
export const dayLabel=time=>'Día '+String(calendarAt(time).day).padStart(2,'0');
export const dateLabel=time=>dayLabel(time)+' · '+calendarAt(time).hour+' h';
