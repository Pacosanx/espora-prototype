 
 
 
 
 
 
 
 
 
 
 
 
const ORIGENES=['medicion','literatura','estimado'];

export const DERIVADOS=Object.freeze({
 'ambiente-vinculado':{
  entradas:['temperature-control','thermal-program','humidity-control','lighting','pressure-program','gas-control'],
  lectura:'environment',origen:'medicion',
  fuente:'Valor objetivo que fija el micólogo en un nodo de Ambiente conectado, directo o a través de otro nodo de ambiente (environment-link.js › linkedEnvironment). Para las setas, lo conectado a Fructificación, Primordio o Seta completa o reemplaza al ambiente del sustrato (app.js › ambienteDeFructificacion).',
  medicion:'plate-gases'},
 'gases-de-la-placa':{
  entradas:['plate-gases'],lectura:'environment',origen:'medicion',
  fuente:'O₂ y CO₂ medidos dentro de la placa; pisan al ambiente conectado (environment-link.js › containerGases).'},
 'balance-gases-placa':{
  entradas:['plate-gases'],lectura:null,origen:'estimado',
  fuente:'Permeabilidad del Parafilm (Amcor, literatura) + respiración del micelio estimada (RESPIRACION_PLACA); solo se muestra, no mueve la velocidad (plate-gas-model.js).',
  medicion:'plate-gases'},
 'cumplimiento-referencias':{
  entradas:['targets'],lectura:null,origen:'medicion',
  fuente:'Rango que fija el micólogo (Referencias por etapa) contra el valor del ambiente conectado o medido en la placa (environment-link.js › compareTargets). Sin constantes propias.'},
 'proporcion-spawn':{
  entradas:['spawn-rate'],lectura:null,origen:'medicion',
  fuente:'Masas de spawn y de sustrato que carga el micólogo: proporción = spawn / sustrato × 100 (spawn-rate.js). Aritmética sobre sus datos, sin constantes. No cambia la colonización: no hay efecto publicado que se cargue acá.'},
 'renovaciones-aire':{
  entradas:['airflow'],lectura:null,origen:'medicion',
  fuente:'Caudal que carga el micólogo / Volumen del nodo o del ambiente conectado (airflow.js). Solo conversiones de unidades exactas.'},
 'co2-ambiente':{
  entradas:['airflow'],lectura:null,origen:'estimado',
  fuente:'Balance estacionario: CO₂ exterior (AIRE_EXTERIOR) + masa de Sustrato/Spawn conectado × EMISION_CO2_SUSTRATO (Meilleur et al. 2023, Tabla 5: Chung 2021 en incubación; Jung y Son 2021 en fructificación) / caudal de «Circulación de aire» (room-co2.js). Solo se muestra: no pisa la consigna de CO₂ ni una medición.'},
  
 'conexiones-nodo':{entradas:[],deMapa:true,lectura:'connections',origen:'medicion',
  fuente:'Conexiones de entrada y salida del nodo en el mapa (trace-readings.js).'},
 'origen-nodo':{entradas:[],deMapa:true,lectura:'origin',origen:'medicion',
  fuente:'Cadena de primeras entradas hasta el cultivo de partida; cada Extracción o Inoculación en la cadena suma una generación (trace-readings.js).'},
 'sucesos-nodo':{entradas:['schedule','fruiting','harvest-plan'],lectura:'linked-markers',origen:'estimado',
  fuente:'Próximo suceso del cronograma ligado al nodo (o el último); «Micólogo» si su fecha la fijó el micólogo, «Calculado» si sale del cronograma (trace-readings.js).'},
 'edad-cultivo':{entradas:['schedule','fruiting'],lectura:'culture-age',origen:'estimado',
  fuente:'Desde la inoculación de ese medio en el cronograma hasta el instante actual; etapa con las fases del cronograma (trace-readings.js).'},
 'estado-proceso':{entradas:['schedule','fruiting'],lectura:'process-state',origen:'estimado',
  fuente:'Pendiente / en curso / hecho según los sucesos del cronograma ligados al nodo de proceso (trace-readings.js). El resultado lo registra el micólogo.'},
 'desarrollo-seta':{entradas:['schedule','fruiting'],lectura:'development',origen:'estimado',
  fuente:'Inicio de fructificación, primordios y setas adultas del cronograma (trace-readings.js).'},
  
 'balance-de-material':{entradas:[],propia:true,lectura:'material-balance',origen:'medicion',
  fuente:'Pérdida = entrada − salida, con las cantidades que escribe el micólogo (propias-readings.js). Sin constantes.'},
 'estadistica-descriptiva':{entradas:[],propia:true,lectura:'statistics',origen:'medicion',
  fuente:'Media, desvío estándar muestral y rango de las muestras que escribe el micólogo (propias-readings.js).'},
 'comparacion-temporal':{entradas:[],propia:true,lectura:'time-comparison',origen:'estimado',
  fuente:'Diferencia de colonización entre dos días del cronograma (propias-readings.js › cultivationAt).'},
 'condiciones-de-referencia':{entradas:['thermal-response'],lectura:'optimal-conditions',origen:'literatura',
  fuente:'Temperaturas cardinales de la cepa en base-de-datos/cepas o del nodo Cepa (propias-readings.js › modelFromFields).'},
 'madurez':{entradas:['schedule','fruiting'],lectura:'maturity',origen:'estimado',
  fuente:'Estadio y próximo hito de la fructificación según el cronograma (propias-readings.js). El criterio lo escribe el micólogo.'},
 'punto-rocio':{entradas:['temperature-control','humidity-control'],lectura:'condensation',origen:'literatura',
  fuente:'Fórmula de Magnus con los coeficientes de Alduchov y Eskridge 1996 (MAGNUS): punto de rocío y diferencial T − Td con la temperatura y la humedad del ambiente (condensation.js). La cobertura no se calcula.'},
 'rendimiento-cosecha':{
  entradas:['properties'],lectura:'yield',origen:'medicion',
  fuente:'«Masa cosechada» que pesa el micólogo (Propiedades de la Cosecha); el acumulado suma las cosechas del mismo Sustrato (harvest-yield.js).'},
 'eficiencia-biologica':{
  entradas:['properties'],lectura:'efficiency',origen:'medicion',
  fuente:'Definición de la literatura: masa fresca de setas / masa seca de sustrato × 100. Masa cosechada de la Cosecha y Cantidad del Sustrato aguas arriba declarado seco (harvest-yield.js). Sin constantes.'},
 'dosis-aplicada':{
  entradas:['spawn-rate'],lectura:'dose-reading',origen:'medicion',
  fuente:'Masa de spawn que carga el micólogo (Proporción de spawn), «Inicio» del nodo y nodo que le entra por conexión (dose-reading.js). Sin constantes.'},
 'humedad-sustrato':{
  entradas:['hydration'],lectura:'substrate-moisture',origen:'medicion',
  fuente:'Agua añadida (Hidratación) / (Cantidad del Sustrato conectado declarado seco + agua) × 100, base húmeda (substrate-moisture.js). Única constante: 1 mL de agua ≈ 1 g.'},
 'volumen-recipiente':{
  entradas:['geometry','container'],lectura:null,origen:'medicion',
  fuente:'Forma y dimensiones que carga el micólogo: cilindro π·(d/2)²·h, prisma l·a·h, esfera π·d³/6 (geometry-volume.js). Se contrasta con el volumen escrito o, si no hay, con la Capacidad del Contenedor. Material, cierre y filtro del Contenedor siguen sin modelo de gases (falta la fuga por cierre/filtro). No llega a la placa (plateSpec usa el tamaño del nodo Placa de Petri).'},
 'ph-medio':{
  entradas:['ph-adjustment','water-quality','inoculum'],lectura:'ph-reading',origen:'literatura',
  fuente:'COMPONENTES, AGENTES_PH y CAPACIDAD_TAMPON de componentes.js (medium-model.js › mediumPH).',
  medicion:'water-quality'},
 'conductividad-agua':{
  entradas:['water-quality'],lectura:'conductivity',origen:'literatura',
  fuente:'AGUAS de componentes.js (water-model.js).',medicion:'water-quality'},
 'relacion-cn':{
  entradas:['inoculum'],lectura:'nutrient-balance',origen:'literatura',
  fuente:'COMPONENTES y SUSTRATOS de componentes.js (medium-model.js › recipeCN).'},
 'respuesta-termica':{
  entradas:['thermal-response'],lectura:null,origen:'literatura',
  fuente:'Parámetros de la cepa en base-de-datos/cepas (thermal-model.js); la Respuesta al ambiente del nodo Cepa los reemplaza por medidas propias.',
  medicion:'thermal-response'},
 'velocidad-micelio':{
  entradas:['thermal-response','plate-gases','temperature-control','humidity-control','gas-control','lighting','inoculum'],
  lectura:'growth-rate',origen:'literatura',
  fuente:'Hoa y Wang 2015 (plate-growth.js, PLATE_GROWTH_REFERENCE); arranque por tipo de inóculo (INOCULUM_LAG).',
  medicion:'thermal-response'},
 'cronograma-cultivo':{
  entradas:['thermal-response','schedule','temperature-control','humidity-control','fruiting','harvest-plan'],
  lectura:'colonization',origen:'estimado',
  fuente:'Duraciones de referencia de la cronología de PO-W-24 y rangos UF/IFAS y Cornell (cultivation-scenario.js). En el proyecto nuevo, el «Inicio» de Fructificación y de Inoculación y el «Instante» del Criterio de cosecha que escribe el micólogo fijan esas acciones (si no, el «Inicio» del Programa temporal del nodo o de sus propiedades) (app.js › scenarioFromNodes); lo que sigue se calcula desde ahí.'},
 'morfologia-seta':{
  entradas:['thermal-response','temperature-control','humidity-control','gas-control','lighting'],
  lectura:'morphology',origen:'estimado',
  fuente:'Reglas simuladas de la cepa (morfologia.js); sin medición publicada.'},
 'contaminacion':{
  entradas:['contamination-experiment'],lectura:'contamination',origen:'estimado',
  fuente:'Modelo de hipótesis de competencia (contamination-model.js); sin medición.'}
});

