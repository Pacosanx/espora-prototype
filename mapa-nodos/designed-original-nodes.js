 
import {nodeChart} from './node-charts.js';
import {inoculumPreview} from './inoculum.js';
export function initialNodes({img,field,reading,module,metric,mycelium}){
  return [
  {id:'sterilization',title:'Esterilización 1',figma:'1227:239402',dot:'7c480.svg',input:'2ee16.svg',output:'2ee16.svg',body:`
    ${module('Herramienta',`<div class="tool-preview">${img('d6abc.svg')}${img('70a94.svg','Autoclave')}${img('2c373.svg')}</div><small>Autoclave</small>`,'tool-module')}
    ${module('Propiedades',`<div class="fields">${field('Temperatura','121 °C','sterilization-temperature')}${field('Tiempo','15 min','sterilization-time')}${field('Presión','1,2 atm','sterilization-pressure')}${field('Tamaño','180 cm²','sterilization-size')}</div>`,'sterilization-properties')}`},
  {id:'petri',title:'Placa de Petri',figma:'1227:239403',dot:'7c480.svg',input:'2ee16.svg',output:'2ee16.svg',body:`
    <div class="petri-left"><div class="petri-top">
      ${module('Propiedades',`<div class="fields">${field('Material','Vidrio','petri-material')}${field('Forma','Circular','petri-shape')}${field('Tamaño','90 × 15 mm','petri-size')}</div>`,'properties','properties')}
      ${module('Visualizador 1',`<button class="empty-dish" data-preview="empty" aria-label="Ampliar Visualizador 1">${img('empty-dish.png','Placa de Petri vacía')}</button>`,'empty-module','empty')}
    </div>${module('Temperatura de superficie',metric('24,0 °C','Diferencial con ambiente','—'),'temperature','temperature')}</div>
    ${module('Visualizador 2',`<button class="mycelium-preview" data-preview="mycelium" aria-label="Ampliar Visualizador 2">${mycelium()}</button>`,'mycelium-module','mycelium')}`},
  {id:'strain',title:'Cepa',figma:'1227:239405',dot:'92f57.svg',input:'5cbab.svg',output:'d9dcc.svg',body:`<div class="strain-top">
    ${module('Propiedades',`<div class="fields">${field('Especie','Pleurotus ostreatus','strain-species')}${field('Cepa','PO-W-2024','strain-name')}${field('Origen','Silvestre','strain-origin')}${field('Sitio de recolección','Patagonia, AR','strain-site')}${field('Fecha de aislamiento','14.03.2024','strain-date')}</div>`,'strain-properties')}
    ${module('Inóculo',inoculumPreview()+field('Tipo','Tejido de carpóforo','strain-type',181)+field('Viabilidad medida (%)','','strain-viability-measured',181),'inoculum')}
    </div><div class="strain-readings">${module('Viabilidad actual',metric('74 %','Estado','Activa'),'viability')}${module('Tasa de crecimiento',nodeChart('growth'),'growth-rate')}</div>`},
  {id:'contamination',title:'Contaminación 1',figma:'1227:239404',dot:'9b0b6.svg',input:'107bd.svg',output:'e4421.svg',body:`<div class="contamination-top">
    ${module('Propiedades',`<div class="fields">${reading('Nivel','4 %')}${reading('Organismo detectado','Trichoderma sp.')}${reading('Estado','Contenida')}</div>`,'contamination-properties')}
    ${module('Marcador',`<div class="marker-controls"><div class="marker-shape">${img('df236.svg')}${img('c1881.svg','Marcador circular')}${img('b7df4.svg')}</div><div class="marker-colors">${['08370','ef83b','9ac1a','7e854','3d054','8e6b8'].map(f=>img(f+'.svg')).join('')}</div></div>`,'marker-module')}
    </div>${module('Visualizador',`<div class="contamination-image">${img('ccecf.png','Lectura ilustrativa de contaminación')}<span class="label">03</span></div>`,'contamination-visual')}`}
];
}
