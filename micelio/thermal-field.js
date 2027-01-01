import {AGAR_RADIUS,dayAtTime,localMaturation,primordiaSites,primordiumBirth,smooth,clamp} from './lifecycle.js';
 
 
 
 
export function createThermalField(contourAt,{size=64,frames=121,iterations=90,activityAt=()=>null}={}){
 const count=size*size,step=2*AGAR_RADIUS/size,active=[],radii=new Float32Array(180);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const px=-AGAR_RADIUS+(x+.5)*step,py=-AGAR_RADIUS+(y+.5)*step,r=Math.hypot(px,py);
  if(r>AGAR_RADIUS)continue;
  const i=y*size+x,a=(Math.atan2(py,px)+Math.PI*2)%(Math.PI*2),bin=a/(Math.PI*2)*180;
  active.push({i,r,bin,x:px,y:py});
  }
  
 const cells=Int32Array.from(active,c=>c.i),inside=new Set(cells),around=new Int32Array(cells.length*4);
 for(let k=0;k<cells.length;k++){
  const i=cells[k],x=i%size,y=(i-x)/size;
  [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].forEach(([nx,ny],n)=>{const j=ny*size+nx;around[k*4+n]=nx<0||ny<0||nx>=size||ny>=size||!inside.has(j)?count:j;});
 }
 let snapshots=[],means=[],mean=0,turn=0;const diffusion=.8,loss=.025,denominator=4*diffusion+loss;
 const values=new Float32Array(count),pixels=new Uint8Array(count);let last=-1;
  
 function* build(){
 const snapshots=[],means=[],sources=new Float32Array(count);let field=new Float32Array(count+1),next=new Float32Array(count+1);
 for(let frame=0;frame<frames;frame++){
  const t=frame/(frames-1),day=dayAtTime(t),emergence=smooth(1,3,day);
  contourAt(t,radii);const activity=activityAt(t);
  for(const cell of active){
   const b=Math.floor(cell.bin),fraction=cell.bin-b,boundary=radii[b]+(radii[(b+1)%180]-radii[b])*fraction;
   const biomass=smooth(-.06,.06,boundary-cell.r)*emergence*(.60+.40*localMaturation(t,cell.x,cell.y))*(activity?activity(cell.x,cell.y):1);
   let pinHeat=0;
   for(const [x,y,authored] of primordiaSites){const birth=primordiumBirth(authored);
    const emergence=smooth(birth-.25,birth+1.25,day),distance2=(cell.x-x)**2+(cell.y-y)**2;
    pinHeat+=.009*emergence*Math.exp(-distance2/(2*.30*.30))*(activity?activity(x,y):1);
   }
   sources[cell.i]=.024*biomass+pinHeat;
  }
  for(let pass=0;pass<iterations;pass++){
   for(let k=0,n=0;k<cells.length;k++,n+=4){const i=cells[k];next[i]=(sources[i]+diffusion*(field[around[n]]+field[around[n+1]]+field[around[n+2]]+field[around[n+3]]))/denominator;}
   [field,next]=[next,field];
  }
  let total=0;for(const i of cells)total+=field[i];
  snapshots.push(field.slice(0,count));means.push(total/cells.length);yield;
 }
 return {snapshots,means};
 }
 const commit=result=>{({snapshots,means}=result);last=-1;};
 function rebuild(){turn++;const work=build();let step;do step=work.next();while(!step.done);commit(step.value);}
  
 function rebuildSoon(done){
  const mine=++turn,work=build();
  const slice=()=>{
   if(mine!==turn)return;const start=performance.now();let step;
   do step=work.next();while(!step.done&&performance.now()-start<12);
   if(step.done){commit(step.value);done?.();}else setTimeout(slice,0);
  };
  setTimeout(slice,60);
 }
 function update(t){
  if(t===last)return;last=t;const f=clamp(t)*(frames-1),a=Math.floor(f),b=Math.min(frames-1,a+1),u=f-a;
  for(let i=0;i<count;i++){values[i]=snapshots[a][i]+(snapshots[b][i]-snapshots[a][i])*u;pixels[i]=Math.round(clamp(values[i])*255);}
  mean=means[a]+(means[b]-means[a])*u;
 }
 function sample(x,y){
  const gx=Math.max(0,Math.min(size-1,(x+AGAR_RADIUS)/step-.5)),gy=Math.max(0,Math.min(size-1,(y+AGAR_RADIUS)/step-.5));
  const a=Math.floor(gx),b=Math.floor(gy),c=Math.min(size-1,a+1),d=Math.min(size-1,b+1),u=gx-a,v=gy-b;
  return ((pixels[b*size+a]*(1-u)+pixels[b*size+c]*u)*(1-v)+(pixels[d*size+a]*(1-u)+pixels[d*size+c]*u)*v)/255;
 }
  
 rebuild();update(0);return {rebuild,rebuildSoon,size,pixels,values,update,sample,get mean(){return mean;},get means(){return means;}};
}
