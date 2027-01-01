 
 
 
 
 
 
import {COMPONENTES,SUSTRATOS,AGENTES_PH,CAPACIDAD_TAMPON,RECETA_NUTRIENTES} from './base-de-datos/componentes.js';
export {RECETA_NUTRIENTES};
export const toNumber=text=>{const match=String(text??'').replace(',','.').match(/-?\d+(?:\.\d+)?/);return match?Number(match[0]):null;};
const round=(value,decimals=1)=>Math.round(value*10**decimals)/10**decimals;
const PH_MIN=2,PH_MAX=12,MAX_SHIFT=3;
const clampPH=value=>Math.max(PH_MIN,Math.min(PH_MAX,value));

 
const present=items=>(items||[]).filter(item=>COMPONENTES[item.name]&&Number(item.gL)>0);
export function recipePercents(items){
 const list=present(items),total=list.reduce((sum,item)=>sum+item.gL,0);
 return {total,items:list.map(item=>({name:item.name,gL:item.gL,percent:total?item.gL/total*100:0}))};
}
 
export function recipePH(items){
 const list=present(items).filter(item=>COMPONENTES[item.name].ph);
 const solutes=list.filter(item=>!['gelificante','solvente'].includes(COMPONENTES[item.name].rol));
 const base=solutes.length?solutes:list.filter(item=>COMPONENTES[item.name].rol==='gelificante');
 const mass=base.reduce((sum,item)=>sum+item.gL,0);
 if(!mass)return null;
 const value=base.reduce((sum,item)=>sum+item.gL*COMPONENTES[item.name].ph.valor,0)/mass;
 return {value,origen:'estimado',base:base.map(item=>item.name)};
}
 
export function recipeCN(items){
 const list=present(items);
 let carbon=0,nitrogen=0;
 for(const item of list){
  const component=COMPONENTES[item.name];
  if(component.rol!=='gelificante')carbon+=item.gL*component.carbono.valor/100;
  nitrogen+=item.gL*component.nitrogeno.valor/100;
 }
 if(!list.length||nitrogen<=0)return carbon>0&&!nitrogen?{carbon,nitrogen:0,ratio:null,origen:'estimado'}:null;
 return {carbon,nitrogen,ratio:carbon/nitrogen,origen:'estimado'};
}
 
export function adjustPH(value,{agent,dose,buffer}={}){
 const info=AGENTES_PH[agent],gL=Number(dose);
 if(!info||!(gL>0)||!Number.isFinite(value))return {value,shift:0,buffer:null};
 const beta=Number(buffer)>0?Number(buffer):CAPACIDAD_TAMPON.valor;
 const shift=Math.max(-MAX_SHIFT,Math.min(MAX_SHIFT,info.signo*(gL/info.masaMolar*info.equivalentes)/beta));
 return {value:clampPH(value+shift),shift,buffer:beta,bufferOrigen:Number(buffer)>0?'medicion':CAPACIDAD_TAMPON.origen};
}
 
 
 
 
export function mediumPH({recipe,substrate,measured,adjustments=[],feed=null}={}){
 const direct=toNumber(measured);
 if(Number.isFinite(direct)&&direct>0&&direct<=14)return {value:direct,origen:'medicion',detalle:'pH medido con pH-metro'};
 let base=null,detalle='';
 const fromRecipe=recipe&&recipePH(recipe);
 if(feed&&Number.isFinite(feed.value)){base=feed.value;detalle=`Hereda el pH del medio conectado${feed.origen==='medicion'?' (medido)':''}`;}
 else if(fromRecipe){base=fromRecipe.value;detalle=`Promedio ponderado de ${fromRecipe.base.join(', ')}`;}
 else if(SUSTRATOS[substrate]?.ph){base=SUSTRATOS[substrate].ph.valor;detalle=`${substrate}: ${SUSTRATOS[substrate].ph.fuente}`;}
 if(base===null)return null;
 let value=base;const steps=[];
 for(const adjustment of adjustments){const result=adjustPH(value,adjustment);if(result.shift){value=result.value;steps.push(`${adjustment.agent} ${result.shift>0?'+':''}${round(result.shift,2)}`);}}
 const origen=feed?.origen==='medicion'&&!steps.length?'medicion':'estimado';
 return {value,origen,detalle:steps.length?`${detalle}; ajuste: ${steps.join(', ')}`:detalle,base};
}
export const formatPH=reading=>reading?round(reading.value,1).toFixed(1).replace('.',','):'—';
export const formatCN=reading=>reading?.ratio?`${Math.round(reading.ratio)}:1`:'—';
export const formatPercent=value=>`${(Math.round(value*100)/100).toFixed(2).replace('.',',')} %`;
export const ORIGEN_TEXTO={medicion:'medición propia',literatura:'literatura',estimado:'estimado'};
