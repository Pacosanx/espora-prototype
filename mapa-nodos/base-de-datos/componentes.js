 
 
 
 
export const ORIGENES=Object.freeze(['medicion','literatura','estimado']);
const lit=(valor,fuente,extra={})=>({valor,origen:'literatura',fuente,...extra});
const est=(valor,fuente,extra={})=>({valor,origen:'estimado',fuente,...extra});

 
export const COMPONENTES=Object.freeze({
 'Agar-agar':{rol:'gelificante',
  ph:lit(6.75,'Gel al 1,5 %: pH 6,0–7,5 (Oxoid LP0011; Neogen bacteriological agar; Sigma-Aldrich 05039). Valor = punto medio.',{min:6,max:7.5}),
  carbono:est(40,'Polisacárido de galactosa (agarosa ≈ 47 % de C); el agar comercial lleva sulfatos y sales, por eso se baja.'),
  nitrogeno:lit(.125,'HiMedia CR301: nitrógeno total ≤ 0,125 %. Es una cota superior.')},
 'Dextrosa':{rol:'azúcar',
  ph:lit(6,'Sigma-Aldrich 49139 (D-glucosa anhidra): pH 5,0–7,0 en solución 1 M a 25 °C. Valor = punto medio.',{min:5,max:7}),
  carbono:lit(40.01,'Fórmula molecular C6H12O6 (glucosa anhidra): 72,06 / 180,16.'),
  nitrogeno:lit(0,'Fórmula molecular C6H12O6: no contiene nitrógeno.')},
 'Extracto de malta':{rol:'extracto',
  ph:lit(5.4,'Oxoid LP0039: pH 5,4 ± 0,4 en solución al 3 %.',{min:5,max:5.8}),
  carbono:est(40,'Maltosa ≥ 60 % (maltosa = 42,1 % de C) más proteína y otros solutos; sin análisis elemental hallado.'),
  nitrogeno:lit(.9,'Oxoid LP0039: nitrógeno total ≤ 1,5 %; certificado de un lote: 0,9 %.')},
 'Peptona':{rol:'proteína',
  ph:lit(7,'Difco/BBL Bacto Peptone: pH 6,8–7,2 en solución al 1 %. Valor = punto medio.',{min:6.8,max:7.2}),
  carbono:est(45,'Péptidos y aminoácidos (≈ 50 % de C) con sales y cenizas; sin análisis elemental hallado.'),
  nitrogeno:lit(12,'Neogen, peptona bacteriológica: nitrógeno total 12 % ± 0,5.')},
 'Agua destilada':{rol:'solvente',
  ph:null,
  carbono:lit(0,'Fórmula molecular H2O.'),nitrogeno:lit(0,'Fórmula molecular H2O.')}
});
 
export const RECETA_NUTRIENTES=Object.freeze(['Agar-agar','Dextrosa','Extracto de malta','Peptona']);

 
export const SUSTRATOS=Object.freeze({
 'Paja de trigo, pasteurizada':{ph:est(7.3,'Valor del ejemplo PO-W-2024 (no medido). Reemplazar por una medición con pH-metro.')}
});

 
 
 
export const AGUAS=Object.freeze({
 'Agua destilada':{
  ph:lit(6.5,'ASTM D1193 (agua reactiva) tipo IV: pH 5,0–8,0. Valor = punto medio del rango permitido.',{min:5,max:8}),
  conductividad:lit(5,'ASTM D1193 tipo IV: conductividad máxima 5,0 µS/cm a 25 °C. Es el límite, no el valor típico.',{cota:'max'})},
 'Agua de red':{
  ph:lit(7.5,'Código Alimentario Argentino, art. 982 (compilación 2024, Res. Conj. SCS y SAGyP 33/2023): pH 6,0–9,0. Valor = punto medio; el agua real depende de la localidad.',{min:6,max:9}),
  conductividad:null},
 'Agua filtrada':{ph:null,conductividad:null,nota:'Depende del agua de origen y del filtro: sin dato general.'},
 'Agua esterilizada':{ph:null,conductividad:null,nota:'Depende del agua de origen: esterilizar no fija el pH ni la conductividad.'}
});

 
 
