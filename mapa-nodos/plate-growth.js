 
 
 
 
 
 
 
export const PLATE_GROWTH_REFERENCE=Object.freeze({
 source:'https://doi.org/10.5941/MYCO.2015.43.1.14',temperature:24,
 elapsedDays:Object.freeze([0,2,4,6,8]),diametersMm:Object.freeze([10,14,41,66,90]),
 inoculum:'Disco micelial activo de 10 mm',strain:'AG 2042',medium:'PDA'
});
 
 
 
export const INOCULUM_LAG=Object.freeze({
 'Micelio vegetativo':Object.freeze({days:0,origin:'literatura',note:'Referencia de la curva: disco de micelio activo (Hoa & Wang, 2015).',source:'https://doi.org/10.5941/MYCO.2015.43.1.14'}),
  
  
 'Tejido de carpóforo':Object.freeze({days:6,origin:'literatura',note:'Tejido del píleo en PDA a 26 °C: micelio visible desde los 6 días (rango publicado 6–21; se usa el mínimo).',source:'https://doi.org/10.12944/CARJ.13.1.07'}),
 'Esporas':Object.freeze({days:null,origin:null,note:'Sin dato de germinación de esporas en la base: se usa la curva de micelio activo sin retraso.',source:null})
});
export function inoculumLag(type){
 const entry=INOCULUM_LAG[String(type||'').trim()];
 return {type:type||null,days:Number.isFinite(entry?.days)?entry.days:0,known:Number.isFinite(entry?.days),origin:entry?.origin||null,note:entry?.note||(type?`Tipo de inóculo «${type}» sin dato de arranque: se usa la curva de micelio activo sin retraso.`:'Sin tipo de inóculo: se usa la curva de micelio activo sin retraso.'),source:entry?.source||null};
}
export const PLATE_REFERENCE_SPAN=8; 
const REFERENCE_SPAN=PLATE_REFERENCE_SPAN;
 
const DEFAULT_LAG=INOCULUM_LAG['Tejido de carpóforo'].days;
let lag=DEFAULT_LAG;
 
const lagListeners=new Set();
export const onPlateLag=listener=>{lagListeners.add(listener);return()=>lagListeners.delete(listener);};
export const setPlateLag=days=>{const next=Number.isFinite(days)&&days>=0?days:DEFAULT_LAG;if(next===lag)return;lag=next;for(const listener of lagListeners)listener(lag);};
export const plateLag=()=>lag;
 
export const plateColonizedDay=(days=lag)=>1+days+REFERENCE_SPAN;
export const PLATE_COLONIZED_DAY=plateColonizedDay(DEFAULT_LAG);
const days=[1,3,5,7,9],values=[0,.05,.3875,.7,1];
const secants=values.slice(1).map((v,i)=>(v-values[i])/2);
 
const slopes=[0,...secants.slice(1).map((v,i)=>2*secants[i]*v/(secants[i]+v)),0];
 
export function referenceGrowthAtDay(day){
 if(day<=1)return 0;if(day>=9)return 1;
 const i=Math.min(3,Math.floor((day-1)/2)),u=(day-days[i])/2;
 return (2*u*u*u-3*u*u+1)*values[i]+(u*u*u-2*u*u+u)*2*slopes[i]
  +(-2*u*u*u+3*u*u)*values[i+1]+(u*u*u-u*u)*2*slopes[i+1];
}
export const plateGrowthAtDay=day=>referenceGrowthAtDay(day-lag);
export function plateDayAtGrowth(growth){
 if(growth<=0)return 1+lag;if(growth>=1)return 9+lag;
 let low=1,high=9;
 for(let i=0;i<22;i++){const middle=(low+high)/2;if(referenceGrowthAtDay(middle)<growth)low=middle;else high=middle;}
 return (low+high)/2+lag;
}
 
 
export const plateGrowthGLSL=`float esporaPlateGrowth(float day){
 if(day<=1.0)return 0.0;if(day>=9.0)return 1.0;
 ${secants.map((_,i)=>`if(day<=${days[i+1].toFixed(1)}){float u=(day-${days[i].toFixed(1)})/2.0;return (2.0*u*u*u-3.0*u*u+1.0)*${values[i].toFixed(9)}+(u*u*u-2.0*u*u+u)*${(2*slopes[i]).toFixed(9)}+(-2.0*u*u*u+3.0*u*u)*${values[i+1].toFixed(9)}+(u*u*u-u*u)*${(2*slopes[i+1]).toFixed(9)};}`).join('\n')}
 return 1.0;
}`;
