 
 
import {getDesignedProfile,designedVariants} from './designed-node-profiles.js';
export const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const split = text => text ? text.split('|') : [];
export const MODULES = {};
function define(id,title,kind,group,fields,sections=[]){
  MODULES[id]={id,title,kind,group,fields:split(fields),sections:sections.map(([title,fields,options])=>({title,fields:split(fields),...options}))};
}
const E=(id,title,fields,group='Configuración',sections=[])=>define(id,title,'editable',group,fields,sections);
const R=(id,title,fields,group='Lecturas',sections=[])=>define(id,title,'reading',group,fields,sections);
const V=(id,title)=>{R(id,title,'Vista|Instante','Visualización');MODULES[id].surface=true;};
E('properties','Propiedades','');
E('contamination-experiment','Manejo de la contaminación','Área de trabajo|Tiempo de apertura|Herramienta|Intervenciones');
E('inoculum','Inóculo','Tipo|Origen|Cantidad|Unidad');
E('recipe','Composición','Componentes|Proporciones|Base de cálculo|Lote');
E('nutrition','Nutrición','Fuente de carbono|Fuente de nitrógeno|Minerales|Dosificación');
E('geometry','Geometría','Forma|Dimensiones|Volumen|Orientación');
E('container','Contenedor','Material|Capacidad|Cierre|Filtro');
E('schedule','Programa temporal','Inicio|Duración|Frecuencia|Fin');
E('targets','Referencias por etapa','Etapa|Parámetro|Mínimo|Máximo|Fuente');
 
 
 
 
 
 
E('thermal-response','Respuesta al ambiente','Temperatura mínima (°C)|Temperatura óptima (°C)|Temperatura máxima (°C)|Temperatura de referencia (°C)','Configuración',
  [['Fructificación','Temperatura mínima (°C)|Temperatura óptima (°C)|Temperatura máxima (°C)|Temperatura de referencia (°C)|Humedad de referencia (%)|CO₂ de referencia (ppm)|Luz de referencia (lx)'],
   ['Medio y ambiente del micelio','pH mínimo|pH óptimo|pH máximo|pH de referencia|Humedad de referencia (%)|CO₂ de referencia (ppm)|Luz de referencia (lx)'],
   ['Curvas medidas del micelio (x:y)','Humedad|CO₂|Luz|pH|O₂'],
   ['Curvas medidas de la fructificación (x:y)','Humedad|CO₂|Luz|O₂'],
   ['Datos de cultivo (informativos)','Colonización del sustrato (días)|Días hasta primordios|Sustratos habituales|Eficiencia biológica típica'],
    
    
    
   ['Morfología de la cepa (simulada)','Largo del pie (mm)|Grosor del pie (mm)|Diámetro del sombrero (mm)|Setas por kg de sustrato|Forma del sombrero|CO₂ → largo del pie|CO₂ → sombrero|Luz → sombrero|Humedad → sombrero|Temperatura → primordios',{data:true,note:'Rasgos base y curvas de respuesta que carga la cepa (simulados, sin medición). No se editan acá: largo, grosor, sombrero y cantidad de setas salen de las condiciones de los nodos.'}],
    
   ['Placa de Petri (medición propia)','Días hasta placa completa']]);