export const AGENTES_PH=Object.freeze({
 'Ácido clorhídrico (HCl)':{signo:-1,equivalentes:1,masaMolar:36.46,fuente:'Fórmula HCl (ácido fuerte, 1 H⁺).'},
 'Ácido cítrico':{signo:-1,equivalentes:1,masaMolar:192.12,fuente:'Fórmula C6H8O7 anhidro; se cuenta 1 H⁺ efectivo (pKa1 = 3,13), no los tres.'},
 'Ácido láctico':{signo:-1,equivalentes:1,masaMolar:90.08,fuente:'Fórmula C3H6O3 (1 H⁺, pKa = 3,86).'},
 'Hidróxido de sodio (NaOH)':{signo:1,equivalentes:1,masaMolar:40,fuente:'Fórmula NaOH (base fuerte, 1 OH⁻).'},
 'Carbonato de calcio':{signo:1,equivalentes:2,masaMolar:100.09,fuente:'Fórmula CaCO3 (neutraliza 2 H⁺).'},
 'Bicarbonato de sodio':{signo:1,equivalentes:1,masaMolar:84.01,fuente:'Fórmula NaHCO3 (1 H⁺).'}
});
 
 
 
 
 
const FORMA='Forma ilustrativa: sin curva publicada hallada para la cepa. La reemplaza la curva medida del módulo «Respuesta al ambiente».';
export const RESPUESTAS_AMBIENTE=Object.freeze({
 humedad:est({base:.4,pendiente:.6,desde:50,rango:50},`${FORMA} 50 % → 0,4; 100 % → 1.`),
 co2:est({base:1,caida:.6,desde:400,rango:3600},`${FORMA} 400 ppm → 1; 4000 ppm → 0,4.`),
 luz:est({base:.5,pendiente:.5,rango:1000},`${FORMA} 0 lx → 0,5; 1000 lx → 1 (desarrollo de la seta).`),
 luzMicelio:est({caida:.2,rango:1000},`${FORMA} El micelio se incuba en oscuridad; la luz lo inhibe levemente.`),
 oxigeno:est({umbral:5,aire:20.9},'Umbral de O₂ de 5 % sin dato hallado (estimado); 20,9 % es el O₂ del aire seco.'),
 presionNivelMar:lit(1013.25,'Atmósfera estándar internacional (ISA): 1013,25 hPa.')
});
 
export const VELO_DE_NOVIA=Object.freeze({
 horasHuevo:est(6,'Del huevo maduro a la emergencia del pie. Sin fuente hallada: valor simulado para que el recorrido tenga un comienzo.'),
 horasDespliegue:lit(12,'De la emergencia al velo desplegado se citan 10–15 h (Wikipedia, «Phallus indusiatus», que cita a Chang & Miles 2004). Valor = dentro del rango.',{min:10,max:15}),
 curvaHumedadVelo:est('40:0.35; 60:0.55; 80:0.85; 92:1; 98:1.03','Humedad del aire → ancho del velo, relativo a la referencia. Regla simulada: con aire seco el indusio se despliega menos.'),
 curvaTemperaturaVelo:est('16:0.8; 24:1; 28:0.95; 32:0.7','Temperatura → ancho del velo, relativo a la referencia. Regla simulada.'),
  
 horasRetraso:est(Object.freeze([0,3,1.5,4.5,2.5,5,3.5]),'Horas de referencia que cada huevo está por detrás del primero. Sin medición: simulado. La Seta 1 es el ejemplar que siguen el mapa, la línea de tiempo y el visor individual.'),
 escalas:est(Object.freeze([1,.9,.96,.84,.93,.8,.88]),'Tamaño de cada ejemplar respecto de la Seta 1. Sin medición: simulado.'),
 densidadSuelo:est(.6,'Suelo suelto con materia orgánica, kg por litro. Sin fuente hallada: simulado. Con la masa y el espesor del nodo Suelo da la superficie del cultivo.'),
 densidadSustrato:est(.5,'Aserrín húmedo colonizado, kg por litro. Sin fuente hallada: simulado. Con la masa del nodo Sustrato da la altura del bloque.'),
 alturaSinSuelo:est(5,'Altura del bloque en cm cuando no hay capa de suelo conectada. Simulado.'),
 proporcionCultivo:est(1.25,'Largo sobre ancho del cultivo. Simulado.')
});
 
 
 
