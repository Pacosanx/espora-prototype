 
 
export const MOHO_VISIBLE=.08;       
export const MOHO_ESPORULADO=.5;     

export function moldZone(mold,spores){return mold<MOHO_VISIBLE?'':spores>MOHO_ESPORULADO?'esporulada':'avance';}

 
 
const grillas=new WeakMap();
function pixelGrid(size,dx,valid,side){
 const saved=grillas.get(valid);if(saved&&saved.size===size&&saved.dx===dx&&saved.side===side)return saved;
 const inside=new Uint8Array(size*size);for(const i of valid)inside[i]=1;
 const mm=90/side,pixels=[],cells=[],weights=[];
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const px=(x+.5)*mm-45,py=45-(y+.5)*mm;if(Math.hypot(px,py)>45+mm/2)continue;
  const column=px/dx+(size-1)/2,row=py/dx+(size-1)/2,c=Math.floor(column),r=Math.floor(row),u=column-c,v=row-r,own=[],ws=[];let total=0;
  for(let dr=0;dr<2;dr++)for(let dc=0;dc<2;dc++){
   const cc=c+dc,rr=r+dr;if(cc<0||rr<0||cc>=size||rr>=size||!inside[rr*size+cc]){own.push(0);ws.push(0);continue;}
   const w=(dc?u:1-u)*(dr?v:1-v);own.push(rr*size+cc);ws.push(w);total+=w;
  }
  if(total<=0)continue;
  pixels.push(y*side+x);cells.push(...own);weights.push(...ws.map(w=>w/total));
 }
 const grid={size,dx,side,pixels:Int32Array.from(pixels),cells:Int32Array.from(cells),weights:Float64Array.from(weights)};
 grillas.set(valid,grid);return grid;
}

 
export function paintMoldZones({size,dx,valid},frame,side,{avance,esporulada},rgba=new Uint8ClampedArray(side*side*4)){
 rgba.fill(0);
 const {pixels,cells,weights}=pixelGrid(size,dx,valid,side),density=new Float32Array(side*side).fill(-1),spores=new Float32Array(side*side).fill(-1);
 for(let n=0,k=0;n<pixels.length;n++,k+=4){
  let d=0,g=0;for(let j=k;j<k+4;j++){d+=frame.mold[cells[j]]*weights[j];g+=frame.spores[cells[j]]*weights[j];}
  density[pixels[n]]=d;spores[pixels[n]]=g;
 }
  
 const raiz=(a,b)=>Math.sqrt(a*a+b*b);
 const near=(field,value,ok,other)=>ok&&field[other]>=0?Math.abs(field[other]-value):0;
 const cover=(field,at,x,y,cut)=>{
  const value=field[at];
  const slope=raiz(Math.max(near(field,value,x>0,at-1),near(field,value,x<side-1,at+1)),Math.max(near(field,value,y>0,at-side),near(field,value,y<side-1,at+side)));
  return slope>1e-6?Math.min(1,Math.max(0,.5+(value-cut)/slope)):value>=cut?1:0;
 };
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const at=y*side+x;if(density[at]<0)continue;
  const alpha=cover(density,at,x,y,MOHO_VISIBLE);if(alpha===0)continue;
  const green=cover(spores,at,x,y,MOHO_ESPORULADO),o=at*4;
  for(let k=0;k<3;k++)rgba[o+k]=avance[k]+(esporulada[k]-avance[k])*green;
  rgba[o+3]=255*alpha*Math.min(1,Math.max(0,side/2-Math.hypot(x+.5-side/2,y+.5-side/2)+.5));
 }
 return rgba;
}

export function hexToRgb(value){const h=String(value).trim().replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