E('protocol','Procedimiento','Técnica|Equipo|Secuencia|Condición de finalización');
E('dose','Dosificación','Cantidad|Unidad|Base de cálculo|Frecuencia');
E('sampling','Muestreo','Origen|Sector|Cantidad|Instante');
E('extraction-zone','Zona de extracción','Forma|Dimensiones|Sector|Instante de referencia');
E('inoculation-points','Distribución del inóculo','Cantidad de puntos|Patrón|Separación|Profundidad');
E('spawn-rate','Proporción de spawn','Proporción (%)|Base húmeda o seca|Masa de spawn|Masa de sustrato');
E('mixing','Mezcla y llenado','Orden de capas|Proporciones|Compactación|Distribución');
E('hydration','Hidratación','Agua añadida|Unidad|Método|Instante');
E('drainage','Drenaje','Método|Duración|Destino del agua');
E('thermal-program','Programa térmico','Temperatura objetivo (°C)|Duración|Rampa|Equipo');
E('pressure-program','Presión de proceso','Presión objetivo|Unidad|Duración');
E('cleaning','Limpieza','Método|Agente|Concentración|Tiempo de contacto');
E('openings','Aberturas y sellado','Cantidad|Forma|Tamaño|Ubicación|Cierre');
E('harvest-plan','Criterio de cosecha','Madurez|Parte a retirar|Técnica|Instante');
E('storage','Conservación','Método|Temperatura (°C)|Duración|Recipiente');
E('drying','Secado','Método|Temperatura (°C)|Flujo de aire|Criterio final');
E('substrate-structure','Estructura del sustrato','Granulometría|Densidad|Porosidad|Compactación');
E('casing','Cobertura','Material|Espesor|Humedad inicial|Aplicación');
E('water-quality','Propiedades del agua','Tipo de agua|pH|Conductividad|pH medido|Conductividad medida|Fuente');
 
 
E('ph-adjustment','Ajuste de pH','Agente|Dosificación (g/L)|Capacidad tampón (mol/L por unidad de pH)');
E('temperature-control','Temperatura','Temperatura objetivo (°C)|Fuente|Ubicación|Variación temporal');
E('humidity-control','Humedad relativa','Humedad objetivo (%)|Fuente|Ubicación|Variación temporal');
E('gas-control','Composición gaseosa','Gas|Concentración|Unidad|Fuente');
E('plate-gases','Gases de la placa','Sellado|O₂ medido (%)|CO₂ medido (ppm)');
E('airflow','Circulación de aire','Caudal|Unidad|Dirección|Renovaciones por hora');
E('lighting','Luz y fotoperíodo','Intensidad|Unidad|Espectro|Fotoperíodo (h)|Dirección');
E('gravity','Gravedad y orientación','Aceleración|Unidad|Dirección|Orientación del cultivo');
E('mechanical','Estímulo mecánico','Tipo|Intensidad|Duración|Zona de aplicación');
E('chemical','Estímulo químico','Compuesto|Concentración|Unidad|Duración');
E('organisms','Organismos presentes','Organismo|Abundancia inicial|Distribución|Origen');
E('host','Hospedador','Especie|Edad|Tejido|Estado');
E('interaction','Relación entre organismos','Tipo de relación|Participantes|Zona de contacto|Inicio');
E('genetics','Identidad genética','Identificador|Origen de datos|Marcadores|Referencia');
E('crossing','Cruce y apareamiento','Progenitor A|Progenitor B|Compatibilidad registrada|Método');
E('germination','Condiciones de germinación','Medio|Temperatura (°C)|Hidratación|Inicio');
E('growth-model','Configuración de crecimiento','Modelo|Semilla|Escala espacial|Resolución temporal');
E('branching','Ramificación','Modelo|Ángulo|Densidad de ramas|Límite espacial');
E('fruiting','Fructificación','Inicio|Inducción|Aberturas|Orientación');
E('morphology-config','Configuración morfológica','Referencia|Escala|Orientación|Variación entre ejemplares');
E('spore-release','Liberación de esporas','Inicio|Modelo de liberación|Dirección|Duración');
E('fermentation','Fermentación','Modo|Agitación|Aireación|Duración');
E('instrument','Instrumento','Tipo|Modelo|Resolución|Unidad');
E('calibration','Calibración','Patrón|Valor de referencia|Fecha|Incertidumbre');
E('acquisition','Adquisición de datos','Fuente|Intervalo|Unidad|Zona de muestreo');
E('import','Importación de datos','Archivo o fuente|Formato|Columna temporal|Unidad');
E('comparison-config','Selección de comparación','Fuentes|Parámetro|Intervalo|Referencia');
E('experiment','Diseño de ensayo','Variable|Niveles|Réplicas|Control|Semilla');
E('annotations','Observaciones','Instante|Sector|Nota|Adjunto','Trazabilidad');
E('marker','Marcadores','Nombre|Instante|Sector|Color','Trazabilidad');
R('origin','Origen y trazabilidad','Nodo de origen|Cultivo|Transferencia|Generación','Trazabilidad');
R('connections','Entradas y salidas','Fuentes|Destinos|Tipo de vínculo','Trazabilidad');
R('culture-age','Edad del cultivo','Inicio|Edad actual|Etapa');
R('purity','Pureza del cultivo','Pureza (%)|Método|Fuente|Instante');
R('viability','Viabilidad actual','Viabilidad (%)|Método|Fuente|Instante');
R('growth-rate','Tasa de crecimiento','Velocidad|Unidad|Intervalo|Fuente');
R('substrate-compatibility','Compatibilidad de sustratos','Sustratos|Criterio|Especie|Referencia');
R('optimal-conditions','Condiciones de referencia','Etapa|Variable|Rango|Fuente');
R('environment','Ambiente vinculado','Temperatura (°C)|Humedad relativa (%)|CO₂ (ppm)|Fuente');
R('colonization','Colonización','Cobertura (%)|Volumen colonizado (%)|Frente de crecimiento|Instante');
R('biomass','Biomasa','Masa seca|Masa húmeda|Unidad|Método');
R('water-balance','Balance de agua','Agua disponible|Entrada|Salida|Unidad');
R('water-retention','Retención de agua','Retención (%)|Capacidad|Método');
R('substrate-moisture','Humedad del sustrato','Humedad (%)|Base de cálculo|Método|Instante');
R('water-activity','Actividad de agua','Actividad (aw)|Temperatura (°C)|Método');
R('ph-reading','pH','pH actual|Método|Instante');
R('conductivity','Conductividad','Conductividad|Unidad|Temperatura|Método');
R('nutrient-balance','Balance de nutrientes','Disponibilidad|Consumo|Relación C:N|Fuente');
R('porosity','Porosidad y densidad','Porosidad (%)|Densidad|Unidad|Compactación');
R('degradation','Degradación del sustrato','Pérdida de masa (%)|Componente|Intervalo|Método');
R('surface-temperature','Temperatura de superficie','Temperatura (°C)|Centro|Borde|Fuente');
R('internal-temperature','Temperatura interna','Temperatura (°C)|Profundidad|Ubicación|Fuente');
R('gas-exchange','Intercambio gaseoso','CO₂|O₂|Flujo|Unidad|Fuente');
R('respiration','Respiración','Consumo de O₂|Producción de CO₂|Intervalo|Método');
R('evaporation','Evaporación y transpiración','Pérdida de agua|Unidad|Intervalo|Fuente');
R('condensation','Condensación','Cobertura|Punto de rocío|Diferencial térmico|Fuente');
R('contamination','Contaminación','Organismo|Área afectada (%)|Estado|Método');
R('competition','Competencia','Participantes|Zona de interacción|Ocupación|Instante');
R('symbiosis','Intercambio simbiótico','Participantes|Recurso|Dirección|Método');
R('stress','Respuesta al estrés','Tipo|Indicador|Intensidad|Intervalo');
R('genetic-profile','Perfil genético','Marcadores|Estado nuclear|Fuente|Identificación');
R('mating','Compatibilidad de apareamiento','Participantes|Tipo de apareamiento|Resultado|Fuente');
R('hyphal-network','Red hifal','Longitud|Ramificaciones|Conexiones|Unidad');
R('anastomosis','Anastomosis','Uniones|Conectividad|Sectores|Instante');
R('transport','Transporte interno','Recurso|Origen|Destino|Flujo');
R('hyphal-morphology','Morfología hifal','Diámetro|Longitud|Ramificación|Unidad');
R('morphology','Morfología','Dimensiones|Volumen|Simetría|Unidad','Lecturas',[
  ['Píleo','Diámetro|Curvatura|Espesor'],['Estípite','Longitud|Diámetro|Inclinación'],['Himenio','Tipo|Área|Densidad de estructuras']]);
