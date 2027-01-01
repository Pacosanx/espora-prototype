 
 
 
 
 
const toNumber=text=>{const m=String(text??'').replace(',','.').match(/\d+(?:\.\d+)?/);return m?Number(m[0]):null;};
const GRAMOS=[[/\bkg\b|kilo/i,1000],[/\bmg\b/i,.001],[/\bg\b|gramo/i,1],[/\bl\b|litro/i,1000],[/\bml\b|cm\s*[³3]/i,1]];
export const grams=text=>{const n=toNumber(text);if(n===null)return null;const f=GRAMOS.find(([p])=>p.test(String(text)))?.[1];return f===undefined?null:n*f;};
const pct=v=>`${v.toFixed(1).replace('.',',')} %`;

export function substrateMoisture({agua,unidad,instante,cantidad,unidadCantidad,estado}={}){
 const water=grams(`${agua??''} ${unidad??''}`);
 if(water===null)return {estado:'sin-agua',texto:'Cargá el agua añadida y su unidad (mL, L o g).'};
 if(cantidad===undefined)return {estado:'sin-sustrato',texto:'Conectá el Sustrato que se hidrata para calcular la humedad.'};
 if(!/\bsec[oa]s?\b/i.test(`${estado??''} ${cantidad??''}`))return {estado:'sin-masa-seca',texto:'Para calcular la humedad, indicá que la cantidad del Sustrato es en seco (p. ej. «1 kg seco» o Tipo «Paja seca»).'};
 const dry=grams(`${cantidad??''} ${unidadCantidad??''}`);
 if(dry===null||!(dry>0))return {estado:'sin-masa-seca',texto:'Cargá la cantidad del Sustrato seco con su unidad (g o kg).'};
 const value=water/(dry+water)*100;
 return {estado:'calculada',valor:value,lecturas:{humedad:pct(value),base:'Húmeda',metodo:'Cálculo',instante:String(instante??'').trim()||'—'},
  texto:`Humedad calculada: ${pct(value)} (base húmeda) = agua añadida / (sustrato seco + agua).`};
}
