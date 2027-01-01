 
 
 
import {markers,scenarioConditions,dayAtTime,cultivationAt} from './cultivation-scenario.js';

 
const TRANSFERENCIAS=new Set(['Extracción','Inoculación','Transferencia']);
const lista=titulos=>titulos.length<=2?titulos.join(', ')||'—':`${titulos.slice(0,2).join(', ')} y ${titulos.length-2} más`;

export function connectionsReading(nodeId,links,titleOf){
 const fuentes=links.filter(l=>l.to===nodeId).map(l=>titleOf(l.from)),destinos=links.filter(l=>l.from===nodeId).map(l=>titleOf(l.to));
 return {fuentes:lista(fuentes),destinos:lista(destinos),tipo:fuentes.length||destinos.length?'Entrada / salida':'—'};
}

 
export function originReading(nodeId,links,titleOf,catalogOf){
 const cadena=[],vistos=new Set([nodeId]);let actual=nodeId;
 for(;;){const entrada=links.find(l=>l.to===actual&&!vistos.has(l.from))?.from;if(!entrada)break;cadena.push(entrada);vistos.add(entrada);actual=entrada;}
 const transferencias=cadena.filter(id=>TRANSFERENCIAS.has(catalogOf(id)));
 return {origen:cadena.length?titleOf(cadena[0]):'—',cultivo:titleOf(cadena.at(-1)??nodeId),
  transferencia:transferencias.length?titleOf(transferencias[0]):'—',generacion:`G${transferencias.length}`};
}

 
export function linkedMarkerReading(nodeId,lista,day){
 const propios=lista.filter(m=>m.nodeId===nodeId).sort((a,b)=>a.at-b.at);if(!propios.length)return null;
 const m=propios.find(item=>item.at>=day-1e-9)||propios.at(-1);
 return {nombre:m.label.split(' · ')[0],instante:`Día ${Math.floor(m.at+1e-9)}`,sector:'—',origen:/fecha del micólogo/.test(m.label)?'Micólogo':'Calculado'};
}

const dia=at=>`Día ${Math.floor(at+1e-9)}`,dias=n=>`${Math.floor(n+1e-9)} ${Math.floor(n+1e-9)===1?'día':'días'}`;
const propiosDe=(nodeId,lista)=>lista.filter(m=>m.nodeId===nodeId).sort((a,b)=>a.at-b.at);
 
 
export function cultureAgeReading(nodeId,lista,day,etapa,inoculacionId){
 const propia=inoculacionId&&lista.find(m=>m.id===inoculacionId),propios=propiosDe(nodeId,lista);
 if(!propia&&!propios.length)return null;
 const inicio=propia?propia.at:propios[0].at;
  
 return {inicio:dia(inicio),edad:day>=inicio?dias(day-inicio):'Sin iniciar',etapa:etapa?etapa.split(' · ')[0]:'—'};
}
 
export function processStateReading(nodeId,lista,day){
 const propios=propiosDe(nodeId,lista);if(!propios.length)return null;
 const inicio=propios[0].at,fin=propios.at(-1).at;
 return {inicio:dia(inicio),fase:day<inicio-1e-9?'Pendiente':day<fin-1e-9?'En curso':'Hecho',fin:dia(fin),resultado:'—'};
}
 
export function developmentReading(lista,day){
 const hitos=['fruiting','primordia','adult'].map(id=>lista.find(m=>m.id===id)).filter(Boolean);if(!hitos.length)return null;
 const [inicio,pins,adulta]=[hitos.find(m=>m.id==='fruiting'),hitos.find(m=>m.id==='primordia'),hitos.find(m=>m.id==='adult')];
 const estadio=!inicio||day<inicio.at?'Sin inducir':!pins||day<pins.at?'Inducción':!adulta||day<adulta.at?'Primordios y desarrollo':'Adulta';
 const siguiente=hitos.find(m=>m.at>day+1e-9);
 return {estadio,inicio:inicio?dia(inicio.at):'—',duracion:inicio&&day>=inicio.at?dias(day-inicio.at):'—',siguiente:siguiente?`${siguiente.label.split(' · ')[0]} (${dia(siguiente.at)})`:'—'};
}

const ESCRIBIR={origen:['origen','cultivo','transferencia','generacion'],conexiones:['fuentes','destinos','tipo'],sucesos:['nombre','instante','sector','origen'],
 edad:['inicio','edad','etapa'],proceso:['inicio','fase','fin','resultado'],desarrollo:['estadio','inicio','duracion','siguiente']};
 
const ETAPA={Spawn:c=>c.grainPhase,Sustrato:c=>c.bulkPhase,'Placa de Petri':c=>c.plate>=1-1e-6?'Placa completa':'Colonizando la placa'};
const INOCULACION={Spawn:'grain-inoculation',Sustrato:'bulk-inoculation','Placa de Petri':'plate-inoculation'};
export function renderTraceReadings({nodes,links,time,catalogNameOf}){
 const byId=new Map(nodes.map(n=>[n.id,n])),titleOf=id=>byId.get(id)?.title||'—',catalogOf=id=>{const n=byId.get(id);return n?catalogNameOf(n):null;};
 const conCronograma=!!scenarioConditions().stages,sucesos=conCronograma?markers():[],day=dayAtTime(time),cultivo=conCronograma?cultivationAt(time):null;
 for(const node of nodes){
  const el=node.element;if(!el)continue;
  const valores={
   origen:el.querySelector('[data-reading^="origen-"]')?originReading(node.id,links,titleOf,catalogOf):null,
   conexiones:el.querySelector('[data-reading^="conexiones-"]')?connectionsReading(node.id,links,titleOf):null,
   sucesos:el.querySelector('[data-reading^="sucesos-"]')?linkedMarkerReading(node.id,sucesos,day):null,
   edad:el.querySelector('[data-reading^="edad-"]')?cultureAgeReading(node.id,sucesos,day,cultivo&&ETAPA[catalogOf(node.id)]?.(cultivo),INOCULACION[catalogOf(node.id)]):null,
   proceso:el.querySelector('[data-reading^="proceso-"]')?processStateReading(node.id,sucesos,day):null,
   desarrollo:el.querySelector('[data-reading^="desarrollo-"]')?developmentReading(sucesos,day):null};
  for(const [prefijo,claves] of Object.entries(ESCRIBIR))claves.forEach((clave,index)=>{
   const output=el.querySelector(`[data-reading="${prefijo}-${index}"]`);if(!output)return;
   const texto=valores[prefijo]?.[clave]??'—';if(output.textContent!==texto)output.textContent=texto;});
 }
}