R('tissue','Anatomía del tejido','Tejido|Espesor|Densidad|Fuente');
R('pigmentation','Pigmentación','Color|Distribución|Cambio temporal|Fuente');
R('orientation','Orientación y tropismos','Dirección de crecimiento|Ángulo|Estímulo|Instante');
R('development','Desarrollo','Estadio|Inicio|Duración|Siguiente hito');
R('primordia-count','Formación de primordios','Cantidad|Distribución|Inicio|Fuente');
R('aborts','Abortos y supervivencia','Cantidad|Proporción (%)|Instante|Fuente');
R('cluster','Distribución del racimo','Ejemplares|Separación|Solapamiento|Volumen');
R('yield','Rendimiento','Masa cosechada|Unidad|Oleada|Acumulado');
R('efficiency','Eficiencia biológica','Masa fresca de setas|Masa seca de sustrato|Eficiencia (%)|Fuente');
R('maturity','Madurez','Estadio|Criterio|Instante|Fuente');
R('sporulation','Esporulación','Cantidad|Tasa|Inicio|Fuente');
R('spore-morphology','Morfología de esporas','Dimensiones|Forma|Color|Unidad');
R('germination-rate','Germinación','Proporción (%)|Latencia|Medio|Método');
R('dispersal','Dispersión','Distancia|Dirección|Deposición|Instante');
R('spore-density','Densidad de esporas','Concentración|Unidad|Distribución|Método');
R('dormancy','Dormancia y reserva','Estado|Duración|Reserva|Fuente');
R('metabolites','Metabolitos','Compuesto|Concentración|Unidad|Método');
R('enzyme-activity','Actividad enzimática','Enzima|Actividad|Unidad|Método');
R('process-state','Estado del proceso','Inicio|Fase|Fin|Resultado registrado');
R('thermal-history','Historial térmico','Temperatura|Duración|Ubicación|Fuente');
R('material-balance','Balance de material','Entrada|Salida|Pérdida|Unidad');
R('dose-reading','Dosis aplicada','Cantidad|Unidad|Instante|Origen');
R('extraction-result','Resultado de extracción','Fragmentos|Área|Origen|Instante');
R('success','Éxito de la intervención','Resultado|Criterio|Fuente|Instante');
R('resource-use','Uso de recursos','Agua|Energía|Materiales|Intervalo');
R('measurements','Mediciones','Valor|Unidad|Instante|Ubicación|Fuente');
R('uncertainty','Calidad del dato','Incertidumbre|Calibración|Resolución|Fuente');
R('statistics','Estadística descriptiva','Muestras|Media|Dispersión|Intervalo');
R('time-comparison','Comparación temporal','Instante A|Instante B|Variación|Fuente');
R('replicate-comparison','Comparación de réplicas','Réplicas|Variable|Diferencia|Fuente');
R('linked-markers','Marcadores vinculados','Nombre|Instante|Sector|Origen','Trazabilidad');
R('record','Registro del proceso','Intervención|Instante|Autor|Fuente','Trazabilidad');
V('visualizer-2d','Visualizador 2D');V('visualizer-3d','Visualizador 3D');
V('network-view','Visualizador de red hifal');V('microscopy','Visualizador microscópico');
V('section-view','Sección e interior');V('spatial-view','Distribución espacial');
V('thermal-view','Mapa térmico');V('spore-view','Proyección de esporas');
E('tool','Herramienta','Herramienta');
R('composition-percent','Porcentajes de composición','Proporciones (%)');
E('usage','Uso','Frecuencia|Volumen por ciclo');
R('expected-rate','Tasa esperada','Colonización · %');
V('visualizer','Visualizador');V('visualizer-1','Visualizador 1');V('visualizer-2','Visualizador 2');