const hourDay=(day,hour='00:00')=>day+Number(hour.split(':')[0])/24+Number(hour.split(':')[1])/1440;
const CRONOLOGIA='Cronología autorizada de PO-W-24 (30/09/2026); es del ejemplo, no una medición del usuario.';
export const DURACIONES_REFERENCIA=Object.freeze({
 platePins:est(7,`De placa completa a primordios en agar. ${CRONOLOGIA}`),
 grain:est(hourDay(30,'08:00')-hourDay(15,'09:00'),`Colonización del grano (spawn). ${CRONOLOGIA} Rango UF/IFAS SS663: 10–20 días.`),
 bulk:est(hourDay(46,'08:00')-hourDay(30,'09:00'),`Colonización del Sustrato 3. ${CRONOLOGIA} Rango Cornell: 14–28 días.`),
 pins:est(hourDay(50)-hourDay(46,'09:00'),`Del inicio de fructificación a los primeros primordios. ${CRONOLOGIA}`),
 adult:est(hourDay(56,'12:00')-hourDay(50),`De los primeros primordios a setas adultas. ${CRONOLOGIA}`),
 transfer:est(1/24,'Protocolo del ejemplo: la acción siguiente se hace una hora después de que el paso previo esté listo.')
});
 
export const INOCULOS=Object.freeze({
 'Tejido de carpóforo':est({viability:74,growth:Object.freeze([.2,1.2,2.8,4.7,6.2,7.9,9.2,10.3,11.2])},'Dato ilustrativo de muestra; se reemplaza con la «Viabilidad medida» del micólogo.'),
 'Micelio vegetativo':est({viability:92,growth:Object.freeze([.3,1.8,3.5,5.5,7.1,8.5,10,11,11.8])},'Dato ilustrativo de muestra; se reemplaza con la «Viabilidad medida» del micólogo.'),
 'Esporas':est({viability:68,growth:Object.freeze([0,.5,1.8,3.4,5.1,6.8,8.2,9.4,10.4])},'Dato ilustrativo de muestra; se reemplaza con la «Viabilidad medida» del micólogo.')
});
 
 
const SIMULADO='Regla simulada: plausible para Pleurotus pero sin medición ni fuente publicada. La reemplaza el perfil de la cepa.';
export const SUSTRATOS_MORFOLOGIA=Object.freeze({
 paja:est({label:'Paja',size:.9,yield:1},SIMULADO),
 aserrin:est({label:'Aserrín',size:1.05,yield:1},SIMULADO),
 cafe:est({label:'Café',size:.85,yield:.9},SIMULADO),
 coco:est({label:'Fibra de coco',size:.95,yield:.95},SIMULADO),
 grano:est({label:'Grano',size:.95,yield:1.1},SIMULADO)
});
export const PERFIL_MORFOLOGICO_DEFECTO=est({base:{stipeLength:35,stipeWidth:12,capDiameter:80,perKg:8,shape:'Ostra'},reference:{co2:980,humidity:88,light:500,temperature:19}},
 `Perfil genérico tipo Pleurotus cuando la Cepa no trae morfología. ${SIMULADO}`);
