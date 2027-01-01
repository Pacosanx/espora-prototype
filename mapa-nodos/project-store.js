import {PLACA_REFERENCIA} from './base-de-datos/componentes.js';
 
 
 
export function createProjectStore(){
  const fields=new Map(),listeners=new Set();let signature='',version=0;
  return {
     
    replace(next={}){
      const entries=Object.entries(next).map(([key,entry])=>[key,{value:String(entry?.value??''),default:entry?.default==null?'':String(entry.default)}]);
      const key=JSON.stringify(entries);
      if(key===signature)return false;
      signature=key;version++;fields.clear();for(const [name,entry] of entries)fields.set(name,entry);
      for(const listener of listeners)listener(this.snapshot(),version);
      return true;
    },
    get(key){return fields.get(key)?.value??null;},
    snapshot(){return Object.fromEntries(fields);},
    subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
    get version(){return version;}
  };
}

 
 
export function findField(fields={},key){
  if(fields[key])return fields[key];
  const suffix='-'+key,name=Object.keys(fields).find(item=>item.endsWith(suffix));
  return name?fields[name]:undefined;
}

 
export const PLATE_REFERENCE=PLACA_REFERENCIA.valor;
 
export function plateSpec(fields={}){
  const text=key=>{const value=findField(fields,key)?.value;return value&&String(value).trim()?String(value).trim():null;};
  const size=text('petri-size'),shape=text('petri-shape')||PLATE_REFERENCE.shape,material=text('petri-material');
  const match=size?.match(/(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/i);
  const diameterMm=match?Number(match[1].replace(',','.')):PLATE_REFERENCE.diameterMm;
  const heightMm=match?Number(match[2].replace(',','.')):PLATE_REFERENCE.heightMm;
  const circular=/^circular$/i.test(shape);
  const sizeChanged=Math.abs(diameterMm-PLATE_REFERENCE.diameterMm)>1e-9;
   
  return {diameterMm,heightMm,shape,material,circular,sizeChanged,timeFactor:diameterMm/PLATE_REFERENCE.diameterMm,custom:sizeChanged||!circular};
}
