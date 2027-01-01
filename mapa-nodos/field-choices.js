 
import {inoculumTypes} from './inoculum.js';
import {AGENTES_PH,AGUAS} from './base-de-datos/componentes.js';
const species=['Pleurotus ostreatus','Pleurotus pulmonarius','Pleurotus djamor','Lentinula edodes','Hericium erinaceus','Ganoderma lucidum','Coprinus comatus','Grifola frondosa','Trametes versicolor','Agaricus bisporus'];
 
 
 
export const collectionSites=['Patagonia, AR','Bosque andino patagónico · tronco caído','Bosque de lenga (Nothofagus pumilio)','Bosque de coihue (Nothofagus dombeyi)','Plantación de álamos · tocón','Arboleda de sauces · tronco en pie','Plantación de eucaliptos · madera caída','Plantación de pinos · suelo con acículas','Arbolado urbano · tronco o tocón','Parque o jardín · madera en descomposición','Pastizal · suelo con estiércol','Compost o pila de residuos vegetales','Cultivo comercial · cepa adquirida'];
export function choicesForField(label,{title='',value=''}={}){
 if(label==='Especie')return species;
 if(label==='Material')return title==='Placa de Petri'?['Vidrio','Plástico']:title.includes('Inoculación')||title.includes('Extracción')?['Acero quirúrgico','Acero inoxidable']:['Vidrio','Plástico','Acero inoxidable'];
 if(label==='Forma')return ['Circular','Cuadrada','Rectangular'];
 if(label==='Tamaño'&&title==='Placa de Petri')return ['90 × 15 mm','60 × 15 mm','100 × 20 mm'];
 if(label==='Tamaño'&&title.includes('Extracción'))return ['Pequeño','Medio','Grande'];
 if(label==='Origen'&&title==='Cepa')return ['Silvestre','Cultivada','Literatura'];
 if(label==='Tipo'&&(title==='Cepa'||inoculumTypes.some(item=>item.type===value)))return inoculumTypes.map(item=>item.type);
 if(label==='Tipo'&&title.includes('Humidificación'))return ['Ultrasónico','Atomización','Evaporativo'];
 if(label==='Tipo'&&title.includes('Nutrientes'))return ['PDA modificado','PDA','MEA'];
 if(label==='Tipo'&&title==='Sustrato 1')return ['Base gelificada','Base líquida'];
 if(label==='Tipo'&&title==='Sustrato 3')return ['Paja de trigo, pasteurizada','Aserrín suplementado','Fibra de coco','Tronco de cultivo','Compost'];
 if(/^Composición/.test(label))return ['Agar-agar','Agua destilada','Dextrosa','Extracto de malta','Peptona'];
 if(label==='Sustrato')return ['Grano de trigo','Grano de centeno','Grano de mijo','Grano de arroz'];
 if(label==='Contenedor')return ['Frasco','Bolsa de cultivo','Bandeja'];
 if(label==='Dosificación')return ['Única','Por etapas','Continua'];
 if(label==='Frecuencia')return ['Cada 4 h','Cada 8 h','Cada 12 h','Cada 24 h'];
 if(label==='Tipo de agua')return Object.keys(AGUAS);
 if(label==='Sellado')return ['Sin sellar','Parafilm','Tapa con filtro'];
 if(label==='Equipo')return ['Manta térmica','Incubadora','Cámara de cultivo'];
 if(label==='Agente'&&/^pH/.test(title))return Object.keys(AGENTES_PH);
 if(label==='Técnica'&&title.includes('Extracción'))return ['Fragmento 5 × 5 mm','Corte circular','Corte rectangular'];
 if(label==='Técnica')return ['Siembra puntual','Capas alternadas','Mezcla homogénea'];
 if(label==='Punto de extracción')return ['Sector NE','Sector NO','Sector SE','Sector SO','Centro'];
 return [];
}

export function enhanceWrittenFields(root){
 for(const input of root.querySelectorAll('.row>input[data-field]')){
  if(input.dataset.choiceList||input.type==='date')continue;
  const label=input.parentElement.querySelector('label')?.textContent||'';
  if(label==='Fecha de aislamiento'){
   const iso=value=>value.includes('.')?value.split('.').reverse().join('-'):value;
   const value=iso(input.value);input.type='date';input.value=value;input.dataset.default=iso(input.dataset.default||'');
   continue;
  }
   
  if(['pH medido','Conductividad medida','Viabilidad medida (%)','Retención medida (%)'].includes(label)){input.placeholder='Sin medición';input.inputMode='decimal';continue;}
  const title=input.dataset.designTitle||input.closest('.node')?.querySelector('.node-title')?.textContent||'';
  const defaults=[input.value,input.dataset.default].filter(v=>v&&v!=='Por definir');
  const catalogChoice=['Especie','Forma','Tipo de agua','Sellado'].includes(label)||(label==='Tipo'&&title==='Cepa')||(label==='Agente'&&/^pH/.test(title));
  const choices=input.hasAttribute('data-catalog-field')&&!catalogChoice?[]:choicesForField(label,{title,value:input.value||input.dataset.default});
  if(choices.length){
   const select=document.createElement('select');
   for(const attribute of input.attributes)if(!['value','placeholder'].includes(attribute.name))select.setAttribute(attribute.name,attribute.value);
   if(select.dataset.default==='Por definir')select.dataset.default=choices[0];
   for(const value of new Set([input.value,...defaults,...choices])){const option=document.createElement('option');option.value=value;option.textContent=value||'Seleccionar…';select.append(option);}
   select.value=input.value;input.replaceWith(select);continue;
  }
  if(input.hasAttribute('data-medicion'))continue; 
  const list=document.createElement('datalist');list.id=input.id+'-options';
  for(const value of new Set([...defaults,...(label==='Sitio de recolección'?collectionSites:[])])){
   const option=document.createElement('option');option.value=value;option.textContent=value;list.append(option);
  }
   
   
  if(!list.options.length){if(!input.placeholder||input.placeholder==='—')input.placeholder='Escribir…';continue;}
   
  input.dataset.choiceList=list.id;input.setAttribute('aria-haspopup','listbox');input.setAttribute('aria-expanded','false');input.after(list);
 }
}
