import {smooth} from './motion.js';

export const CONTEXTS={
 open:{name:'Abierta',description:'Sombrero extendido y pie corto. Referencia de desarrollo con buena renovación de aire.'},
 elongated:{name:'Alargada',description:'Pie más largo y apertura tardía del sombrero. Inspirada en condiciones de CO₂ elevado.'},
 deformed:{name:'Deformada',description:'Apertura reducida, borde levantado y curvaturas pronunciadas. Interpretación de condiciones extremas.'}
};

 
 
 
 
export function applyContext(positions,growth,kind,intensity,neckIds){
 const amount=Math.max(0,Math.min(1,intensity));
 if(kind==='open'||amount===0)return positions;
 if(!CONTEXTS[kind])throw new Error('Unknown growth context');
 let cx=0,cy=0,h=0;for(const i of neckIds){cx+=positions[i*3];cy+=positions[i*3+1];h+=positions[i*3+2];}
 cx/=neckIds.length;cy/=neckIds.length;h=Math.max(.00001,h/neckIds.length);
 const width=Math.max(.002,Math.sqrt(smooth(0,.68,Math.max(growth,.002))));
 const late=smooth(.35,.98,growth),extreme=kind==='deformed';
 const targetRadial=extreme?.70:(.28+.24*late);
 const radial=1+amount*(targetRadial-1),neckRadius=.095*width;
 const stretch=amount*(extreme?.40:1.15),opening=smooth(.16,.90,growth);
 for(let i=0;i<positions.length;i+=3){
  const x=positions[i]-cx,y=positions[i+1]-cy,z=positions[i+2];
  const r=Math.hypot(x,y),theta=Math.atan2(y,x);
  const mappedRadius=radial*r+(1-radial)*neckRadius*Math.tanh(r/neckRadius);
  const factor=r>1e-12?mappedRadius/r:1;
  let lift=0,twist=0;
  if(extreme){
   const u=r/width,edge=u*u/(1+u*u);
   lift=amount*width*opening*edge*(.66+.12*Math.sin(theta*3+.7)+.065*Math.sin(theta*5));
   twist=amount*.16*edge*opening;
  }
  const cos=Math.cos(twist),sin=Math.sin(twist);
  positions[i]=cx+factor*(x*cos-y*sin);
  positions[i+1]=cy+factor*(x*sin+y*cos);
  positions[i+2]=z+stretch*h*smooth(0,1,z/h)+lift;
 }
 return positions;
}
