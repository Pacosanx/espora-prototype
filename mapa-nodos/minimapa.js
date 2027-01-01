 
 
 
 
 
 
import {rutaBrazo,rutaLectura} from '../design-system/relieve/relieve-silueta.js';
import {compactColumns} from './compact-layout.js';

export const MINI={ancho:256,margen:12,pie:26,nodo:{width:12,height:6},paso:40,alturas:.25,columna:60};

 
export function miniForma(win=globalThis.window){
  let w=win?.innerWidth,h=win?.innerHeight;
  try{if(win?.top?.innerWidth){w=win.top.innerWidth;h=win.top.innerHeight;}}catch{ }
  return w>0&&h>0?Math.min(2.4,Math.max(1.3,w/h)):16/9;
}
export const miniAlto=forma=>Math.round(MINI.ancho/forma);

 
export const miniLejos=nodos=>compactColumns(nodos.map(n=>({id:n.id,x:n.x,y:n.y,width:130})),{available:1e5,free:true});

 
export function miniDisposicion(lejos,alto){
  if(!lejos.length)return new Map();
  const columnas=[];
  for(const n of [...lejos].sort((a,b)=>a.x-b.x)){const c=columnas.at(-1);if(c&&n.x-c.x<=MINI.columna)c.ids.push(n.id);else columnas.push({x:n.x,ids:[n.id]});}
  const ys=lejos.map(n=>n.y),arriba=Math.min(...ys),abajo=Math.max(...ys),{ancho,margen,pie,nodo,paso,alturas}=MINI;
  const area=alto-pie-margen,{width,height}=nodo,alturaTotal=abajo-arriba;
  const pasoX=columnas.length>1?Math.min(paso,(ancho-2*margen-width)/(columnas.length-1)):0,pasoY=alturaTotal?Math.min(alturas,(area-height)/alturaTotal):0;
  const x0=(ancho-(columnas.length-1)*pasoX-width)/2,y0=margen+(area-alturaTotal*pasoY-height)/2;
  const columnaDe=new Map(columnas.flatMap((c,i)=>c.ids.map(id=>[id,i])));
  return new Map(lejos.map(n=>[n.id,{x:x0+columnaDe.get(n.id)*pasoX,y:y0+(n.y-arriba)*pasoY,width,height}]));
}
export function miniTrazo(a,b,kind='connection'){
  const de={x:a.x+a.width,y:a.y+a.height/2},hasta={x:b.x,y:b.y+b.height/2},hueco=hasta.x-de.x;
  if(kind==='reading')return rutaLectura(de,hasta,{salida:hueco>4?2:0});
   
  return rutaBrazo(de,hasta,{radio:3,salida:Math.min(4,hueco>0?hueco/2:4),carril:hueco>8?hueco/2-4:0});
}
 
 
export function miniPuente(pares,escala){
  return p=>{
    let sx=0,sy=0,s=0;
    for(const {a,b} of pares){
      const d=(p.x-a.x)**2+(p.y-a.y)**2,qx=b.x+(p.x-a.x)*escala.x,qy=b.y+(p.y-a.y)*escala.y;
      if(d<1e-6)return {x:qx,y:qy};
      const w=1/(d*d);sx+=qx*w;sy+=qy*w;s+=w;
    }
    return s?{x:sx/s,y:sy/s}:{x:p.x*escala.x,y:p.y*escala.y};
  };
}
 
export function miniInversa(puente,escala,destino,desde){
  let p=desde;
  for(let i=0;i<24;i++){const q=puente(p),ex=destino.x-q.x,ey=destino.y-q.y;if(Math.abs(ex)+Math.abs(ey)<.05)break;p={x:p.x+ex/escala.x*.6,y:p.y+ey/escala.y*.6};}
  return p;
}
export const miniEscala=(pares,porDefecto)=>{
  const lado=k=>{const a=pares.map(p=>p.a[k]),b=pares.map(p=>p.b[k]),da=Math.max(...a)-Math.min(...a),db=Math.max(...b)-Math.min(...b);return pares.length>1&&da>1&&db>1?db/da:0;};
  const x=lado('x')||porDefecto,y=lado('y')||x;return {x,y};
};
