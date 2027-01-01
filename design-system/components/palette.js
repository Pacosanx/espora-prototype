import {TOKEN_DEFAULTS} from './token-defaults.js';

 
 
export function tokenValue(name,doc=globalThis.document){
  return doc?.defaultView?.getComputedStyle(doc.documentElement).getPropertyValue(name).trim()||TOKEN_DEFAULTS[name];
}
export function createPalette(doc){
 const roles={white:'text-emphasis',green:'fungi',greenDark:'fungi-dark',cyan:'tool',cyanDark:'tool-dark',pink:'environment',pinkDark:'environment-dark',text:'text',muted:'text-muted',line:'border'};
 const palette={};
 for(const [key,role]of Object.entries(roles))Object.defineProperty(palette,key,{enumerable:true,get:()=>tokenValue('--espora-color-'+role,doc)});
 return Object.freeze(palette);
}
export const PALETTE=createPalette(globalThis.document);
const series=[];
for(let index=0;index<4;index++)Object.defineProperty(series,index,{enumerable:true,get:()=>tokenValue('--espora-series-'+(index+1))});
export const SERIES_GRAYS=Object.freeze(series);
export const seriesSelection=()=>tokenValue('--espora-series-selection');
export const layerColor=layer=>({morph:PALETTE.green,comparison:PALETTE.cyan,spores:PALETTE.pink}[layer]||PALETTE.green);
export const COLOR_FAMILIES=Object.freeze({
 pink:{label:'Rosa',get bright(){return PALETTE.pink;},get dark(){return PALETTE.pinkDark;}},
 green:{label:'Verde',get bright(){return PALETTE.green;},get dark(){return PALETTE.greenDark;}},
 cyan:{label:'Celeste',get bright(){return PALETTE.cyan;},get dark(){return PALETTE.cyanDark;}}
});
export const LAYER_LABELS=Object.freeze({morph:'análisis morfológico',comparison:'comparación de crecimiento',spores:'proyección de esporas'});
