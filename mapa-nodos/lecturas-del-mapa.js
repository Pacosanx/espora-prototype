 
 
 
 
 
 
 
 
import {formatPH,formatCN,ORIGEN_TEXTO} from './medium-model.js';
import {waterProperties} from './water-model.js';
import {micelioRate} from './micelio-rate.js';
import {PLATE_GROWTH_REFERENCE} from './plate-growth.js';
import {PERFIL_SIMULADO} from './contamination-config.js';

const es=(valor,decimales=1)=>String(Number(valor.toFixed(decimales))).replace('.',',').replace('-','−');

 
export const FILAS_DEL_MAPA=Object.freeze({
 'ph-reading':[0,1],         
 conductivity:[0,1,3],       
 'nutrient-balance':[2,3],   
 'growth-rate':[0,1,2,3],    
 contamination:[0,1,2]       
});

 
 
export function lecturaPH(encontrado){
 if(!encontrado?.ph)return {filas:['—','—'],texto:encontrado?.medio
  ? `${encontrado.desde?`El medio «${encontrado.desde}»`:'El medio de este nodo'} no tiene dato de pH para su tipo ni componentes con pH en la base: medilo con un pH-metro y cargalo en «pH medido».`
  : 'Conectá un medio con su composición (Nutrientes, Sustrato o Agua) o cargá su «pH medido»: el pH resulta de eso y no se escribe en este módulo.'};
 const {ph,desde}=encontrado;
 return {filas:[formatPH(ph),ph.origen==='medicion'?'pH-metro':'Modelo del medio'],
  texto:`${desde?`Del medio «${desde}» conectado`:'Del medio de este nodo'}: ${ph.detalle} · ${ORIGEN_TEXTO[ph.origen]}.`};
}

 
export function lecturaConductividad(encontrado){
 const agua=encontrado?.agua,desde=encontrado?.desde,c=agua?.conductivity;
 if(!c)return {filas:['—','—','—'],
  texto:agua?.nota||'Elegí el «Tipo de agua» en Propiedades del agua, en este nodo o en uno conectado, o cargá la «Conductividad medida»: la conductividad resulta del agua.'};
  
 return {filas:[`${c.cota==='max'?'≤ ':''}${c.value.toFixed(c.value<10?1:0).replace('.',',')}`,'µS/cm',c.origen==='medicion'?'Conductímetro':'Por tipo de agua'],
  texto:`${desde?`Del agua de «${desde}» conectada`:'Del agua de este nodo'}: ${c.detalle} · ${ORIGEN_TEXTO[c.origen]}.`};
}

 
 
export function lecturaCN(encontrado){
 const cn=encontrado?.cn,desde=encontrado?.desde;
 if(!cn?.ratio)return {filas:['—','—'],texto:encontrado?.medio
  ? `${desde?`La receta de «${desde}»`:'La receta de este nodo'} no tiene todavía componentes con carbono y nitrógeno cargados: la relación C:N resulta de sus cantidades. Disponibilidad y consumo se cargan con tu medición.`
  : 'Conectá un nodo Nutrientes con su Composición: la relación C:N resulta de las cantidades de cada componente. Disponibilidad y consumo se cargan con tu medición.'};
 return {filas:[formatCN(cn),desde?`Composición de «${desde}»`:'Composición de este nodo'],
  texto:`Carbono ${es(cn.carbon,1)} g/L y nitrógeno ${es(cn.nitrogen,2)} g/L de la receta · ${ORIGEN_TEXTO[cn.origen]}. El agar no se cuenta como carbono. Disponibilidad y consumo se cargan con tu medición.`};
}

 
 
export function lecturaVelocidad(medida){
 const vacio={filas:['—','—','—','—'],
  texto:'Sin velocidad que calcular: falta el ambiente conectado o la Cepa del cultivo. Para medirla, cargá «Días hasta placa completa» en la Respuesta al ambiente de la Cepa.'};
 if(!medida)return vacio;
 const {rate,colonizedDay,inoculum,plate}=medida;
 if(!(rate>0)||!Number.isFinite(colonizedDay))return vacio;
 const inicio=1+inoculum.days/rate,tramo=colonizedDay-inicio;
 const extension=(plate.diameterMm-PLATE_GROWTH_REFERENCE.diametersMm[0])/2;
 if(!(tramo>0)||!(extension>0))return vacio;
 const medido=inoculum.origin==='medicion';
 return {filas:[es(extension/tramo,2),'mm/día',`Día ${es(inicio,1)} a día ${es(colonizedDay,1)}`,medido?'Medición propia (Cepa)':'Hoa y Wang 2015'],
  texto:`Avance del frente con el ambiente que llega a este nodo: de ${es(PLATE_GROWTH_REFERENCE.diametersMm[0],0)} mm de inóculo a ${es(plate.diameterMm,0)} mm de placa en ${es(tramo,1)} días. ${inoculum.note}`};
}

 
 