const COMMON=['origin','connections','schedule','annotations','marker','linked-markers','time-comparison'];
const BIO=['culture-age','purity','viability','growth-rate','environment','optimal-conditions','contamination'];
const PROCESS=['protocol','sampling','dose','process-state','success','material-balance','resource-use'];
const MATERIAL=['recipe','nutrition','substrate-structure','hydration','water-retention','substrate-moisture','water-activity','ph-reading','nutrient-balance','porosity','degradation'];
const MORPH=['morphology-config','morphology','tissue','pigmentation','orientation','development'];
export const CATALOG=[];
function group(category,label,rows){
  for(const [name,description,fields,modules=[],base='visualizer-2d',family='bio'] of rows){
    const extras=family==='process'?PROCESS:family==='material'?MATERIAL:family==='morph'?MORPH:family==='bio'?BIO:[];
    const id=normalize(name).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    CATALOG.push({id,name,category,group:label,description,fields:split(fields),baseModule:base,
      modules:[...new Set(['properties',base,...modules,...extras,...COMMON])],status:'catalogue'});
  }
}
group('Fungi','Identidad y cultivos',[
  ['Cepa','Identidad y origen de una cepa, sin restringir el catálogo a una especie.','Especie|Cepa|Origen|Sitio de recolección|Fecha de aislamiento',['genetics','genetic-profile','substrate-compatibility','crossing','thermal-response'],'inoculum'],
  ['Genoma','Perfil genético individual vinculado a una cepa o muestra.','Identificador|Organismo|Fuente de datos|Referencia',['genetics','genetic-profile','mating'],'microscopy','none'],
  ['Inóculo','Material biológico de partida con origen y cantidad propios.','Tipo|Origen|Cantidad|Unidad',['inoculum','container','germination'],'microscopy'],
  ['Cultivo madre','Cultivo de referencia del que se obtienen nuevas transferencias.','Identificador|Medio|Generación|Fecha de inicio',['container','storage','substrate-compatibility','genetic-profile']],
  ['Cultivo líquido','Micelio en un medio líquido con variables de agitación y aireación.','Medio|Volumen|Unidad|Fecha de inicio',['recipe','nutrition','fermentation','biomass','respiration','container'],'visualizer-3d'],
  ['Spawn','Sustrato colonizado que funciona como inóculo de otro cultivo.','Sustrato|Cantidad|Unidad|Contenedor',['inoculum','spawn-rate','colonization','mixing','substrate-moisture','storage'],'visualizer-3d'],
  ['Aislamiento monospórico','Cultivo individual derivado de una espora.','Identificador|Espora de origen|Medio|Fecha de inicio',['germination','germination-rate','genetics','mating'],'microscopy'],
  ['Cruce de cepas','Proceso individual de encuentro entre cultivos compatibles.','Progenitor A|Progenitor B|Método|Fecha de inicio',['crossing','mating','genetic-profile','anastomosis'],'network-view']
]);
group('Fungi','Micelio y estructuras vegetativas',[
  ['Micelio','Crecimiento de una red micelial en superficie o volumen.','Cultivo de origen|Medio|Dimensionalidad|Inicio',['growth-model','branching','colonization','biomass','hyphal-network','transport','respiration','section-view','thermal-response'],'network-view'],
  ['Hifa','Segmento hifal individual para estudiar extensión y ramificación.','Cultivo de origen|Sector|Orientación|Escala',['branching','hyphal-morphology','transport','orientation'],'microscopy'],
  ['Rizomorfos','Cordones miceliales con geometría y transporte propios.','Cultivo de origen|Sector|Medio|Inicio',['hyphal-network','transport','hyphal-morphology','biomass'],'network-view'],
  ['Anastomosis hifal','Encuentro y fusión de hifas como proceso independiente.','Hifa de origen A|Hifa de origen B|Sector|Inicio',['anastomosis','mating','hyphal-network','transport'],'network-view'],
  ['Clamidosporas','Estructuras de resistencia en especies que las desarrollan.','Cultivo de origen|Especie|Medio|Inicio',['dormancy','spore-morphology','germination','germination-rate'],'microscopy'],
  ['Esclerocio','Formación de un cuerpo de reserva en especies compatibles.','Cultivo de origen|Especie|Medio|Inicio',['dormancy','biomass','morphology','germination'],'visualizer-3d'],
  ['Biomasa','Producción de biomasa micelial con balance de material propio.','Cultivo de origen|Medio|Cantidad inicial|Unidad',['biomass','nutrition','nutrient-balance','fermentation','metabolites','enzyme-activity'],'visualizer-3d'],
  ['Biomaterial de micelio','Crecimiento de micelio en una matriz o molde.','Cultivo de origen|Matriz|Molde|Inicio',['geometry','substrate-structure','colonization','biomass','drying','porosity','section-view'],'visualizer-3d']
]);
group('Fungi','Fructificación y anatomía',[
  ['Fructificación','Proceso de transición y desarrollo reproductivo del cultivo.','Cultivo de origen|Etapa|Inicio|Criterio',['fruiting','targets','primordia-count','aborts','yield','efficiency'],'visualizer-3d'],
  ['Primordio','Desarrollo de un primordio individual, vinculado al cultivo.','Cultivo de origen|Identificador|Sector|Inicio',['fruiting','aborts','maturity',...MORPH],'visualizer-3d'],
  ['Seta','Desarrollo de un cuerpo fructífero individual.','Cultivo de origen|Identificador|Especie|Inicio',['fruiting','maturity','sporulation','yield','spore-view','section-view','thermal-response',...BIO],'visualizer-3d','morph'],
  ['Racimo','Desarrollo y distribución de varios ejemplares en un mismo cultivo.','Cultivo de origen|Identificador|Cantidad inicial|Inicio',['cluster','fruiting','primordia-count','aborts','yield','efficiency','section-view'],'visualizer-3d','morph'],
  ['Píleo','Estudio independiente del sombrero con referencia al ejemplar completo.','Seta de origen|Sector|Escala|Inicio',['maturity','section-view'],'visualizer-3d','morph'],
  ['Himenio','Estudio de la superficie fértil y su producción de esporas.','Seta de origen|Tipo|Sector|Inicio',['sporulation','spore-morphology','spore-view'],'microscopy','morph'],
  ['Estípite','Estudio independiente del pie y su orientación.','Seta de origen|Sector|Escala|Inicio',['gravity','mechanical','section-view'],'visualizer-3d','morph'],
  ['Velo parcial','Desarrollo del velo en especies que presentan esta estructura.','Seta de origen|Especie|Sector|Inicio',['maturity'],'visualizer-3d','morph'],
  ['Volva','Desarrollo de la volva en especies que presentan esta estructura.','Seta de origen|Especie|Sector|Inicio',['section-view'],'visualizer-3d','morph'],
  ['Indusio','Velo en red que cuelga bajo el sombrero en especies como el velo de novia.','Seta de origen|Especie|Sector|Inicio',['maturity'],'visualizer-3d','morph'],
  ['Oleada de fructificación','Una oleada individual con inicio, desarrollo y rendimiento propios.','Cultivo de origen|Número de oleada|Inicio|Fin',['fruiting','hydration','yield','efficiency','aborts','maturity'],'visualizer-3d']
]);
group('Fungi','Esporas y reproducción',[
  ['Esporas','Población de esporas con identidad y distribución propias.','Cultivo de origen|Tipo|Cantidad|Unidad',['spore-morphology','spore-density','viability','germination','germination-rate','dispersal'],'microscopy','none'],
  ['Esporada','Depósito de esporas procedente de un cuerpo fructífero.','Seta de origen|Superficie|Inicio|Duración',['spore-morphology','spore-density','sampling','storage'],'spatial-view','none'],
  ['Germinación de esporas','Proceso individual de germinación en un medio definido.','Esporas de origen|Medio|Inicio|Cantidad',['germination','germination-rate','genetic-profile','hyphal-morphology'],'microscopy'],
  ['Dispersión de esporas','Transporte y deposición de esporas en un ambiente.','Fuente|Ambiente|Inicio|Escala',['spore-release','airflow','dispersal','spore-density'],'spore-view','none']
]);
group('Fungi','Comunidades e interacciones',[
  ['Micobioma competidor','Comunidad fúngica que interactúa con el cultivo de referencia.','Organismos|Cultivo vinculado|Medio|Inicio',['organisms','interaction','competition','colonization','biomass'],'spatial-view'],
  ['Cocultivo','Cultivo conjunto de organismos seleccionados para un ensayo.','Participantes|Medio|Proporción inicial|Inicio',['organisms','interaction','competition','symbiosis','metabolites'],'spatial-view'],
  ['Micorriza','Interacción individual de un hongo con un hospedador vegetal.','Hongo|Hospedador|Tejido|Inicio',['host','interaction','symbiosis','colonization','nutrient-balance'],'visualizer-3d']
]);
group('Ambiente','Medios y recursos',[
  ['Sustrato','Medio de cultivo sólido, gelificado, líquido o leñoso (agar, base líquida, paja, aserrín, grano, tronco, compost): su tipo y su composición se configuran dentro del nodo.','Tipo|Cantidad|Unidad|Estado inicial',['inoculum','colonization','internal-temperature','section-view','surface-temperature','fermentation','respiration','gas-exchange','conductivity','inoculation-points'],'visualizer-3d','material'],
  ['Nutrientes','Fuente de nutrientes conectable a diferentes medios.','Tipo|Cantidad|Unidad|Dosificación',['recipe','nutrition','nutrient-balance','dose'],'spatial-view','none'],
  ['Agua','Agua usada en preparación, hidratación o riego.','Tipo de agua|Cantidad|Unidad|Fuente',['water-quality','dose','water-balance','conductivity','ph-reading'],'spatial-view','none'],
  ['Capa de cobertura','Cobertura independiente sobre un sustrato de cultivo.','Material|Espesor|Unidad|Aplicación',['casing','water-balance','colonization'],'visualizer-3d','material'],
  ['Suelo','Medio poroso para estudiar crecimiento e interacciones.','Tipo|Cantidad|Unidad|Profundidad',['casing','organisms','host','colonization','section-view'],'visualizer-3d','material']
]);
group('Ambiente','Espacios de cultivo',[
  ['Ambiente de cultivo','Dominio ambiental compartido por varios cultivos.','Nombre|Volumen|Unidad|Ubicación',['temperature-control','humidity-control','gas-control','airflow','lighting','environment','condensation'],'spatial-view','none'],
  ['Incubación','Ambiente de una etapa de crecimiento vegetativo.','Nombre|Volumen|Inicio|Duración',['temperature-control','humidity-control','gas-control','airflow','targets','environment'],'spatial-view','none'],
  ['Cámara de fructificación','Espacio ambiental para desarrollo de cuerpos fructíferos.','Nombre|Volumen|Unidad|Ubicación',['temperature-control','humidity-control','gas-control','airflow','lighting','targets','environment','condensation'],'visualizer-3d','none'],
  ['Microclima','Zona ambiental localizada dentro de un dominio mayor.','Ambiente de origen|Ubicación|Dimensiones|Inicio',['temperature-control','humidity-control','gas-control','airflow','surface-temperature','condensation'],'spatial-view','none']
]);
group('Ambiente','Variables físicas y químicas',[
  ['Temperatura','Campo térmico individual aplicable a un ambiente o cultivo.','Fuente|Ubicación|Unidad|Inicio',['temperature-control','thermal-program','surface-temperature','internal-temperature','thermal-history'],'thermal-view','none'],
  ['Humedad relativa','Humedad del aire, distinguida del contenido de agua del sustrato.','Fuente|Ubicación|Unidad|Inicio',['humidity-control','evaporation','condensation','measurements'],'spatial-view','none'],
  ['CO₂','Concentración y evolución de dióxido de carbono.','Fuente|Ubicación|Unidad|Inicio',['gas-control','gas-exchange','respiration','airflow','measurements'],'spatial-view','none'],
  ['O₂','Concentración y evolución de oxígeno.','Fuente|Ubicación|Unidad|Inicio',['gas-control','gas-exchange','respiration','airflow','measurements'],'spatial-view','none'],
  ['Luz','Campo de iluminación con intensidad, espectro y dirección.','Fuente|Ubicación|Unidad|Inicio',['lighting','orientation','measurements'],'spatial-view','none'],
  ['Flujo de aire','Circulación y renovación del aire en un dominio.','Ambiente|Dirección|Unidad|Inicio',['airflow','gas-exchange','evaporation','dispersal'],'spatial-view','none'],
  ['pH','Condición ácido-base aplicada a un medio individual.','Medio|Fuente|Inicio|Método',['ph-adjustment','ph-reading','dose','chemical'],'spatial-view','none'],
  ['Actividad de agua','Disponibilidad de agua en un medio, separada de su humedad total.','Medio|Fuente|Inicio|Método',['water-activity','substrate-moisture','hydration'],'spatial-view','none'],
  ['Gravedad y orientación','Escenario espacial, incluidos cultivos con crecimiento invertido.','Cultivo|Dirección|Inicio|Referencia',['gravity','orientation','geometry'],'visualizer-3d','none'],
  ['Presión ambiental','Presión del dominio ambiental, diferenciada del tratamiento térmico.','Ambiente|Fuente|Unidad|Inicio',['pressure-program','gas-exchange','measurements'],'spatial-view','none'],
  ['Estímulo mecánico','Intervención física localizada con intensidad y duración propias.','Cultivo|Zona|Inicio|Tipo',['mechanical','stress','orientation'],'visualizer-3d','none'],
  ['Estímulo químico','Escenario químico sobre un medio o cultivo seleccionado.','Compuesto|Medio|Inicio|Fuente',['chemical','dose','stress','metabolites'],'spatial-view','none']
]);
group('Ambiente','Organismos y alteraciones',[
  ['Contaminación','Alteración localizada con organismo, estado y trazabilidad propios.','Cultivo afectado|Organismo|Sector|Inicio',['organisms','contamination','competition','sampling','stress'],'spatial-view','none'],
  ['Comunidad bacteriana','Presencia e interacción de bacterias en un medio de cultivo.','Organismos|Medio|Abundancia inicial|Inicio',['organisms','interaction','competition','symbiosis','metabolites'],'microscopy','none'],
  ['Hospedador vegetal','Organismo vegetal conectado a un ensayo de interacción.','Especie|Edad|Tejido|Estado',['host','symbiosis','water-balance','nutrient-balance'],'visualizer-3d','none'],
  ['Plagas','Escenario de presencia y efecto de organismos sobre el cultivo.','Organismo|Cultivo afectado|Cantidad inicial|Inicio',['organisms','sampling','stress','measurements'],'spatial-view','none'],
  ['Estrés ambiental','Escenario individual de respuesta a una condición ambiental.','Cultivo|Factor|Inicio|Duración',['targets','temperature-control','humidity-control','chemical','mechanical','stress'],'spatial-view','none']
]);
group('Herramienta','Recipientes y soportes',[
  ['Placa de Petri','Recipiente de cultivo en superficie con propiedades propias.','Material|Forma|Tamaño',['container','openings','inoculum','colonization','surface-temperature','plate-gases','network-view']],
  ['Frasco de cultivo','Recipiente para medios sólidos o líquidos.','Material|Capacidad|Tamaño',['container','openings','geometry','inoculum','section-view'],'visualizer-3d','none'],
  ['Bolsa de cultivo','Contenedor con filtro, aberturas y volumen propio.','Material|Capacidad|Tamaño',['container','openings','geometry','condensation','section-view'],'visualizer-3d','none'],
  ['Bandeja de fructificación','Recipiente abierto o cubierto para un cultivo de fructificación.','Material|Forma|Tamaño',['container','casing','geometry','openings'],'visualizer-3d','none'],
  ['Biorreactor','Recipiente de proceso con agitación e intercambio gaseoso.','Material|Capacidad|Modo|Equipo',['container','fermentation','temperature-control','gas-control','ph-adjustment','biomass'],'visualizer-3d','none'],
  ['Molde de biomaterial','Soporte geométrico para crecimiento de un material micelial.','Material|Forma|Dimensiones|Cierre',['geometry','openings','substrate-structure','section-view'],'visualizer-3d','none']
]);
group('Herramienta','Preparación de materiales',[
  ['Mezcla de sustrato','Preparación de una combinación de materiales con balance propio.','Componentes|Cantidad|Unidad|Técnica',['recipe','mixing','substrate-structure'],'visualizer-3d','process'],
  ['Triturado','Reducción del tamaño de componentes del sustrato.','Material|Equipo|Tamaño objetivo|Inicio',['substrate-structure','porosity'],'visualizer-3d','process'],
  ['Hidratación','Aporte de agua a un material antes o durante el cultivo.','Material|Tipo de agua|Volumen|Unidad',['hydration','water-quality','drainage','substrate-moisture','water-balance'],'spatial-view','process'],
  ['Pasteurización','Tratamiento individual definido por su método y programa.','Método|Equipo|Material|Inicio',['thermal-program','thermal-history','drainage'],'thermal-view','process'],
  ['Esterilización','Tratamiento individual del material o recipiente.','Equipo|Material|Inicio|Método',['thermal-program','pressure-program','thermal-history'],'thermal-view','process'],
  ['Desinfección','Tratamiento de una superficie o instrumento identificado.','Superficie o instrumento|Método|Agente|Inicio',['cleaning','dose-reading'],'spatial-view','process'],
  ['Enfriamiento','Descenso térmico de un material con programa propio.','Material|Equipo|Inicio|Temperatura final (°C)',['thermal-program','thermal-history'],'thermal-view','process'],
  ['Llenado y sellado','Distribución del material y cierre de su recipiente.','Material|Contenedor|Cantidad|Unidad',['mixing','container','openings','geometry'],'visualizer-3d','process']
]);
group('Herramienta','Transferencias y cultivo',[
  ['Extracción','Obtención de un fragmento desde un cultivo sin perder su origen.','Técnica|Punto de extracción|Tamaño',['extraction-zone','extraction-result','viability','purity'],'spatial-view','process'],
  ['Inoculación','Aplicación de un inóculo sobre un medio receptor.','Técnica|Origen|Destino|Inicio',['inoculum','inoculation-points','spawn-rate','mixing','dose-reading'],'spatial-view','process'],
  ['Transferencia','Continuación de un cultivo en un medio o recipiente nuevo.','Origen|Destino|Técnica|Inicio',['inoculum','extraction-zone','extraction-result'],'spatial-view','process'],
  ['Aislamiento','Separación de una muestra para obtener un cultivo individual.','Origen|Medio receptor|Método|Inicio',['extraction-zone','extraction-result','purity','genetic-profile'],'microscopy','process'],
  ['Clonación de tejido','Inicio de un cultivo a partir de tejido de un ejemplar.','Ejemplar de origen|Tejido|Medio|Inicio',['extraction-zone','inoculum','purity','viability'],'microscopy','process'],
  ['Perforación de bolsa','Creación de aberturas físicas en un recipiente de cultivo.','Bolsa de origen|Herramienta|Inicio|Patrón',['openings','gas-exchange'],'visualizer-3d','process'],
  ['Inducción de fructificación','Intervención que cambia las condiciones de una etapa.','Cultivo|Método|Inicio|Duración',['fruiting','targets','thermal-program','lighting','airflow'],'visualizer-3d','process'],
  ['Aplicación de cobertura','Colocación de una capa sobre un sustrato seleccionado.','Sustrato|Material|Inicio|Espesor',['casing','hydration','substrate-moisture'],'visualizer-3d','process']
]);
group('Herramienta','Control ambiental',[
  ['Humidificación','Aporte de humedad al aire con equipo y uso propios.','Frecuencia|Volumen por ciclo|Tipo de agua',['humidity-control','water-quality','dose-reading','water-balance'],'spatial-view','process'],
  ['Riego','Aporte de agua dirigido al sustrato o cobertura.','Frecuencia|Volumen por ciclo|Tipo de agua',['hydration','water-quality','substrate-moisture','water-balance','drainage'],'spatial-view','process'],
  ['Ventilación','Intervención de renovación o circulación de aire.','Frecuencia|Duración|Caudal|Equipo',['airflow','gas-control','gas-exchange','evaporation'],'spatial-view','process'],
  ['Iluminación','Equipo y programa de aporte de luz.','Fotoperíodo|Intensidad|Distancia|Equipo',['lighting','resource-use'],'spatial-view','process'],
  ['Control térmico','Equipo y programa de calentamiento o enfriamiento.','Temperatura|Duración|Equipo',['temperature-control','thermal-program','thermal-history'],'thermal-view','process'],
  ['Filtración de aire','Proceso de filtración en una zona de trabajo o ambiente.','Equipo|Filtro|Caudal|Ubicación',['airflow','instrument','uncertainty'],'spatial-view','process']
]);
group('Herramienta','Cosecha y conservación',[
  ['Cosecha','Retiro de ejemplares o biomasa con cantidad e instante propios.','Cultivo|Técnica|Inicio|Oleada|Masa cosechada',['harvest-plan','yield','efficiency','maturity'],'visualizer-3d','process'],
  ['Secado','Reducción de agua de un material o cosecha.','Material|Método|Equipo|Inicio',['drying','water-balance','substrate-moisture','storage'],'spatial-view','process'],
  ['Conservación de cultivo','Mantenimiento de una muestra biológica entre usos.','Cultivo|Método|Inicio|Recipiente',['storage','viability','purity'],'microscopy','process'],
  ['Almacenamiento de cosecha','Conservación de material cosechado con condiciones propias.','Cosecha|Método|Inicio|Recipiente',['storage','water-balance','maturity'],'visualizer-3d','process'],
  ['Rehidratación','Aporte de agua a un cultivo o material tras una etapa.','Material|Método|Inicio|Tipo de agua',['hydration','drainage','water-balance','substrate-moisture'],'spatial-view','process']
]);
group('Herramienta','Medición y ensayos',[
  ['Sensor ambiental','Fuente individual de mediciones con ubicación y calibración.','Variable|Instrumento|Ubicación|Unidad',['instrument','calibration','acquisition','measurements','uncertainty'],'spatial-view','none'],
  ['Microscopía','Observación de una muestra con escala y resolución propias.','Muestra|Instrumento|Aumento|Instante',['instrument','calibration','sampling','hyphal-morphology','spore-morphology','measurements'],'microscopy','none'],
  ['Análisis de muestra','Ensayo de una muestra vinculada a su cultivo de origen.','Muestra|Método|Variable|Instante',['sampling','instrument','calibration','measurements','uncertainty','statistics'],'microscopy','none'],
  ['Registro experimental','Fuente de observaciones o datos importados del proceso real.','Cultivo|Fuente|Formato|Unidad',['import','acquisition','measurements','uncertainty','record'],'spatial-view','none'],
  ['Comparación de cultivos','Lectura conjunta de simulaciones o registros existentes.','Fuentes|Parámetro|Inicio|Fin',['comparison-config','statistics','replicate-comparison','measurements'],'spatial-view','none'],
  ['Ensayo de variantes','Configuración de un experimento con controles y réplicas.','Cultivo de referencia|Variable|Niveles|Réplicas',['experiment','comparison-config','replicate-comparison','statistics'],'spatial-view','none']
]);

 
 
