import {cultivationAt,record,clamp} from '../cultivation-scenario.js';
import {growthAt} from '../calendar.js';
 
export function substrateAt(time){
 const t=clamp(time),crop=cultivationAt(t),inoculated=t>=record('bulk-inoculation').time;
 const age=growthAt(t);
 const visualTime=crop.pins ? .8+.2*age : .75*Math.pow(crop.bulk,1/2.2);
 return {time:t,visualTime,age,inoculated,colonization:crop.bulk,phase:crop.bulkPhase,crop};
}
