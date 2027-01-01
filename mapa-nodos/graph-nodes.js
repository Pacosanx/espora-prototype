import {nodeChart} from './node-charts.js';
 
 
 
 
export const geometry = {
  nutrients: [-1746,226,740,336,'pink',620],
  substrate1: [-830,301,501,322,'pink',619],
  sterilization: [-106,226,482,264,'cyan',623],
  strain: [-346,760,736,473,'green',626],
  petri: [570,301,760,400,'cyan',624],
  contamination: [1514,940,571,456,'pink',625],
  extraction: [1514,226,709,570,'cyan',631],
  substrate2: [1514,-140,335,182,'pink',630],
  sterilization2: [2382,-140,482,264,'cyan',633],
  humidificationSmall: [2382,-540,482,264,'cyan',628],
  inoculation1: [2382,376,482,264,'cyan',632],
  spawn: [3058,226,349,424,'pink',622],
  humidification: [3590,-540,838,600,'cyan',627],
  inoculation2: [3734,301,740,386,'cyan',634],
  substrate3: [4650,226,636,654,'pink',629],
  primordia: [5518,520,926,496,'green',635],
  mushrooms: [5518,-68,664,408,'green',636]
};
 
 
const compactY=268;
export const compactLayout = {
  nutrients: [106,201,122],
  substrate1: [281,220,122],
  sterilization: [453,201,135],
  strain: [496,279,92],
  petri: [645,220,129],
  extraction: [831,201,121],
  contamination: [831,279,146],
  substrate2: [834,123,122],
  humidificationSmall: [992,100,145],
  sterilization2: [1002,182,135],
  inoculation1: [1009,260,128],
  spawn: [1194,201,95],
  humidification: [1329,152,145],
  inoculation2: [1346,230,128],
  substrate3: [1525,201,122],
  primordia: [1699,240,116],
  mushrooms: [1699,162,122]
};
for(const position of Object.values(compactLayout))position[1]+=compactY;
export const links = [
  ['nutrients','substrate1'],['substrate1','sterilization'],
  ['sterilization','petri'],['strain','petri'],['petri','extraction'],
  ['petri','contamination','reading'],['substrate2','sterilization2'],
  ['sterilization2','spawn'],['humidificationSmall','spawn'],
  ['extraction','inoculation1'],['inoculation1','spawn'],
  ['spawn','inoculation2'],['inoculation2','substrate3'],
  ['humidification','substrate3'],['substrate3','primordia','reading'],
  ['substrate3','mushrooms','reading']
];

