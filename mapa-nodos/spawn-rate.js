 
 
 
const toNumber=text=>{const m=String(text??'').replace(',','.').match(/-?\d+(?:\.\d+)?/);return m?Number(m[0]):null;};
function grams(text){
 const n=toNumber(text);if(!Number.isFinite(n)||n<0)return null;
 return /\bkg\b|kilo/i.test(String(text))?n*1000:n;
}
export function spawnProportion(nodeId,fields){
 const text=index=>fields[`${nodeId}-spawn-rate-${index}`];
 const spawn=grams(text(2)),substrate=grams(text(3)),typed=toNumber(text(0)),base=String(text(1)??'').trim();
 if(spawn===null||substrate===null||!(substrate>0))return {estado:'sin-masas',texto:'Cargá la masa de spawn y la de sustrato para calcular la proporción.'};
 const value=spawn/substrate*100,shown=`${value.toFixed(1).replace('.',',')} %`,basis=base?` (base ${base.toLowerCase()})`:'';
 if(typed===null)return {estado:'calculada',valor:value,texto:`Proporción calculada: ${shown}${basis}.`};
 return Math.abs(typed-value)<=.5
  ?{estado:'coincide',valor:value,texto:`Coincide con las masas: ${shown}${basis}.`}
  :{estado:'difiere',valor:value,texto:`Las masas dan ${shown}${basis}, no ${String(typed).replace('.',',')} %. Revisá una de las dos.`};
}
