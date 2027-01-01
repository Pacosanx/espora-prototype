 
 
 
 
const toNumber=text=>{const match=String(text??'').replace(',','.').match(/-?\d+(?:\.\d+)?/);return match?Number(match[0]):null;};
const gas=text=>/co\s*[2₂]/i.test(text)?'co2':/o\s*[2₂]/i.test(text)?'o2':null;
 
 
const UNIDADES={
  co2:[[/ppm/i,1],[/%/,10000]],o2:[[/%/,1],[/ppm/i,.0001]],
  light:[[/\b(klx|klux)\b/i,1000],[/\b(lx|lux)\b/i,1]],
  pressure:[[/hpa|mbar/i,1],[/kpa/i,10],[/mmhg|torr/i,1.33322387415],[/\batm\b/i,1013.25],[/\bbar\b/i,1000],[/\bpa\b/i,.01]]
};
const convertir=(value,parameter,texto,unidad)=>{
  if(value===null||value===undefined)return value;
  const de=t=>UNIDADES[parameter].find(([patron])=>patron.test(String(t??'')))?.[1];
  const factor=de(texto)??de(unidad)??1;
  return factor===1?value:Number((value*factor).toPrecision(10));
};
 
export const SOURCES=[
  {parameter:'temperature',module:'temperature-control',unit:'°C',decimals:1,read:f=>f(0)},
  {parameter:'temperature',module:'thermal-program',unit:'°C',decimals:1,read:f=>f(0),weak:true},
  {parameter:'humidity',module:'humidity-control',unit:'%',decimals:0,read:f=>f(0)},
  {parameter:'light',module:'lighting',unit:'lx',decimals:0,read:(f,t)=>convertir(f(0),'light',t(0),t(1))},
  {parameter:'pressure',module:'pressure-program',unit:'hPa',decimals:1,read:(f,t)=>convertir(f(0),'pressure',t(0),t(1))},
  {parameter:'co2',module:'gas-control',unit:'ppm',decimals:0,read:(f,t)=>gas(t(0))==='co2'?convertir(f(1),'co2',t(1),t(2)):null},
  {parameter:'o2',module:'gas-control',unit:'%',decimals:1,read:(f,t)=>gas(t(0))==='o2'?convertir(f(1),'o2',t(1),t(2)):null}
];
 
export const READING_LABELS={temperature:'Temperatura (°C)',humidity:'Humedad relativa (%)',co2:'CO₂ (ppm)'};
function sourceValue(source,nodeId,fields){
  const key=index=>`${nodeId}-${source.module}-${index}`;
  return source.read(index=>toNumber(fields[key(index)]),index=>fields[key(index)]);
}
 
 
 
export const TRANSMITEN=new Set(['Temperatura','Humedad relativa','CO₂','O₂','Luz','Presión ambiental','Microclima','Ambiente de cultivo','Cámara de fructificación']);
export function linkedEnvironment(nodeId,links,fields,esPaso=()=>false,vistos=new Set([nodeId])){
  const result={};
  for(const link of links){
    if(link.to!==nodeId||vistos.has(link.from)||!esPaso(link.from))continue;
    Object.assign(result,linkedEnvironment(link.from,links,fields,esPaso,new Set([...vistos,link.from])));
  }
  const propios=new Set();
  for(const link of links){
    if(link.to!==nodeId)continue;
    for(const source of SOURCES){
      const value=sourceValue(source,link.from,fields);
      if(value===null||value===undefined)continue;
      if(source.weak&&propios.has(source.parameter))continue;
      propios.add(source.parameter);
      result[source.parameter]={...source,value,from:link.from};
    }
  }
  return result;
}
 
 
 
export function containerGases(nodeId,fields){
 const o2=toNumber(fields[`${nodeId}-plate-gases-1`]),co2=toNumber(fields[`${nodeId}-plate-gases-2`]),result={};
 if(Number.isFinite(o2)&&o2>=0&&o2<=100)result.o2={parameter:'o2',value:o2,unit:'%',decimals:1,medicion:true};
 if(Number.isFinite(co2)&&co2>=0)result.co2={parameter:'co2',value:co2,unit:'ppm',decimals:0,medicion:true};
 return result;
}
 
 
const TARGET_PARAMETERS=[[/temp/i,'temperature'],[/humedad|humidity/i,'humidity'],[/co\s*[2₂]|di[óo]xido/i,'co2'],[/o\s*[2₂]|ox[ií]geno/i,'o2'],[/luz|light|lux/i,'light'],[/presi[óo]n/i,'pressure']];
export function compareTargets(nodeId,fields,environment={}){
 const text=index=>fields[`${nodeId}-targets-${index}`],parameterName=String(text(1)??'').trim();
 const min=toNumber(text(2)),max=toNumber(text(3));
 if(!parameterName)return {estado:'sin-referencia',texto:'Cargá un parámetro y su rango para compararlo con el valor real.'};
 const parameter=TARGET_PARAMETERS.find(([pattern])=>pattern.test(parameterName))?.[1];
 if(!parameter)return {estado:'sin-referencia',texto:`«${parameterName}» no coincide con una variable del ambiente (temperatura, humedad, CO₂, O₂, luz, presión).`};
 if(min===null&&max===null)return {estado:'sin-referencia',texto:'Falta el mínimo o el máximo.'};
 if(min!==null&&max!==null&&min>max)return {estado:'invalido',texto:'El mínimo es mayor que el máximo.'};
 const reading=environment[parameter];
 if(!reading)return {estado:'sin-valor',texto:'Conectá un nodo de ambiente (o medí) para comparar.'};
 const value=reading.value,range=`${min??'…'} a ${max??'…'}`,shown=formatEnvironment(reading);
 const inside=(min===null||value>=min)&&(max===null||value<=max);
 return {estado:inside?'dentro':'fuera',texto:`${shown}: ${inside?'dentro':'fuera'} del rango ${range}.`,valor:value};
}
 
export function environmentSources(nodes,fields){
  const sources=[];
  for(const node of nodes)for(const source of SOURCES){
    const value=sourceValue(source,node.id,fields);
    if(value===null||value===undefined)continue;
    if(source.weak&&sources.some(item=>item.nodeId===node.id&&item.parameter===source.parameter))continue;
     
    const startDay=toNumber(fields[`${node.id}-schedule-0`]),durationDays=toNumber(fields[`${node.id}-schedule-1`]);
    sources.push({nodeId:node.id,title:node.title,parameter:source.parameter,value,unit:source.unit,startDay,durationDays});
  }
  return sources;
}
export const formatEnvironment=reading=>`${reading.value.toFixed(reading.decimals).replace('.',',')}${reading.unit?' '+reading.unit:''}`;
