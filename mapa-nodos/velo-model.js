 
 
 
 
import {fruitingFactor,modelFromFields,parseCurve,curveRatio} from './thermal-model.js';
import {morfologia,morphologyProfile} from './morfologia.js';
import {VELO_DE_NOVIA} from './base-de-datos/componentes.js';

export const HORAS=24;
const HUEVO=VELO_DE_NOVIA.horasHuevo.valor,DESPLIEGUE=VELO_DE_NOVIA.horasDespliegue.valor;
const EMERGENCIA=.25,DESPLEGADO=.97;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 
const desarrolloEn=h=>h<=HUEVO?clamp(h/HUEVO)*EMERGENCIA:clamp(EMERGENCIA+(h-HUEVO)/DESPLIEGUE*(1-EMERGENCIA));
const horasHasta=g=>g<=EMERGENCIA?g/EMERGENCIA*HUEVO:HUEVO+(g-EMERGENCIA)/(1-EMERGENCIA)*DESPLIEGUE;

export const horaDe=t=>t*HORAS;
export function etiquetaHora(t){
  const minutos=Math.round(clamp(t)*HORAS*60);
  return `${Math.floor(minutos/60)} h ${String(minutos%60).padStart(2,'0')}`;
}
 
export const desarrollo=(t,velocidad=1,retraso=0)=>desarrolloEn(clamp(t)*HORAS*velocidad-retraso);
 
export function instanteDe(g,velocidad=1,retraso=0){
  if(g<=0)return 0;
  if(!(velocidad>0))return null;
  const t=(horasHasta(g)+retraso)/velocidad/HORAS;
  return t<=1+1e-9?Math.min(1,t):null;
}

export const ETAPAS=[
  {id:'huevo',label:'Huevo',desde:0,hito:'Huevo maduro'},
  {id:'apertura',label:'Apertura de la volva',desde:.08,hito:'Apertura de la volva'},
  {id:'emergencia',label:'Emergencia del pie',desde:EMERGENCIA,hito:'Emergencia del pie'},
  {id:'despliegue',label:'Despliegue del velo',desde:.5,hito:'Comienza a caer el velo'},
  {id:'desplegado',label:'Velo desplegado',desde:DESPLEGADO,hito:'Velo desplegado'}
];
 
export const etapaEn=g=>[...ETAPAS].reverse().find(e=>g>=e.desde-1e-9);
export const hitos=(velocidad,retraso=0)=>ETAPAS.map(e=>({...e,time:instanteDe(e.desde,velocidad,retraso)})).filter(e=>e.time!==null);

const suave=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
 
export const aperturaVolva=g=>suave(.07,.28,g);
export const despliegueVelo=g=>suave(.08,.96,g);