export const CONTROL_DE={'Temperatura':'temperature-control','Humedad relativa':'humidity-control','CO₂':'gas-control','O₂':'gas-control','Luz':'lighting','Presión ambiental':'pressure-program','Iluminación':'lighting','Control térmico':'temperature-control','pH':'ph-adjustment','Flujo de aire':'airflow','Ventilación':'airflow'};
 
export const CONTROL_INICIAL={'CO₂':{'gas-control-0':'CO₂','gas-control-2':'ppm'},'O₂':{'gas-control-0':'O₂','gas-control-2':'%'},'Luz':{'lighting-1':'lx'},'Iluminación':{'lighting-1':'lx'},'Presión ambiental':{'pressure-program-1':'hPa'},'Flujo de aire':{'airflow-1':'m³/h'},'Ventilación':{'airflow-1':'m³/h'}};
 
for(const node of CATALOG){
  const profile=getDesignedProfile(node.name);
  node.baseModules=profile?.fixedModuleIds||profile?.moduleIds||[CONTROL_DE[node.name]||'properties',node.baseModule];
  node.fixedModules=profile?.fixedModuleIds||[];
  if(profile){node.fields=profile.fields;node.designed=true;node.designVariant=profile.id||profile.reference;}
  node.modules=[...new Set([...node.baseModules,...(profile?.moduleIds||[]),...designedVariants(node.name,{includeToolVariants:true}).flatMap(p=>p.moduleIds),...(CONTROL_DE[node.name]?['properties']:[]),...node.modules])];
}
export function getCatalogNode(name){return CATALOG.find(node=>node.name===name||node.id===name);}
export function getModuleOptions(name,variant){
  const node=getCatalogNode(name);if(!node)return [];
  const profile=getDesignedProfile(node.name,variant);
  return node.modules.map(id=>({...MODULES[id],...(id==='properties'?{fields:profile?.fields||node.fields}:{}),...profile?.overrides[id],fixed:Boolean(profile?.fixedModuleIds?.includes(id))}));
}
export function matchesCatalogNode(node,query){
  return normalize([node.name,node.category,node.group,node.description,...getModuleOptions(node.name).map(m=>m.title)].flatMap(t=>[t,globalThis.__en?.(t)??'']).join(' ')).includes(normalize(query.trim()));
}
 
export function catalogNameForNode(node){
  return node.catalogName||({'Primordios':'Primordio','Setas':'Seta'}[node.title])||node.title.replace(/\s+\d+$/,'');
}
