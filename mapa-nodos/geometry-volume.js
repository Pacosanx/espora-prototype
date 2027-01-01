 
 
 
const numbers=text=>[...String(text??'').replace(/(\d),(\d)/g,'$1.$2').matchAll(/\d+(?:\.\d+)?/g)].map(m=>Number(m[0]));
const LONGITUD=[[/\bmm\b/i,.1],[/\bcm\b/i,1],[/\bm\b/i,100]]; 
const VOLUMEN=[[/\bml\b|cm\s*[³3]/i,1],[/\bl\b|litro/i,1000],[/m\s*[³3]/i,1e6]]; 
const factor=(tabla,texto)=>tabla.find(([patron])=>patron.test(texto))?.[1]??null;
const FORMAS=[
 [/cil[ií]ndr|circular|redond|frasco/i,'cilindro',2,([d,h])=>Math.PI*(d/2)**2*h],
 [/rect|prisma|caja|cub|bandeja|bolsa/i,'prisma',3,([l,a,h])=>l*a*h],
 [/esfer/i,'esfera',1,([d])=>Math.PI*d**3/6]
];
const litros=cm3=>cm3>=1000?`${(cm3/1000).toFixed(2).replace('.',',')} L`:`${Math.round(cm3)} mL`;

export function geometryVolume({forma,dimensiones,volumen}={}){
 const shape=FORMAS.find(([patron])=>patron.test(String(forma??'')));
 if(!shape)return {estado:'sin-forma',texto:'Cargá la forma (cilindro, prisma o esfera) para calcular el volumen.'};
 const [,nombre,cantidad,calcular]=shape,dims=numbers(dimensiones);
 if(dims.length<cantidad)return {estado:'sin-dimensiones',texto:`Un ${nombre} necesita ${cantidad===1?'el diámetro':cantidad===2?'diámetro y alto':'largo, ancho y alto'}.`};
 const f=factor(LONGITUD,String(dimensiones));
 if(f===null)return {estado:'sin-unidad',texto:'Falta la unidad de las dimensiones (mm, cm o m).'};
 const cm3=calcular(dims.slice(0,cantidad).map(d=>d*f)),shown=litros(cm3);
 const typed=numbers(volumen)[0],fv=factor(VOLUMEN,String(volumen??''));
 if(typed===undefined)return {estado:'calculado',valor:cm3,texto:`Volumen del ${nombre}: ${shown}.`};
 if(fv===null)return {estado:'calculado',valor:cm3,texto:`Volumen del ${nombre}: ${shown}. Al volumen escrito le falta la unidad (mL, L o m³).`};
 const escrito=typed*fv;
 return Math.abs(escrito-cm3)<=cm3*.05
  ?{estado:'coincide',valor:cm3,texto:`Coincide con forma y dimensiones: ${shown}.`}
  :{estado:'difiere',valor:cm3,texto:`Forma y dimensiones dan ${shown}, no ${String(volumen).trim()}. Revisá una de las dos.`};
}
