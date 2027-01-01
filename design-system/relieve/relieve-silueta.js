 
 
 
 
 

export const MEDIDAS={
  muesca:44,         
  separacion:8,      
  radio:12,          
  radioMuesca:8,     
  tramoMinimo:16,    
  puertoY:76,        
  brazoRadio:16,     
  brazoSalida:24,    
  lecturaSalida:32   
};

const n=v=>Math.round(v*100)/100;

 
 
 
export function siluetaNodo({ancho,alto,etiqueta=0,acciones=0,muesca=MEDIDAS.muesca,separacion=MEDIDAS.separacion,radio=MEDIDAS.radio,radioMuesca=MEDIDAS.radioMuesca,tramoMinimo=MEDIDAS.tramoMinimo}={}){
  if(!(ancho>0&&alto>0))return '';
  const r=Math.min(radio,ancho/2,alto/2);
   
  if(alto<muesca+r*2||(!etiqueta&&!acciones))return recuadro({ancho,alto,radio:r});
  const q=Math.min(radioMuesca,(muesca-separacion)/2);
  let x1=etiqueta>0?etiqueta+separacion:0;
  let x2=acciones>0?ancho-acciones-separacion:ancho;
   
  if(x2-x1<tramoMinimo+2*q){x1=Math.max(etiqueta>0?q*2:0,x2-tramoMinimo-2*q);}
  const a=etiqueta>0?q:r,b=acciones>0?q:r,m=muesca;
  const d=[`M${n(x1+a)} 0`,`H${n(x2-b)}`,`A${b} ${b} 0 0 1 ${n(x2)} ${b}`];
  if(acciones>0)d.push(`V${n(m-q)}`,`A${q} ${q} 0 0 0 ${n(x2+q)} ${m}`,`H${n(ancho-r)}`,`A${r} ${r} 0 0 1 ${n(ancho)} ${m+r}`);
  d.push(`V${n(alto-r)}`,`A${r} ${r} 0 0 1 ${n(ancho-r)} ${n(alto)}`,`H${r}`,`A${r} ${r} 0 0 1 0 ${n(alto-r)}`);
  if(etiqueta>0)d.push(`V${m+r}`,`A${r} ${r} 0 0 1 ${r} ${m}`,`H${n(x1-q)}`,`A${q} ${q} 0 0 0 ${n(x1)} ${n(m-q)}`,`V${a}`,`A${q} ${q} 0 0 1 ${n(x1+q)} 0`);
  else d.push(`V${r}`,`A${r} ${r} 0 0 1 ${r} 0`);
  return d.join(' ')+' Z';
}

 
export function recuadro({ancho,alto,radio=MEDIDAS.radio}){
  if(!(ancho>0&&alto>0))return '';
  const r=Math.min(radio,ancho/2,alto/2);
  return `M${r} 0 H${n(ancho-r)} A${r} ${r} 0 0 1 ${n(ancho)} ${r} V${n(alto-r)} A${r} ${r} 0 0 1 ${n(ancho-r)} ${n(alto)} H${r} A${r} ${r} 0 0 1 0 ${n(alto-r)} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
}

 
 
 
export function redondear(puntos,radio=MEDIDAS.brazoRadio){
  const p=puntos.filter((pt,i)=>i===0||Math.hypot(pt.x-puntos[i-1].x,pt.y-puntos[i-1].y)>0.01);
  if(p.length<2)return '';
  const d=[`M${n(p[0].x)} ${n(p[0].y)}`];
  for(let i=1;i<p.length-1;i++){
    const a=p[i-1],b=p[i],c=p[i+1];
    const l1=Math.hypot(b.x-a.x,b.y-a.y),l2=Math.hypot(c.x-b.x,c.y-b.y);
    const cruz=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
     
    const r=Math.min(radio,i===1?l1:l1/2,i===p.length-2?l2:l2/2);
    if(Math.abs(cruz)<1e-6||r<0.5){d.push(`L${n(b.x)} ${n(b.y)}`);continue;}
    const e={x:b.x-(b.x-a.x)/l1*r,y:b.y-(b.y-a.y)/l1*r},s={x:b.x+(c.x-b.x)/l2*r,y:b.y+(c.y-b.y)/l2*r};
    d.push(`L${n(e.x)} ${n(e.y)}`,`A${n(r)} ${n(r)} 0 0 ${cruz>0?1:0} ${n(s.x)} ${n(s.y)}`);
  }
  const last=p[p.length-1];d.push(`L${n(last.x)} ${n(last.y)}`);
  return d.join(' ');
}

 
 
 
export function puntosBrazo(a,b,{salida=MEDIDAS.brazoSalida,carril=0,pasilloY=null}={}){
  const dx=b.x-a.x,dy=b.y-a.y;
  if(Math.abs(dy)<1&&dx>0)return [a,b];
  if(dx>=salida*2){
    const x=Math.min(b.x-salida,Math.max(a.x+salida,a.x+dx/2+carril));
    return [a,{x,y:a.y},{x,y:b.y},b];
  }
   
  const xa=a.x+salida+Math.max(0,carril),xb=b.x-salida-Math.max(0,-carril);
  const y=pasilloY??(Math.abs(dy)>salida*4?a.y+dy/2:Math.max(a.y,b.y)+salida*3);
  return [a,{x:xa,y:a.y},{x:xa,y},{x:xb,y},{x:xb,y:b.y},b];
}

export function rutaBrazo(a,b,opciones={}){return redondear(puntosBrazo(a,b,opciones),opciones.radio??MEDIDAS.brazoRadio);}

 
 
export function rutaLectura(a,b,{salida=0}={}){
  if(!salida)return `M${n(a.x)} ${n(a.y)} L${n(b.x)} ${n(b.y)}`;
   
   
  const dx=b.x-a.x,s=dx>=0?Math.min(salida,dx/2):salida;
  return `M${n(a.x)} ${n(a.y)} H${n(a.x+s)} L${n(b.x-s)} ${n(b.y)} H${n(b.x)}`;
}

 
 
export function anclajes({x,y,ancho,alto},{puertoY=MEDIDAS.puertoY}={}){
  const py=y+Math.min(puertoY,Math.max(alto/2,0));
  return {entrada:{x,y:py},salida:{x:x+ancho,y:py}};
}

 
export function extremos(d){
  const nums=String(d).match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/gi)?.map(Number)||[];
  if(nums.length<4)return null;
  return {a:{x:nums[0],y:nums[1]},b:{x:nums[nums.length-2],y:nums[nums.length-1]}};
}