export const RESPUESTAS_MORFOLOGIA=Object.freeze({
 co2Stipe:est({base:1,pendiente:.9,desde:400,rango:4600},`CO₂ → largo del pie. ${SIMULADO}`),
 co2Cap:est({base:1,pendiente:-.6,desde:400,rango:4600},`CO₂ → sombrero. ${SIMULADO}`),
 lightCap:est({base:.5,pendiente:.6,desde:0,rango:1000},`Luz → sombrero. ${SIMULADO}`),
 humidityCap:est({base:.5,pendiente:.55,desde:60,rango:40},`Humedad → sombrero. ${SIMULADO}`),
 temperaturePrimordia:est({optimo:19,ancho:10,piso:.05},`Temperatura → primordios. ${SIMULADO}`)
});
 
 
 
 
export const PERMEABILIDAD_SELLADO=Object.freeze({
 'Parafilm':lit({o2:300,co2:1200,unidad:'cm³/(m²·día)',temperatura:23,humedadRelativa:0},
  'Amcor, ficha técnica Parafilm M (https://www.amcor.com/products/technical-applications/sealing-films-wraps/parafilm-lab): O₂ 300 y CO₂ 1200 cm³/(m²·día) a 23 °C y 0 % HR. Dato de fabricante.')
});
 
 
 
 
 
export const RESPIRACION_PLACA=est({co2MlPorCm2Dia:.006,cocienteRespiratorio:1},
 'Estimado de orden de magnitud (~0,4 mL de CO₂ por placa de 90 mm y día, colonizada); sin tasa publicada hallada para agar en placa. Cociente respiratorio 1: el O₂ consumido iguala al CO₂ producido.');
export const GEOMETRIA_SELLADO=est({profundidadAgarMm:4,bandaMm:10},
 'Estimado: 4 mm de agar (~25 mL en placa de 90 mm) y una banda de Parafilm de 10 mm de ancho alrededor del borde. Ajustar a la placa real.');
export const AIRE_EXTERIOR=lit({o2Pct:20.9,co2Ppm:400},'Aire exterior: 20,9 % de O₂ (aire seco) y ~400 ppm de CO₂ (valor de referencia aproximado; el real depende del lugar).');
 
 
 
export const EMISION_CO2_SUSTRATO=Object.freeze({
 incubacion:lit({ugPorSegKg:53.5,tMin:20,tMax:25},'Pleurotus ostreatus en incubación sobre sustrato de roble, 20–25 °C: 53,5 µg CO₂·s⁻¹·kg⁻¹ (Chung 2021, tesis U. de Arizona, citada en Meilleur et al. 2023, Tabla 5).'),
 fructificacion:lit({puntos:Object.freeze([[18,108.8],[21,129.1],[24,150.8]])},'Pleurotus eryngii (king oyster) en fructificación, 85 % HR: 108,8 / 129,1 / 150,8 µg CO₂·s⁻¹·kg⁻¹ a 18 / 21 / 24 °C (Jung y Son 2021, en Meilleur et al. 2023, Tabla 5). Otra especie del género: aproximación para P. ostreatus.')
});
 
 
export const MAGNUS=lit({a:17.625,b:243.04,tMin:-40,tMax:50},'Alduchov y Eskridge 1996, «Improved Magnus form approximation of saturation vapor pressure», J. Appl. Meteor. 35:601–609: a = 17,625; b = 243,04 °C (−40 a 50 °C).');
 
export const DENSIDAD_CO2=lit(1.83,'Gas ideal a 20 °C y 1013 hPa: 44,01 g/mol / 24,04 L/mol ≈ 1,83 g/L.');
 
 
export const PLACA_REFERENCIA=lit({diameterMm:90,heightMm:15,shape:'Circular'},'Hoa y Wang 2015 crecen el micelio en placas de 90 mm; 15 mm es la altura habitual de una placa comercial de 90 mm.');
 
 
export const EXPOSICION_CONTAMINACION=est({tasaPorMinuto:{flow:.035,box:.15,bench:.75},herramientaSinEsterilizar:.6,umbral:.34,cargaBase:.3,cargaPendiente:.5},
 'Estimado cualitativo: ordena flujo laminar < caja de aire quieto < mesa abierta, sin conteos de contaminación publicados que lo calibren.');
export const CAPACIDAD_TAMPON=est(.02,'Sin dato publicado hallado para estos medios. Se mide titulando una muestra: mol añadidos por litro / cambio de pH.');