export function additionalNodes({img,field,reading,module,metric}) {
  const fields=(id,rows)=>`<div class="fields">${rows.map(([label,value],i)=>field(label,value,`${id}-${i}`)).join('')}</div>`;
  const props=(id,rows,classes='')=>module('Propiedades',fields(id,rows),'graph-properties '+classes);
   
  const derived=(label,kind)=>`<div class="row"><span>${label}</span><output data-medium-reading="${kind}">—</output></div>`;
  const tool=(name,asset,classes='')=>module('Herramienta',`<div class="tool-preview">${img('d6abc.svg')}${img(asset,name,'tool-art')}${img('2c373.svg')}</div><small>${name}</small>`,'graph-tool '+classes);
  const col=(content,classes='')=>`<div class="graph-column ${classes}">${content}</div>`;
  const marker=(shape)=>module('Marcador',`<div class="marker-controls"><div class="marker-shape">${img('df236.svg')}${shape==='square'?'<span class="square-marker"></span>':img('1d18d.svg','Marcador triangular')}${img('b7df4.svg')}</div><div class="marker-colors">${['08370','ef83b','9ac1a','7e854','3d054','8e6b8'].map(f=>img(f+'.svg')).join('')}</div></div>`,'graph-marker');
  const simulationPhoto=(classes)=>`<button type="button" class="graph-photo ${classes} simulation-preview" data-preview="mushrooms" aria-label="Abrir visualizador de la seta individual"><img hidden alt="Seta 1 simulada"><span data-simulation-status>Preparando simulación…</span></button>`;
  const photo=(classes)=>classes==='substrate-photo'?`<button type="button" class="graph-photo ${classes} substrate-simulation" data-preview="substrate" aria-label="Abrir visualizador del sustrato completo"><img hidden alt="Bolsa de Sustrato 3 simulada"><span data-simulation-status>Preparando simulación…</span></button>`:simulationPhoto(classes);
  const humidRows=[['Tipo','Ultrasónico'],['Capacidad','500 ml'],['Material','Vidrio'],['Cobertura','180 cm²']];
  const openingField=(label,key,value,min,max,step=1)=>`<div class="row"><label for="substrate3-opening-${key}">${label}</label><input type="range" data-opening-range="${key}" aria-label="Ajustar ${label}" min="${min}" max="${max}" step="${step}" value="${value.replace(',','.')}"><input class="espora-map-field" id="substrate3-opening-${key}" data-field="substrate3-opening-${key}" data-opening-control="${key}" data-text-value data-manual inputmode="decimal" value="${value}"></div>`;
  const openingDiagram=`<svg data-opening-diagram viewBox="0 0 140 100" tabindex="0" role="group" aria-label="Ubicar abertura en la bolsa desplegada. Arrastrar o usar las flechas"><title>Arrastrá la abertura: vertical para altura, horizontal para posición alrededor.</title><path d="M18 12Q70 3 122 12V82Q70 91 18 82Z" fill="#080a0b" stroke="#757575"/><path d="M44 10V85M70 9V87M96 10V85M18 30H122M18 53H122M18 75H122" fill="none" stroke="#2e3134" stroke-dasharray="2 4"/><circle data-opening-dot cx="18" cy="32" r="12" fill="#fafafa18" stroke="#fafafa"/><circle data-opening-center cx="18" cy="32" r="3" fill="#fafafa"/><text x="18" y="99">0°</text><text x="122" y="99" text-anchor="end">360°</text></svg>`;
  const fruitingOpening=module('Abertura de fructificación',`<div class="opening-editor"><div class="opening-location">${openingDiagram}<span>Bolsa desplegada</span></div><div class="fields opening-fields">${openingField('Altura (%)','height','65,6',15,83,.1)}${openingField('Alrededor (°)','angle','0',0,359)}${openingField('Diámetro (mm)','sizeMm','30',10,100)}</div></div>`,'fruiting-opening','fruiting-opening');
  return [
    {id:'substrate1',title:'Sustrato 1',body:module('Retención de agua',`<div class="metric-body"><p class="metric" data-retention-reading>78 %</p><div class="meter"><i style="width:78%"></i></div></div>`,'water-retention')+module('Propiedades',`<div class="fields">${field('Tipo','Base gelificada','substrate1-0')}${field('Composición','Agar-agar','substrate1-1')}${field('Composición 2','Agua destilada','substrate1-2')}${derived('pH','ph')}${field('pH medido','','substrate1-3')}${field('Retención medida (%)','','substrate1-4')}</div>`,'graph-properties')},
    {id:'nutrients',title:'Nutrientes 1',body:`<div class="graph-row">${module('Composición',fields('nutrients-composition',[['Agar-agar','20 g/L'],['Dextrosa','20 g/L'],['Extracto de malta','15 g/L'],['Peptona','2 g/L']]),'nutrient-composition')}${module('Propiedades',`<div class="fields">${field('Tipo','PDA modificado','nutrients-0')}${derived('Relación C:N','cn')}${derived('pH','ph')}${field('pH medido','','nutrients-2')}${field('Dosificación','Única','nutrients-3')}</div>`,'graph-properties ')}</div>${module('Porcentajes de composición',`<div class="composition-bar"></div><div class="composition-labels"><span>—</span><span>—</span><span>—</span><span>—</span></div>`,'composition-percent')}`},
    {id:'spawn',title:'Spawn',body:props('spawn',[['Sustrato','Grano de trigo'],['Cantidad','500 g'],['Contenedor','Frasco'],['Material','Vidrio'],['Formato','180 cm²']])+module('Colonización',metric('62,7 %','Velocidad','+7 %/día'),'colonization')},
    {id:'humidificationSmall',title:'Humidificación 1',body:tool('Control de humedad exterior','b7b11.svg')+props('humid-small',humidRows),input:'5cbab.svg'},
    {id:'humidification',title:'Humidificación 2',body:`<div class="graph-row">${tool('Atomizador','b7b11.svg')}${props('humid',humidRows)}${module('Propiedades del agua',`<div class="fields">${field('Tipo de agua','Agua destilada','humid-water-0')}${derived('pH','water-ph')}${derived('Conductividad','water-ec')}${field('pH medido','','humid-water-1')}${field('Conductividad medida','','humid-water-2')}</div>`,'water-properties')}</div>${module('Uso',fields('humid-use',[['Frecuencia','Cada 8 h'],['Volumen por ciclo','3,5 ml']])+nodeChart('water','water-chart'),'water-use')}`},
    {id:'substrate2',title:'Sustrato 2',body:props('substrate2',[['Sustrato','Grano de trigo'],['Cantidad','500 g']]),input:'5cbab.svg'},
    {id:'substrate3',title:'Sustrato 3',body:`<div class="graph-row substrate-existing">${col(module('Propiedades',`<div class="fields">${field('Tipo','Paja de trigo, pasteurizada','substrate3-0')}${field('Cantidad','1 kg','substrate3-1')}${derived('pH','ph')}${field('pH medido','','substrate3-2')}</div>`,'graph-properties')+module('Temperatura de superficie',metric('23,8 °C','Humedad del sustrato','65 %'),'substrate-temperature'))}${module('Visualizador',photo('substrate-photo'),'substrate-visual')}</div>${fruitingOpening}`},
    {id:'sterilization2',title:'Esterilización 2',body:tool('Autoclave','70a94.svg')+props('sterilization2',[['Temperatura','121 °C'],['Tiempo','90 min'],['Presión','1,2 atm'],['Tamaño','180 cm²']])},
    {id:'inoculation1',title:'Inoculación 1',body:tool('Pinza estéril','bdfd1.svg')+props('inoculation1',[['Material','Acero quirúrgico'],['Puntos','5'],['Fragmentos','5'],['Técnica','Siembra puntual']])},
    {id:'inoculation2',title:'Inoculación 2',body:col(tool('Guantes estériles','eff0c.svg')+props('inoculation2',[['Técnica','Capas alternadas'],['Spawn rate','5 %']]))+module('Tasa esperada',nodeChart('expected','expected-chart'),'expected-rate')},
    {id:'extraction',title:'Extracción 1',body:`<div class="graph-row">${tool('Asa de siembra','e1959.svg')}${props('extraction',[['Material','Acero quirúrgico'],['Tamaño','Medio'],['Técnica','Fragmento 5 × 5 mm'],['Punto de extracción','Sector NE']])}</div><div class="graph-row extraction-bottom">${col(module('Probabilidad de éxito','<div class="metric-body"><p class="metric">—</p><div class="meter" role="meter" aria-label="Probabilidad de éxito de la extracción en el instante seleccionado" aria-valuemin="0" aria-valuemax="100"><i style="width:0%"></i></div></div>','extraction-success')+marker('triangle'))}${module('Visualizador',`<button type="button" class="extraction-photo" data-extraction-preview data-preview="extraction" aria-label="Abrir zona de Extracción 1 en el visualizador de micelio"><img hidden alt="Micelio sin zonas marcadas"><span data-extraction-empty>Sin zonas marcadas. Abrí la placa para marcar una.</span><span data-extraction-caption hidden></span></button>`,'extraction-visual')}</div>`},
    {id:'primordia',title:'Primordios',output:'5cbab.svg',body:col(module('Propiedades',`<div class="fields">${reading('Cantidad detectada','7')}${reading('Estado','En desarrollo')}</div>`,'primordia-properties')+module('Probabilidad de éxito','<div class="metric-body"><p class="metric">65,6 %</p><div class="meter"><i style="width:65.6%"></i></div></div>','primordia-success')+`<div class="graph-row">${module('Morfología',`<div class="fields">${reading('Diámetro actual','3,2 mm')}${reading('Diámetro proyectado','9 mm')}${reading('Simetría','0,91')}</div>`,'primordia-morphology')}${marker('square')}</div>`)+module('Visualizador','<button type="button" data-preview="primordia" aria-label="Abrir visualizador de los primordios simulados" class="graph-photo primordia-photo primordium-preview"><img hidden alt="Racimo simulado"><span data-simulation-status>Preparando simulación…</span></button>','primordia-visual')},
    {id:'mushrooms',title:'Setas',output:'5cbab.svg',body:col(module('Propiedades',`<div class="fields">${reading('Especie','Pleurotus ostreatus')}${reading('Cuerpos fructíferos','7')}${reading('Estadio','Subadulto')}${reading('Días desde primordio','4 días')}</div>`,'mushroom-properties')+module('Morfología',`<div class="fields">${reading('Diámetro de sombrero','7,8 cm')}${reading('Longitud de tallo','3,2 cm')}${reading('Simetría','0,88')}</div>`,'mushroom-morphology'))+module('Visualizador',photo('mushroom-photo'),'mushroom-visual')}
  ].map(n=>({...n,dot:geometry[n.id][4]==='green'?'a996a.svg':geometry[n.id][4]==='pink'?'9b0b6.svg':'7c480.svg',input:n.input||(n.id==='nutrients'?'131ea.svg':'2ee16.svg'),output:n.output||'2ee16.svg'}));
}