const INFORMATIVO='Registro o trazabilidad por diseño: se guarda y se muestra, no cambia ninguna simulación.';
const sinModelo=motivo=>({clase:'pendiente',motivo});
const alimenta=(...ids)=>({clase:'alimenta',alimenta:ids});
const info=(motivo=INFORMATIVO)=>({clase:'informativo',motivo});

export const EDITABLES=Object.freeze({
  
 'temperature-control':alimenta('ambiente-vinculado','velocidad-micelio','cronograma-cultivo','morfologia-seta','punto-rocio'),
 'thermal-program':alimenta('ambiente-vinculado'),
 'humidity-control':alimenta('ambiente-vinculado','velocidad-micelio','cronograma-cultivo','morfologia-seta','punto-rocio'),
 'lighting':alimenta('ambiente-vinculado','velocidad-micelio','morfologia-seta'),
 'pressure-program':alimenta('ambiente-vinculado'),
 'gas-control':alimenta('ambiente-vinculado','velocidad-micelio','morfologia-seta'),
 'plate-gases':alimenta('gases-de-la-placa','balance-gases-placa','velocidad-micelio'),
 'schedule':alimenta('cronograma-cultivo','sucesos-nodo','edad-cultivo','estado-proceso','desarrollo-seta','madurez'),
 'thermal-response':alimenta('condiciones-de-referencia','respuesta-termica','velocidad-micelio','cronograma-cultivo','morfologia-seta'),
 'ph-adjustment':alimenta('ph-medio'),
 'water-quality':alimenta('ph-medio','conductividad-agua'),
 'inoculum':alimenta('velocidad-micelio','ph-medio','relacion-cn'),
 'contamination-experiment':alimenta('contaminacion'),
  
  
 'properties':alimenta('rendimiento-cosecha','eficiencia-biologica'),'annotations':info(),'marker':info(),'instrument':info(),'calibration':info(),
 'acquisition':info(),'import':info(),'comparison-config':info(),'experiment':info(),'tool':info(),'usage':info(),
 'genetics':info(),'crossing':info(),'organisms':info(),'host':info(),'interaction':info(),
  
 'recipe':sinModelo('La composición del medio se lee del nodo Nutrientes, no de este módulo genérico.'),
 'nutrition':sinModelo('Fuente de C y N no entra en medium-model.js (recipeCN usa COMPONENTES).'),
 'geometry':alimenta('volumen-recipiente'),
 'container':alimenta('volumen-recipiente'),
 'targets':alimenta('cumplimiento-referencias'),
 'protocol':info('Procedimiento escrito: registro por diseño para replicar el proceso (el reporte lo usa), no un parámetro de la simulación.'),
 'dose':sinModelo('Dosis sin efecto en el medio.'),
 'sampling':sinModelo('Muestreo no genera mediciones.'),
 'extraction-zone':sinModelo('La zona de extracción no se une a la colonización.'),
 'inoculation-points':sinModelo('Puntos de inóculo no alteran el frente de crecimiento.'),
 'spawn-rate':alimenta('proporcion-spawn','dosis-aplicada'),
 'mixing':sinModelo('Mezcla y compactación no alimentan porosidad ni gases.'),
 'hydration':alimenta('humedad-sustrato'),
 'drainage':sinModelo('Drenaje no alimenta la retención de agua.'),
 'cleaning':sinModelo('Limpieza no reduce la contaminación inicial.'),
 'openings':sinModelo('Aberturas y sellado no alimentan el intercambio de gases: no hay tasa publicada de intercambio por filtro de bolsa (los fabricantes solo dan el poro, 0,2 µm; la patente US 5230430 da un ensayo Gurley a presión, de 0,01 a 20 cc/s·in², que no se traslada a la difusión real).'),
 'harvest-plan':alimenta('cronograma-cultivo','sucesos-nodo'),
 'storage':sinModelo('Conservación sin efecto.'),
 'drying':sinModelo('Secado sin efecto.'),
 'substrate-structure':sinModelo('Estructura del sustrato no alimenta porosidad ni aireación.'),
 'casing':info('En VN-07 el espesor y la humedad se muestran (superficie del cultivo en el visor de conjunto y curva de humedad); no cambian la fructificación.'),
 'airflow':alimenta('renovaciones-aire','co2-ambiente'),
 'gravity':sinModelo('Orientación sin efecto en la morfología.'),
 'mechanical':sinModelo('Estímulo mecánico sin efecto en la fructificación.'),
 'chemical':sinModelo('Estímulo químico sin efecto en la fructificación.'),
 'germination':sinModelo('Condiciones de germinación sin efecto en la tasa.'),
 'growth-model':sinModelo('Modelo de crecimiento elegido no cambia el motor.'),
 'branching':sinModelo('Ramificación no alimenta la red hifal.'),
 'fruiting':alimenta('madurez','cronograma-cultivo','sucesos-nodo','edad-cultivo','estado-proceso','desarrollo-seta'),
 'morphology-config':sinModelo('Escala y variación no alimentan morfologia.js.'),
 'spore-release':sinModelo('Liberación de esporas sin efecto.'),
 'fermentation':sinModelo('Fermentación sin efecto.')
});

