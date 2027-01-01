 
 
 
export const ACTIVE_RETENTION=.08; 
const RADIUS=4.3,TAU=Math.PI*2,STEPS=48;
const sources=new WeakMap();
 
function sourceOf(model){
 let source=sources.get(model);if(source)return source;
 const {size}=model,valid=new Uint8Array(size*size);for(const i of model.valid)valid[i]=1;
 source=new Int32Array(size*size).fill(-1);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x;if(valid[i]){source[i]=i;continue;}
  let best=Infinity;
  for(let v=Math.max(0,y-2);v<=Math.min(size-1,y+2);v++)for(let u=Math.max(0,x-2);u<=Math.min(size-1,x+2);u++){
   const j=v*size+u,d=(u-x)**2+(v-y)**2;if(valid[j]&&d<best){best=d;source[i]=j;}
  }
 }
 sources.set(model,source);return source;
}
 
export function retentionAt(model,frame,x,y){
 const {size}=model,source=sourceOf(model),limit=v=>Math.max(0,Math.min(size-1,(v/RADIUS*.5+.5)*(size-1)));
 const gx=limit(x),gy=limit(y),a=Math.min(size-2,Math.floor(gx)),b=Math.min(size-2,Math.floor(gy)),u=gx-a,v=gy-b;
 const value=i=>source[i]<0?0:frame.retention[source[i]];
 return (value(b*size+a)*(1-u)+value(b*size+a+1)*u)*(1-v)+(value((b+1)*size+a)*(1-u)+value((b+1)*size+a+1)*u)*v;
}
const edgeAt=(clean,x,y)=>{const n=clean.length,at=((Math.atan2(y,x)+TAU)%TAU)/TAU*n,i=Math.floor(at)%n,u=at-Math.floor(at);return clean[i]*(1-u)+clean[(i+1)%n]*u;};
 
export function activeShare(model,frame,clean){
 let reached=0,active=0;
 for(const i of model.valid){
  const x=model.x[i]/45*RADIUS,y=model.y[i]/45*RADIUS;if(Math.hypot(x,y)>edgeAt(clean,x,y)+1e-6)continue;
  reached++;if(frame.retention[i]>=ACTIVE_RETENTION)active++;
 }
 return reached?active/reached:0;
}
 
export function activeShape(model,frame,clean){
 const n=clean.length,count=n*(STEPS+1),node=[],triangles=[],next=new Map();
 for(let i=0;i<n;i++)for(let j=0;j<=STEPS;j++){
  const r=clean[i]*j/STEPS,a=i/n*TAU,x=r*Math.cos(a),y=r*Math.sin(a);
  node.push({id:node.length,x,y,v:retentionAt(model,frame,x,y)-ACTIVE_RETENTION});
 }
 const crossing=(p,q)=>{const t=p.v/(p.v-q.v);return {id:(Math.min(p.id,q.id)+1)*count+Math.max(p.id,q.id),x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};};
 for(let i=0;i<n;i++)for(let j=0;j<STEPS;j++){
  const k=(i+1)%n,quad=[node[i*(STEPS+1)+j],node[i*(STEPS+1)+j+1],node[k*(STEPS+1)+j+1],node[k*(STEPS+1)+j]],polygon=[];
  if(quad.every(p=>p.v<0))continue;
  quad.forEach((p,e)=>{
   const q=quad[(e+1)%4],inside=p.v>=0,after=q.v>=0;
   if(inside)polygon.push(p);
   const cut=inside!==after?{...crossing(p,q),leaves:inside}:null;if(cut)polygon.push(cut);
    
   if(e===1&&j===STEPS-1&&(inside||after))next.set((inside?p:cut).id,[inside?p:cut,after?q:cut]);
  });
  polygon.forEach((p,e)=>{if(p.leaves)next.set(p.id,[p,polygon[(e+1)%polygon.length]]);});
  for(let e=1;e+1<polygon.length;e++)triangles.push(polygon[0].x,polygon[0].y,polygon[e].x,polygon[e].y,polygon[e+1].x,polygon[e+1].y);
 }
  
 const outlines=[];
 while(next.size){
  const [first,segment]=next.entries().next().value,line=[[segment[0].x,segment[0].y]];let id=first;
  while(next.has(id)){const [,end]=next.get(id);next.delete(id);line.push([end.x,end.y]);id=end.id;}
  outlines.push(line);
 }
 return {triangles,outlines};
}
