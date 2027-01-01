 
 
 
export const IDENTITY_FIELDS=['especie','cepa','origen','sitio','fecha'];

 
export function resolveStrain(strain){
  const defaults=strain.por_defecto||{};
  const data={};
  for(const [id,entry] of Object.entries(strain.datos||{})){
    data[id]={origen:defaults.origen,confianza:defaults.confianza,fuentes:defaults.fuentes||[],...entry};
  }
  return {...strain,datos:data};
}

export function validateDatabase({schema,sources,strains}){
  const problems=[];
  const types=new Map(schema.tipos.map(type=>[type.id,type]));
  const groups=new Set(schema.grupos.map(group=>group.id)),sourceIds=new Set(sources.fuentes.map(source=>source.id));
  const sourceById=new Map(sources.fuentes.map(source=>[source.id,source]));
  for(const source of sources.fuentes)if(!(sources.verificaciones||[]).includes(source.verificacion))problems.push(`Fuente «${source.id}»: verificacion «${source.verificacion}» inválida.`);
  const fields=new Map();
  for(const type of schema.tipos){
    if(!groups.has(type.grupo))problems.push(`Esquema: «${type.id}» usa el grupo desconocido «${type.grupo}».`);
    if(!['numero','curva','texto'].includes(type.tipo))problems.push(`Esquema: «${type.id}» tiene tipo «${type.tipo}» no soportado.`);
    if(type.campo!==null&&type.campo!==undefined){
      if(fields.has(type.campo))problems.push(`Esquema: el campo ${type.campo} lo usan «${fields.get(type.campo)}» y «${type.id}».`);
      fields.set(type.campo,type.id);
    }
  }
  if(new Set(schema.tipos.map(type=>type.id)).size!==schema.tipos.length)problems.push('Esquema: hay ids de tipo repetidos.');
  const seen=new Set();
  for(const raw of strains){
    const strain=resolveStrain(raw),where=`Cepa «${strain.id}»`;
    if(seen.has(strain.id))problems.push(`${where}: id repetido.`);seen.add(strain.id);
    for(const key of IDENTITY_FIELDS)if(typeof strain.identidad?.[key]!=='string')problems.push(`${where}: falta identidad.${key}.`);
    if(!strain.identidad?.especie)problems.push(`${where}: la especie no puede estar vacía.`);
    const numbers=id=>Number(strain.datos[`${id}`]?.valor);
    for(const [id,entry] of Object.entries(strain.datos)){
      const type=types.get(id);
      if(!type){problems.push(`${where}: el dato «${id}» no existe en el esquema.`);continue;}
      if(!Object.keys(schema.origenes).includes(entry.origen))problems.push(`${where}: «${id}» tiene origen «${entry.origen}» inválido.`);
      if(!schema.confianzas.includes(entry.confianza))problems.push(`${where}: «${id}» tiene confianza «${entry.confianza}» inválida.`);
      for(const source of entry.fuentes||[]){
        if(!sourceIds.has(source)){problems.push(`${where}: «${id}» cita la fuente desconocida «${source}».`);continue;}
        if(entry.origen==='literatura'&&sourceById.get(source).verificacion==='no-verificada')problems.push(`${where}: «${id}» es de literatura pero cita «${source}», que no está verificada.`);
      }
      if(entry.origen==='literatura'&&!(entry.fuentes||[]).length)problems.push(`${where}: «${id}» es de literatura pero no cita fuente.`);
      if(type.tipo==='numero'&&!Number.isFinite(Number(entry.valor)))problems.push(`${where}: «${id}» debe ser numérico.`);
      if(type.tipo==='curva'&&!(String(entry.valor).split(';').filter(pair=>/^\s*-?\d+([.,]\d+)?\s*:\s*\d+([.,]\d+)?\s*$/.test(pair)).length>=2))problems.push(`${where}: «${id}» debe tener al menos 2 pares x:y.`);
    }
    for(const stage of ['micelio','fructificacion']){
      const [min,optimum,max,reference]=['minima','optima','maxima','referencia'].map(name=>numbers(`${stage}.temperatura.${name}`));
      if([min,optimum,max].every(Number.isFinite)&&!(min<optimum&&optimum<max))problems.push(`${where}: las temperaturas de ${stage} deben cumplir mínima < óptima < máxima.`);
      if(Number.isFinite(reference)&&Number.isFinite(min)&&Number.isFinite(max)&&!(reference>min&&reference<max))problems.push(`${where}: la temperatura de referencia de ${stage} debe estar entre la mínima y la máxima.`);
    }
    const [pMin,pOpt,pMax]=['minimo','optimo','maximo'].map(name=>numbers(`micelio.ph.${name}`));
    if([pMin,pOpt,pMax].every(Number.isFinite)&&!(pMin<pOpt&&pOpt<pMax))problems.push(`${where}: el pH debe cumplir mínimo < óptimo < máximo.`);
  }
  return problems;
}

 
export function coverage(strain,schema){
  const resolved=resolveStrain(strain),byOrigin={medicion:0,literatura:0,estimado:0,simulado:0},missing=[];
  for(const type of schema.tipos){
    const entry=resolved.datos[type.id];
    if(entry&&String(entry.valor).trim()!==''){byOrigin[entry.origen]=(byOrigin[entry.origen]||0)+1;}else missing.push(type.id);
  }
  return {total:schema.tipos.length,present:schema.tipos.length-missing.length,byOrigin,missing};
}

 
 
export function strainToThermalFields(strain,schema){
  const resolved=resolveStrain(strain),out={};
  for(const type of schema.tipos){
    if(type.campo===null||type.campo===undefined)continue;
    const entry=resolved.datos[type.id];
    if(!entry||String(entry.valor).trim()==='')continue;
    out[type.campo]=type.tipo==='numero'?String(entry.valor).replace('.',','):String(entry.valor);
  }
  return out;
}

 
export function describeApplied(strain,schema){
  const {present,total,byOrigin}=coverage(strain,schema);
  const parts=['medicion','literatura','estimado','simulado'].filter(origin=>byOrigin[origin]).map(origin=>`${byOrigin[origin]} ${origin==='medicion'?'de medición propia':origin==='simulado'?'simulados':`de ${origin}`}`);
  return `${present} de ${total} datos${parts.length?` (${parts.join(', ')})`:''}`;
}