export function lecturaContaminacion(lecturas,simulaMoho=false){
 if(!lecturas)return {filas:['—','—','—'],texto:simulaMoho?'Preparando la simulación del moho.'
  :'El moho solo se simula en PO-W-2024, en el nodo Contaminación (módulo «Manejo de la contaminación»). En este proyecto no hay área que calcular: escribí con qué método observaste.'};
  
 return {filas:[PERFIL_SIMULADO,`${lecturas.moldArea.toFixed(1).replace('.',',')} %`,lecturas.state],
  texto:`Modelo de competencia en la placa, en el instante de la línea de tiempo · estimado. Micelio sano: ${es(lecturas.hostArea,1)} % del agar. Sin calibración biológica: es una hipótesis de competencia, no una medición.`};
}

 
 
const NODOS_DE_PLACA=Object.freeze({'growth-rate':['Placa de Petri','Cepa','Micelio','Cultivo madre'],contamination:['Placa de Petri','Contaminación']});
export const correspondeAPlaca=(modulo,nombre)=>!NODOS_DE_PLACA[modulo]||NODOS_DE_PLACA[modulo].includes(nombre);
const FUERA_DE_PLACA={
 'growth-rate':{filas:['—','—','—','—'],texto:'La velocidad del frente se calcula para el micelio sobre agar: agregá este módulo en la Placa de Petri. En este nodo no hay modelo.'},
 contamination:{filas:['—','—','—'],texto:'El moho se simula solo sobre el agar de la placa: agregá este módulo en la Placa de Petri. En este nodo escribí con qué método observaste.'}};

 
const cercanos=(nodeId,links)=>[...new Set([nodeId,...links.filter(l=>l.to===nodeId).map(l=>l.from),...links.filter(l=>l.from===nodeId).map(l=>l.to)])];
 
 
const buscar=(nodeId,links,media,clave,titulo)=>{
 let medio=false,desdeMedio=null;
 for(const id of cercanos(nodeId,links)){
  const entrada=media.get(id);if(!entrada||!(clave in entrada))continue;
  const nombre=id===nodeId?null:titulo(id);
  if(entrada[clave])return {[clave]:entrada[clave],desde:nombre};
  if(!medio){medio=true;desdeMedio=nombre;}
 }
 return medio?{[clave]:null,desde:desdeMedio,medio:true}:null;
};
 
 
 
function aguaDeNodo(nodeId,links,elemento,titulo){
 const valor=(el,sufijo)=>el?.querySelector(`[data-field$="${sufijo}"]`)?.value;
 for(const id of cercanos(nodeId,links)){
  const el=elemento(id);if(!el)continue;
  const claves=valor(el,'humid-water-0')!==undefined?['humid-water-0','humid-water-1','humid-water-2']
   :valor(el,'water-quality-0')!==undefined?['water-quality-0','water-quality-3','water-quality-4']:null;
  if(!claves)continue;
  const agua=waterProperties({type:valor(el,claves[0]),measuredPH:valor(el,claves[1]),measuredEC:valor(el,claves[2])});
  if(agua.conductivity||agua.nota)return {agua,desde:id===nodeId?null:titulo(id)};
 }
 return {agua:null,desde:null};
}

function escribir(card,indices,resultado){
 indices.forEach((indice,i)=>{const output=card.querySelector(`[data-propia-fila="${indice}"]`);
  if(output&&output.textContent!==resultado.filas[i])output.textContent=resultado.filas[i];});
 const nota=card.querySelector('[data-propia-nota]');
 if(nota&&nota.textContent!==resultado.texto)nota.textContent=resultado.texto;
}

 
export const SELECTOR_LECTURAS=Object.keys(FILAS_DEL_MAPA).map(id=>`[data-propia="${id}"]`).join(',');
 
export function renderLecturasDelMapa({nodes,links=[],media=new Map(),ambiente={},campos={},contaminacion=null,simulaMoho=false,titulo=id=>id,catalogNameOf=node=>node.catalogName}){
 let medidaCache=null;
 const elemento=id=>nodes.find(item=>item.id===id)?.element;
 for(const node of nodes){
  const card=id=>node.element?.querySelector(`[data-propia="${id}"]`);
  const ph=card('ph-reading');if(ph)escribir(ph,FILAS_DEL_MAPA['ph-reading'],lecturaPH(buscar(node.id,links,media,'ph',titulo)));
  const ec=card('conductivity');if(ec)escribir(ec,FILAS_DEL_MAPA.conductivity,lecturaConductividad(aguaDeNodo(node.id,links,elemento,titulo)));
  const cn=card('nutrient-balance');if(cn)escribir(cn,FILAS_DEL_MAPA['nutrient-balance'],lecturaCN(buscar(node.id,links,media,'cn',titulo)));
  const rate=card('growth-rate');
  if(rate&&!correspondeAPlaca('growth-rate',catalogNameOf(node)))escribir(rate,FILAS_DEL_MAPA['growth-rate'],FUERA_DE_PLACA['growth-rate']);
  else if(rate){medidaCache??=new Map();
   if(!medidaCache.has(node.id))medidaCache.set(node.id,micelioRate(campos,ambiente[node.id]||{}));
   escribir(rate,FILAS_DEL_MAPA['growth-rate'],lecturaVelocidad(medidaCache.get(node.id)));}
  const mold=card('contamination');if(mold)escribir(mold,FILAS_DEL_MAPA.contamination,
   correspondeAPlaca('contamination',catalogNameOf(node))?lecturaContaminacion(contaminacion,simulaMoho):FUERA_DE_PLACA.contamination);
 }
}
