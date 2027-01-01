 
 
 
const toNumber=text=>{const m=String(text??'').replace(',','.').match(/-?\d+(?:\.\d+)?/);return m?Number(m[0]):null;};
const PIE3_M3=.028316846592; 
const FLUJOS=[[/m\s*[³3]\s*\/\s*h/i,1],[/m\s*[³3]\s*\/\s*min/i,60],[/\bl\s*\/\s*min/i,.06],[/\bl\s*\/\s*s\b/i,3.6],[/\bl\s*\/\s*h\b/i,.001],[/cfm|ft\s*[³3]\s*\/\s*min/i,PIE3_M3*60]];
const VOLUMENES=[[/m\s*[³3]/i,1],[/ft\s*[³3]|pie/i,PIE3_M3],[/\bl\b|litro/i,.001]];
const factor=(tabla,texto)=>tabla.find(([patron])=>patron.test(texto))?.[1]??null;
 
const factorDe=(tabla,valor,unidad)=>factor(tabla,String(valor??''))??factor(tabla,String(unidad??''));
const num=(valor,dec=1)=>valor.toFixed(dec).replace('.',',');

export function airChanges({caudal,unidad,volumen,unidadVolumen,tipeadas}={}){
 const q=toNumber(caudal),v=toNumber(volumen),typed=toNumber(tipeadas);
 if(q===null||q<0)return {estado:'sin-caudal',texto:'Cargá el caudal y su unidad para calcular las renovaciones por hora.'};
 const fq=factorDe(FLUJOS,caudal,unidad);
 if(fq===null)return {estado:'sin-unidad',texto:'Unidad de caudal no reconocida (m³/h, m³/min, L/min, L/s, L/h o CFM).'};
 const caudalM3h=q*fq; 
 if(v===null||!(v>0))return {estado:'sin-volumen',caudalM3h,texto:'Cargá el volumen del ambiente (en el nodo o en el ambiente conectado) para calcular las renovaciones.'};
 const fv=factorDe(VOLUMENES,volumen,unidadVolumen);
 if(fv===null)return {estado:'sin-unidad',caudalM3h,texto:'Falta la unidad del volumen (m³, L o ft³).'};
 const value=caudalM3h/(v*fv),shown=`${num(value)} renovaciones por hora`;
 if(typed===null)return {estado:'calculada',valor:value,caudalM3h,texto:`Caudal / volumen: ${shown}.`};
 return Math.abs(typed-value)<=Math.max(.1,value*.05)
  ?{estado:'coincide',valor:value,caudalM3h,texto:`Coincide con caudal / volumen: ${shown}.`}
  :{estado:'difiere',valor:value,caudalM3h,texto:`Caudal / volumen da ${shown}, no ${String(typed).replace('.',',')}. Revisá el caudal o el volumen.`};
}
