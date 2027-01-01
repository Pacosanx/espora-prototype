 
 
const DEGREES=5;
 
 
export const DEFAULT_REFERENCE=24;
let reference=DEFAULT_REFERENCE;
 
export function setPlateReference(value){const next=Number.isFinite(value)?value:DEFAULT_REFERENCE;if(next===reference)return false;reference=next;return true;}
 
export const plateBase=ambient=>Number.isFinite(ambient)?ambient:reference;
export const plateCelsius=(heat,ambient)=>plateBase(ambient)+DEGREES*heat;
 
 
export const REFERENCE_HEAT=Object.freeze({span:59,means:Object.freeze([
 0,0,0,0,0,0,0,0,0,0,0,0,0,0,1.4e-05,.00018,.000496,.001865,.008289,.024207,
 .050827,.084379,.122854,.164933,.209663,.254684,.306838,.381483,.416087,.432635,.443373,.451323,.45747,.462175,.465612,.467945,.469397,.470212,.470613,.470786,
 .470856,.470884,.470896,.471199,.472162,.473247,.473808,.474326,.475364,.476495,.477067,.477534,.478532,.479691,.480319,.480608,.480738,.480796,.480821,.480832,
 .480821,.47978,.475981,.468982,.459333,.44798,.43623,.424802,.413745,.402775,.39166,.380252,.368435,.356143,.343391,.330285,.316944,.303487,.2899,.27571,
 .261257,.246975,.233075,.21945,.205963,.192492,.179009,.165577,.152293,.139114,.125604,.112223,.09943,.087438,.076187,.065616,.055687,.04637,.037658,.029564,
 .02213,.015438,.009617,.005012,.002162,.00082,.000322,.000135,5.8e-05,2.5e-05,1.1e-05,5e-06,2e-06,1e-06,0,0,0,0,0,0,
 0
])});
let current=REFERENCE_HEAT;
 
export function setPlateHeat(value){
 const next=value??REFERENCE_HEAT;
 if(!Array.isArray(next.means)&&next!==REFERENCE_HEAT||next.means.length<2||!next.means.every(Number.isFinite)||!(next.span>0))return false;
 if(next.span===current.span&&next.means.length===current.means.length&&next.means.every((v,i)=>v===current.means[i]))return false;
 current=next;return true;
}
export function plateHeatAt(day){
 const {means,span}=current,at=Math.max(0,Math.min(1,(day-1)/span))*(means.length-1),a=Math.floor(at),b=Math.min(means.length-1,a+1);
 return means[a]+(means[b]-means[a])*(at-a);
}
 
export const plateHeatDays=()=>current.means.map((_,i)=>1+i/(current.means.length-1)*current.span);
export const plateSurfaceAt=(day,ambient)=>plateCelsius(plateHeatAt(day),ambient);
