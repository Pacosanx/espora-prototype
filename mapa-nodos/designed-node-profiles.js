 
 
 
 
const profile=(reference,moduleIds,fields,overrides={},fixedModuleIds)=>({reference,moduleIds,fields:fields.split('|'),overrides,fixedModuleIds:fixedModuleIds||(reference==='strain'?['properties','inoculum']:reference==='petri'?['properties','visualizer-1']:moduleIds.includes('tool')?['tool','properties']:moduleIds.includes('recipe')?['recipe','properties']:['properties'])});
const read=(title,fields)=>({title,fields:fields.split('|'),kind:'reading',sections:[]});
const edit=(title,fields)=>({title,fields:fields.split('|'),kind:'editable',sections:[]});
const visual=title=>({...read(title,''),fields:[],surface:true});
const success=read('Probabilidad de éxito','Probabilidad (%)');
export const DESIGNED_PROFILES={
  'Cepa':profile('strain',['properties','inoculum','viability','growth-rate'],'Especie|Cepa|Origen|Sitio de recolección|Fecha de aislamiento',{
    inoculum:edit('Inóculo','Tipo|Viabilidad medida (%)'),viability:read('Viabilidad actual','Viabilidad (%)|Estado'),
    'growth-rate':read('Tasa de crecimiento','Velocidad · mm/día')
  }),
  'Placa de Petri':profile('petri',['properties','visualizer-1','surface-temperature','visualizer-2'],'Material|Forma|Tamaño',{
    'visualizer-1':visual('Visualizador 1'),'visualizer-2':visual('Visualizador 2'),
    'surface-temperature':read('Temperatura de superficie','Temperatura (°C)|Diferencial con ambiente')
  }),
  'Esterilización':profile('sterilization',['tool','properties'],'Temperatura|Tiempo|Presión|Tamaño'),
  'Extracción':profile('extraction',['tool','properties','success','marker','visualizer'],'Material|Tamaño|Técnica|Punto de extracción',{
    success,marker:edit('Marcador','Forma|Color'),visualizer:visual('Visualizador')
  },['tool','properties']),
  'Nutrientes':profile('nutrients',['recipe','properties','composition-percent'],'Tipo|Relación C:N|pH|pH medido|Dosificación',{
    recipe:edit('Composición','Agar-agar|Dextrosa|Extracto de malta|Peptona'),
    'composition-percent':read('Porcentajes de composición','Proporciones (%)')
  }),
  'Spawn':profile('spawn',['properties','colonization'],'Sustrato|Cantidad|Contenedor|Material|Formato',{
    colonization:read('Colonización','Colonización (%)|Velocidad')
  }),
  'Contaminación':profile('contamination',['properties','marker','visualizer'],'Nivel|Organismo detectado|Estado',{
    properties:read('Propiedades','Nivel|Organismo detectado|Estado'),
    marker:edit('Marcador','Forma|Color'),visualizer:visual('Visualizador')
  }),
  'Primordio':profile('primordia',['properties','success','morphology','marker','visualizer'],'Cantidad detectada|Estado',{
    properties:read('Propiedades','Cantidad detectada|Estado'),success,
    morphology:read('Morfología','Diámetro actual|Diámetro proyectado|Simetría'),
    marker:edit('Marcador','Forma|Color'),visualizer:visual('Visualizador')
  }),
  'Seta':profile('mushrooms',['properties','morphology','visualizer'],'Especie|Cuerpos fructíferos|Estadio|Días desde primordio',{
    properties:read('Propiedades','Especie|Cuerpos fructíferos|Estadio|Días desde primordio'),
    morphology:read('Morfología','Diámetro de sombrero|Longitud de tallo|Simetría'),visualizer:visual('Visualizador')
  })
};
export const DESIGNED_VARIANTS={
  'Sustrato':[
    {id:'substrate3',label:'Fructificación',...profile('substrate3',['properties','surface-temperature','visualizer','openings'],'Tipo|Cantidad|pH|pH medido',{
      'surface-temperature':read('Temperatura de superficie','Temperatura (°C)|Humedad del sustrato'),visualizer:visual('Visualizador'),openings:edit('Abertura de fructificación','Altura (%)|Alrededor (°)|Diámetro (mm)')})},
    {id:'substrate1',label:'Base gelificada',...profile('substrate1',['water-retention','properties'],'Tipo|Composición|Composición 2|pH|pH medido|Retención medida (%)',{
      'water-retention':read('Retención de agua','Retención (%)')})},
    {id:'substrate2',label:'Grano para spawn',...profile('substrate2',['properties'],'Sustrato|Cantidad')}
  ],
  'Inoculación':[
    {id:'inoculation1',label:'Siembra puntual',...profile('inoculation1',['tool','properties'],'Material|Puntos|Fragmentos|Técnica',{properties:edit('Propiedades','Material|Puntos|Fragmentos|Técnica|Spawn rate')})},
    {id:'inoculation2',label:'Capas alternadas',...profile('inoculation2',['tool','properties','expected-rate'],'Técnica|Spawn rate',{
      'expected-rate':read('Tasa esperada','Colonización · %')})}
  ],
  'Humidificación':[
    {id:'humidificationSmall',label:'Control exterior',...profile('humidificationSmall',['tool','properties'],'Tipo|Capacidad|Material|Cobertura')},
    {id:'humidification',label:'Atomizador',...profile('humidification',['tool','properties','water-quality','usage'],'Tipo|Capacidad|Material|Cobertura',{
      'water-quality':edit('Propiedades del agua','Tipo de agua|pH|Conductividad|pH medido|Conductividad medida'),usage:edit('Uso','Frecuencia|Volumen por ciclo')})}
  ]
};
export function getDesignedProfile(name,variant){
  return DESIGNED_VARIANTS[name]?.find(p=>p.id===variant)||DESIGNED_VARIANTS[name]?.[0]||DESIGNED_PROFILES[name];
}
export function designedVariants(name,{includeToolVariants=false}={}){return !includeToolVariants&&['Inoculación','Humidificación'].includes(name)?[]:DESIGNED_VARIANTS[name]||[];}
export function variantForNode(node){return node.designVariant||(DESIGNED_VARIANTS[node.catalogName||node.title.replace(/\s+\d+$/,'')]?.find(p=>p.reference===node.id)?.id);}