export const ORIGENES_VALIDOS=ORIGENES;

 
 
const LECTURAS_CALCULADAS=new Set(Object.values(DERIVADOS).map(d=>d.lectura).filter(Boolean));
 
export const esMedible=item=>!!item&&item.kind==='reading'&&!item.surface&&item.id!=='properties'&&item.fields?.length>0&&!LECTURAS_CALCULADAS.has(item.id);
export function notaDeModulo(item){
 if(!item||item.surface||item.id==='properties')return null;
 if(item.kind==='editable'){
  const clase=EDITABLES[item.id]?.clase;
  if(clase==='informativo')return 'Dato de registro: se guarda y se muestra, no cambia la simulación.';
  if(clase==='pendiente')return 'Todavía no modifica la simulación.';
  return null;
 }
 return esMedible(item)?'Se completa con tu medición. Se guarda con el nodo y no cambia la simulación.':null;
}

 
 
 
 
const REGISTRO_BASE='Se guarda para replicar el proceso; no cambia ninguna simulación.';
const registro=(motivo=REGISTRO_BASE)=>({clase:'informativo',motivo});
const ESTERILIZACION=sinModelo('El modelo de contaminación todavía no parte de la esterilización: no hay carga inicial que reducir.');
export const CAMPOS_SIN_EFECTO=Object.freeze({
 'sterilization-time':ESTERILIZACION,'sterilization-pressure':ESTERILIZACION,'sterilization-size':registro(),
 'sterilization2-1':ESTERILIZACION,'sterilization2-2':ESTERILIZACION,'sterilization2-3':registro(),
 'petri-material':registro(),'strain-site':registro('Trazabilidad de la cepa: se guarda y se muestra, no cambia la simulación.'),
 'nutrients-0':registro('Nombre del medio: la composición sale del módulo Composición.'),'nutrients-3':sinModelo('La dosificación no entra en el modelo del medio.'),
 'spawn-2':sinModelo('El contenedor del Spawn no entra en el volumen ni en los gases.'),'spawn-3':registro(),'spawn-4':registro(),
 'humid-0':registro('La humedad la fija el Ambiente conectado; el equipo se registra para replicar.'),'humid-2':registro(),'humid-small-2':registro(),
 'humid-3':sinModelo('La cobertura no se calcula.'),'humid-small-3':sinModelo('La cobertura no se calcula.'),
 'inoculation1-0':registro(),'inoculation1-2':sinModelo('Los fragmentos de inóculo no alteran el frente de crecimiento.'),
 'inoculation1-3':sinModelo('La técnica de siembra no alimenta la colonización.'),'inoculation2-0':sinModelo('La técnica de siembra no alimenta la colonización.'),
 'extraction-0':registro(),'extraction-2':registro(),'extraction-3':sinModelo('La zona de extracción no se une a la colonización.')
});
 