const V={humedad:parseCurve(VELO_DE_NOVIA.curvaHumedadVelo.valor),temperatura:parseCurve(VELO_DE_NOVIA.curvaTemperaturaVelo.valor)};
const conocido=v=>v!==undefined&&v!==null&&Number.isFinite(Number(v));
 
 
export function respuestaVelo(ambiente={},fields={}){
  const leidos=Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,{value}]));
  const modelo=modelFromFields(leidos).fruiting,perfil=morphologyProfile(leidos);
  const velocidad=fruitingFactor(Object.fromEntries(Object.entries(ambiente).filter(([,v])=>conocido(v)).map(([k,value])=>[k,{value}])),modelo);
  const actual=morfologia(ambiente,perfil).ratios,base=morfologia(perfil.reference,perfil).ratios;
  const ancho=(conocido(ambiente.humidity)?curveRatio(V.humedad,ambiente.humidity,modelo.humidity):1)*(conocido(ambiente.temperature)?curveRatio(V.temperatura,ambiente.temperature,modelo.reference):1);
  const razon=nombre=>clamp(actual[nombre]/base[nombre],.5,1.6);
  return {velocidad,pie:razon('stipeLength'),sombrero:razon('capDiameter'),velo:clamp(ancho,.3,1.3)};
}

 
export function respuestaEn(g,{pie=1,sombrero=1,velo=1}={}){const u=suave(.15,.55,g),k=v=>1+(v-1)*u;return {pie:k(pie),sombrero:k(sombrero),velo:k(velo)};}

 
export function lecturaEn(t,respuesta,muestras){
  const {retraso=0,escala=1}=respuesta,g=desarrollo(t,respuesta.velocidad,retraso),etapa=etapaEn(g);
  const proximo=hitos(respuesta.velocidad,retraso).find(h=>h.time>t+1e-6);
  const base={growth:g,etapa,apertura:aperturaVolva(g)*100,despliegue:despliegueVelo(g)*100,proximo:proximo||null};
  if(!muestras?.length)return base;
  const i=Math.max(1,muestras.findIndex(m=>m.time>=g-1e-9)),a=muestras[i-1],b=muestras[i],u=clamp((g-a.time)/((b.time-a.time)||1));
   
  const m=key=>key!=='height'&&g<.095?0:(a[key]+(b[key]-a[key])*u)*escala;
  const k=respuestaEn(g,respuesta),pie=m('stemHeight')*k.pie;
  return {...base,pie,sombrero:m('capWidth')*k.sombrero,ancho:m('width')*k.velo,altura:m('height')+m('stemHeight')*(k.pie-1)};
}

 
export const MAX_MODELADOS=7;
export function ejemplaresDe(cantidad,respuesta){
  const horas=VELO_DE_NOVIA.horasRetraso.valor,escalas=VELO_DE_NOVIA.escalas.valor;
   
  return Array.from({length:Math.max(0,cantidad)},(_,i)=>{const k=i<horas.length?i:1+(i-1)%(horas.length-1);return {numero:i+1,nombre:`Seta ${i+1}`,respuesta:{...respuesta,retraso:horas[k],escala:escalas[k]}};});
}
export const haEmergido=g=>g>=EMERGENCIA-1e-9;
export const haDesplegado=g=>g>=DESPLEGADO-1e-9;
 
export function medidasCultivo({sustratoKg=1,sueloKg=0,espesorCm=0}={}){
  const V=VELO_DE_NOVIA,litros=Math.max(.05,sustratoKg)/V.densidadSustrato.valor,conSuelo=sueloKg>0&&espesorCm>0;
  const superficie=clamp(conSuelo?sueloKg/V.densidadSuelo.valor*1000/espesorCm:litros*1000/V.alturaSinSuelo.valor,80,4000),ancho=Math.sqrt(superficie/V.proporcionCultivo.valor);
  return {superficie,ancho,largo:superficie/ancho,alturaSustrato:litros*1000/superficie,espesorSuelo:conSuelo?espesorCm:0,litros};
}
 
 
export function disponer(radios,largo,ancho,borde=2.4){
  const n=radios.length,X=Math.max(0,largo/2-borde),Y=Math.max(0,ancho/2-borde);if(n===1)return [[0,0]];
  const p=radios.map((_,i)=>{const a=-2.5+i/n*Math.PI*2,f=n>5&&i===n-1?.05:.8;return [Math.cos(a)*X*f,Math.sin(a)*Y*f];});
  for(let paso=0;paso<400;paso++){
    let movio=false;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const dx=p[j][0]-p[i][0],dy=p[j][1]-p[i][1],d=Math.hypot(dx,dy)||.01,falta=radios[i]+radios[j]+.4-d;if(falta<=.01)continue;
      movio=true;const k=falta*.25/d;p[i][0]-=dx*k;p[i][1]-=dy*k;p[j][0]+=dx*k;p[j][1]+=dy*k;
    }
    for(const q of p){q[0]=clamp(q[0],-X,X);q[1]=clamp(q[1],-Y,Y);}
    if(!movio)break;
  }
  return p;
}