export function notaDeCampo(clave){
 const campo=CAMPOS_SIN_EFECTO[clave];if(!campo)return null;
 return {texto:campo.clase==='informativo'?'Dato de registro: se guarda y se muestra, no cambia la simulación.':'Todavía no modifica la simulación.',motivo:campo.motivo,detalle:campo.motivo===REGISTRO_BASE?null:campo.motivo,clase:campo.clase};
}

 
 
 
 
 
export const PROPIEDADES_DE_REGISTRO=Object.freeze(new Set([
 'Abundancia inicial','Agente','Ambiente de origen','Aplicación','Aumento','Bolsa de origen','Cantidad inicial',
 'Capacidad','Caudal','Cierre','Cobertura','Componentes','Compuesto','Contenedor','Criterio','Cultivo',
 'Cultivo afectado','Cultivo de origen','Cultivo de referencia','Cultivo vinculado','Destino','Dimensionalidad',
 'Dimensiones','Dirección','Distancia','Dosificación','Edad','Ejemplar de origen','Equipo','Escala','Espesor',
 'Espora de origen','Esporas de origen','Etapa','Factor','Fecha de aislamiento','Fecha de inicio','Filtro','Fin',
 'Forma','Formato','Fotoperíodo','Frecuencia','Fuente','Fuente de datos','Fuentes','Generación','Hifa de origen A',
 'Hifa de origen B','Hongo','Hospedador','Instante','Instrumento','Intensidad','Matriz','Medio','Medio receptor',
 'Método','Modo','Molde','Muestra','Niveles','Nombre','Número de oleada','Organismo','Organismos','Orientación',
 'Parámetro','Participantes','Patrón','Presión','Profundidad','Progenitor A','Progenitor B','Proporción inicial',
 'Punto de extracción','Recipiente','Referencia','Réplicas','Sector','Seta de origen','Sitio de recolección',
 'Superficie','Superficie o instrumento','Tamaño objetivo','Tejido','Temperatura final (°C)','Tiempo','Tipo de agua',
 'Ubicación','Variable','Volumen por ciclo','Zona'
]));
export function notaDePropiedad(rotulo){
 return PROPIEDADES_DE_REGISTRO.has(String(rotulo??'').trim())?{texto:'Dato de registro: se guarda y se muestra, no cambia la simulación.',motivo:REGISTRO_BASE,detalle:null,clase:'informativo'}:null;
}
