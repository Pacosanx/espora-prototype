import {veilDiagram,capDiagram,netNodes,netEdges} from './cell-network.js';
export const MM_PER_UNIT=100;
export const PARTS=['volva','pie','sombrero','velo'];
export const clamp=x=>Math.max(0,Math.min(1,x));
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
const mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const wave=(a,b)=>Math.sin(a*3+b*1.71)*.55+Math.sin(a*7-b*3.17)*.28+Math.sin(a*13+b*7.7)*.17;
const STEM_END=.90,VEIL_START=.08,VEIL_END=.96;
export function phases(g){return {opening:smooth(.07,.28,g),rise:smooth(.12,STEM_END,g),veil:smooth(VEIL_START,VEIL_END,g)};}
export function stageAt(g){return g<.08?'Huevo':g<.25?'Apertura de la volva':g<.32?'Emergencia del pie':g<STEM_END?'Crecimiento del pie y despliegue del velo':g<.97?'Expansión final del indusio':'Velo desplegado';}
function axis(z){return [.038*Math.sin(z*1.8),.025*Math.sin(z*2.1+.3)];}
function stemTop(g){return .16+1.36*phases(g).rise;}
function capBaseZ(a,g){const rise=phases(g).rise;return stemTop(g)+rise*(.008*Math.sin(a*3+3)+.012*Math.sin(a+1)+.005*Math.sin(a*7+1));}
function capEdgeRadius(a,g,relief){const rise=phases(g).rise,radius=mix(.066,.202,rise);
  return mix(.027,radius,Math.sin(Math.PI*.54)**.72)*.88*(1+rise*(.048*Math.sin(a*3+.4)+.035*Math.sin(a*5+3)+.020*Math.sin(a+1)))+relief*rise*.4;}
function underside(a,q,g){const base=capBaseZ(a,g);return base+.060*(1-q)**.8;}
export function veilAnchor(u,g){
  const a=TAU*u,rise=phases(g).rise,radius=mix(.048,.120,rise),inner=mix(.022,.060,rise);
  const edge=capEdgeRadius(a,g,boundaryRelief(a)),q=clamp((radius-inner)/(edge-inner));
  const z=underside(a,q,g),c=axis(stemTop(g));return [c[0]+radius*Math.cos(a),c[1]+radius*Math.sin(a),z];
}
function smoothIntegral(x){if(x<=0)return 0;if(x>=1)return x-.5;return x**3-.5*x**4;}
export function veilDeployment(u,v,g){
  const a=TAU*u,phase=.023*Math.sin(a*3+.7)+.012*Math.sin(a*7),band=.085;
  const progress=smooth(VEIL_START+phase,VEIL_END+phase*.25,g),front=mix(1+band,-band,progress),width=2*band;
  const material=fabricCoordinate(v),upper=(material-front+band)/width,lower=(-front+band)/width;
   
  const releasedDistance=width*(smoothIntegral(upper)-smoothIntegral(lower));
  return {distance:materialCoordinate(releasedDistance),releasedDistance,material,release:smooth(0,1,upper),progress,front};
}
export function netPoint(u,v,g){
  const a=TAU*u,{distance:q,releasedDistance,material,release,progress}=veilDeployment(u,v,g);
  const flare=smooth(.10,.97,q),shape=.465*Math.pow(flare,.72)+.032*Math.sin(q*Math.PI);
  const pleat=(1-release)*(.008*Math.sin(a*9+material*2.4)+.004*Math.sin(a*17-material*3));
  const folds=(.008*smooth(0,.12,q)+.022*q)*Math.sin(a*5+q*3.5)+.017*q*Math.sin(a*8-q*5)+.013*q*q*Math.sin(a*3+1);
  const root=veilAnchor(u,g),radius=mix(.048,.120,phases(g).rise)+shape+folds
    +(pleat-.022*(1-release))*Math.sin(Math.PI*material)*phases(g).rise;
  const hem=(.044*Math.sin(a*3+.5)+.018*Math.sin(a*7+1.2)+.009*Math.sin(a*11))*q**3;
  const z=root[2]-1.430*q+.028*(material-releasedDistance)+hem
    +.003*Math.sin(material*TAU*15+a*2)*(1-release)*Math.sin(Math.PI*material)*smooth(0,.08,progress);
  const az=a+.035*Math.sin(a*5+q*2)*q;
  const base=axis(stemTop(g)),c=axis(z),blend=smooth(0,.25,q);
  c[0]=mix(base[0],c[0],blend);c[1]=mix(base[1],c[1],blend);
  return [c[0]+radius*Math.cos(az),c[1]+radius*Math.sin(az),z];
}

 
const capSites=capDiagram.cells.map(c=>c.site),binSize=.065,capBins=new Map();
for(let shift=-1;shift<=1;shift++)capSites.forEach((p,id)=>{
  const x=p[0]+shift*capDiagram.width,y=p[1],key=Math.floor(x/binSize)+':'+Math.floor(y/binSize);
  if(!capBins.has(key))capBins.set(key,[]);capBins.get(key).push({x,y,id});
});
function capField(a,v){
  const x=a/TAU*capDiagram.width,y=v*capDiagram.height,bx=Math.floor(x/binSize),by=Math.floor(y/binSize);
  let first=null,second=null,d1=Infinity,d2=Infinity;
  for(let j=by-1;j<=by+1;j++)for(let i=bx-1;i<=bx+1;i++)for(const p of capBins.get(i+':'+j)||[]){
    const d=(x-p.x)**2+(y-p.y)**2;
    if(d<d1){d2=d1;second=first;d1=d;first=p;}else if(d<d2){d2=d;second=p;}
  }
  const distance=(d2-d1)/(2*Math.hypot(first.x-second.x,first.y-second.y));
  const ridge=Math.exp(-((distance/.0048)**2));
  const basin=1-Math.exp(-((distance/.013)**2));
  const irregular=.78+.22*Math.sin(first.id*2.399);
  return {ridge,relief:.006*ridge-.015*basin*irregular,cell:first.id,distance};
}
const edgeReliefs=Array.from({length:256},(_,i)=>capField(i/256*TAU,1).relief);
function boundaryRelief(a){const t=((a/TAU%1+1)%1)*256,i=Math.floor(t);return mix(edgeReliefs[i],edgeReliefs[(i+1)%256],t-i);}
function capColor(a,v,f){
  const patch=.5+.5*wave(a,v*4),gleba=.034+.042*patch;
  const olive=[gleba*.86,gleba,gleba*.30];
  const tissue=[.38+.08*patch,.32+.08*patch,.13+.04*patch];
  const crest=Math.pow(f.ridge,.7)*(.58+.25*Math.sin(f.cell*1.31)**2);
  const pale=1-smooth(.01,.085,v);
  return olive.map((c,i)=>mix(mix(c,tissue[i],crest),[.83,.81,.69][i],pale));
}
function position(d,g){
  const {opening,rise}=phases(g),a=d.a,v=d.v;
  if(d.kind==='volva'){
    const edge=.25+.18*Math.sin(5*a+.3)+.11*Math.sin(9*a+1)+.04*wave(a,1);
    const phi=mix(-Math.PI/2,mix(Math.PI/2-.007,edge,opening),v);
    const r=.183*Math.cos(phi)*(1+.035*wave(a,v*2));
    return [r*Math.cos(a),r*.94*Math.sin(a),.165+.20*Math.sin(phi)+.006*wave(a,v)*Math.sin(Math.PI*v)];
  }
  if(d.kind==='pie'){
    const bodyV=Math.min(1,v/.8),inside=clamp((v-.8)/.2),base=stemTop(g),h=mix(.108,.358,rise);
    const z=v<=.8?mix(.038,base+.040,bodyV):mix(base+.040,base+h+.001,inside);
    const bodyR=mix(.045,.095,rise)*(1-.22*bodyV+.05*Math.sin(bodyV*7));
    const r=mix(bodyR,.021,inside)*(1+.010*wave(a,bodyV*6));
    const c=v<=.8?axis(z):axis(base);if(v>.8)c[0]+=.012*rise*inside;
    return [c[0]+r*Math.cos(a),c[1]+r*Math.sin(a),z];
  }
  if(d.kind==='underside'){
    const inner=mix(.022,.060,rise),r=mix(inner,capEdgeRadius(a,g,d.relief),v),z=underside(a,v,g),c=axis(stemTop(g));
    return [c[0]+r*Math.cos(a),c[1]+r*Math.sin(a),z];
  }
  if(d.kind==='sombrero'){
    const h=mix(.108,.358,rise),radius=mix(.066,.202,rise);
    const profile=mix(.027,radius,Math.sin(v*Math.PI*.54)**.72)*(1-.12*smooth(.82,1,v));
    const asymmetry=1+rise*(.048*Math.sin(a*3+.4)+.035*Math.sin(a*5+v*3)+.020*Math.sin(a+1));
    const relief=d.relief*rise*smooth(.02,.11,v)*(1-.6*smooth(.93,1,v));
    const r=profile*asymmetry+relief;
    const z=stemTop(g)+h*(1-v)+rise*(.008*Math.sin(a*3+v*3)+.012*Math.sin(a+1)*v+.005*Math.sin(a*7+1)*v**5);
    const c=axis(stemTop(g));return [c[0]+r*Math.cos(a)+.012*rise*(1-v),c[1]+r*Math.sin(a),z];
  }
  if(d.kind==='rim'){
    const c=axis(stemTop(g)),h=mix(.108,.358,rise),r=.027+Math.cos(d.b)*.007;
    return [c[0]+.012*rise+r*Math.cos(a),c[1]+r*Math.sin(a),stemTop(g)+h+Math.sin(d.b)*.006];
  }
  const p=netPoint(d.u,d.v,g),e=.0002,q=netPoint(d.u+e,d.v,g),w=netPoint(d.u,Math.min(1,d.v+e),g);
  if(d.v>=1){const back=netPoint(d.u,d.v-e,g);w.forEach((_,i)=>w[i]=p[i]+p[i]-back[i]);}
  const t=q.map((x,i)=>x-p[i]),b=w.map((x,i)=>x-p[i]);
  let n=[t[1]*b[2]-t[2]*b[1],t[2]*b[0]-t[0]*b[2],t[0]*b[1]-t[1]*b[0]];
  const length=Math.hypot(...n)||1;n=n.map(x=>x/length);
  if(n[0]*Math.cos(d.u*TAU)+n[1]*Math.sin(d.u*TAU)<0)n=n.map(x=>-x);
  const thickness=d.h*(.75+.25*veilDeployment(d.u,d.v,g).release);
  return p.map((x,i)=>x+n[i]*thickness);
}

function inwardPolygon(poly,width){
   
  const area=poly.reduce((sum,p,i)=>{const q=poly[(i+1)%poly.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
  if(area<0)poly=poly.slice().reverse();
  return {poly,inside:poly.map((p,i)=>{
    const a=poly[(i+poly.length-1)%poly.length],b=poly[(i+1)%poly.length];
    const u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v);
    const nu=[-u[1]/lu,u[0]/lu],nv=[-v[1]/lv,v[0]/lv],den=1+nu[0]*nv[0]+nu[1]*nv[1];
    const factor=width/Math.max(.15,den);
    return [p[0]+(nu[0]+nv[0])*factor,p[1]+(nu[1]+nv[1])*factor];
  })};
}
const materialMetric=[0],metricSteps=512;
function meanVeilRadius(v){return .120+.465*Math.pow(smooth(.10,.97,v),.72)+.032*Math.sin(v*Math.PI);}
for(let j=1;j<=metricSteps;j++){
  const v=(j-.5)/metricSteps,e=.0001,dr=(meanVeilRadius(v+e)-meanVeilRadius(v-e))/(2*e);
  materialMetric.push(materialMetric[j-1]+Math.hypot(1.430,dr)/(TAU*meanVeilRadius(v)*metricSteps));
}
function materialCoordinate(v){
   
  const target=clamp(v)*materialMetric.at(-1);let lo=0,hi=metricSteps;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(materialMetric[mid]<target)lo=mid;else hi=mid;}
  return (lo+(target-materialMetric[lo])/(materialMetric[hi]-materialMetric[lo]))/metricSteps;
}
function fabricCoordinate(v){
  const t=clamp(v)*metricSteps,i=Math.min(metricSteps-1,Math.floor(t));
  return mix(materialMetric[i],materialMetric[i+1],t-i)/materialMetric.at(-1);
}
export function createCarrier(){
  const descriptors=[],indices=[],colors=[],ranges=[];
  const vertex=(d,c)=>{descriptors.push(d);colors.push(...c);return descriptors.length-1;};
  const triangle=(a,b,c)=>{if(a!==b&&b!==c&&a!==c)indices.push(a,b,c);};
  function part(id,fn){const start=indices.length,vertexStart=descriptors.length;fn();ranges.push({id,start,count:indices.length-start,vertexStart,vertexCount:descriptors.length-vertexStart});}
  function surface(kind,nu,nv,colorFn){
    const base=descriptors.length;
    for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){
      const a=i/nu*TAU,v=j/nv,f=kind==='sombrero'?capField(a,v):null;
      vertex({kind,a,v,relief:kind==='underside'?edgeReliefs[i%256]:f?.relief||0},colorFn(a,v,f));
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      const a=base+j*nu+i,b=base+j*nu+(i+1)%nu,c=b+nu,d=a+nu;
      if(kind==='sombrero')indices.push(a,d,b,b,d,c);else indices.push(a,b,d,b,c,d);
    }
  }
  part('volva',()=>surface('volva',128,36,(a,v)=>{const shade=.90+.04*wave(a,v*8),pink=.12*(1-smooth(.2,.8,v));return [shade,shade-.055-pink*.25,shade-.08-pink*.1];}));
  part('pie',()=>surface('pie',128,48,(a,v)=>{const shade=.82+.025*wave(a,v*12);return [shade,shade*.97,shade*.90];}));
  part('sombrero',()=>{
    surface('sombrero',256,128,capColor);
    surface('underside',256,16,(a,v)=>{const shade=mix(.70,.17,smooth(.25,1,v));return [shade,shade*.96,shade*mix(.91,.55,v)];});
    const base=descriptors.length,N=96,K=8;
    for(let i=0;i<N;i++)for(let j=0;j<K;j++)vertex({kind:'rim',a:i/N*TAU,b:j/K*TAU},[.83,.81,.69]);
    for(let i=0;i<N;i++)for(let j=0;j<K;j++){
      const a=base+i*K+j,b=base+((i+1)%N)*K+j,c=base+((i+1)%N)*K+(j+1)%K,d=base+i*K+(j+1)%K;
      indices.push(a,b,d,b,c,d);
    }
  });
  const weld=new Map();
  part('velo',()=>{
    veilDiagram.cells.forEach((cell,id)=>{
      const halfWidth=.0052*(.83+.22*Math.sin(id*2.399)+.10*Math.sin(id*1.37)),halfHeight=.0032;
      const {poly,inside}=inwardPolygon(cell.polygon,halfWidth),loops=[];
      for(let j=0;j<poly.length;j++){
        const p=poly[j],q=poly[(j+1)%poly.length],prev=inside[(j+poly.length-1)%poly.length],c=inside[j],next=inside[(j+1)%poly.length];
        const round=.43+.025*Math.sin(id*1.618),A=c.map((x,i)=>mix(x,prev[i],round)),B=c.map((x,i)=>mix(x,next[i],round));
        for(let k=0;k<6;k++){
          const t=k/5,inner=A.map((x,i)=>(1-t)**2*x+2*(1-t)*t*c[i]+t*t*B[i]);
          loops.push({outer:p,inner});
        }
        const end=next.map((x,i)=>mix(x,c[i],round));
        for(let k=1;k<3;k++){const t=k/3;loops.push({outer:p.map((x,i)=>mix(x,q[i],t)),inner:B.map((x,i)=>mix(x,end[i],t))});}
      }
      const ring=[];
      loops.forEach(({outer,inner},j)=>{
        const row=[];
        for(let k=0;k<5;k++){
          const angle=k*Math.PI/4,f=Math.sin(angle),x=mix(outer[0],inner[0],f),y=mix(outer[1],inner[1],f);
          const u=x/veilDiagram.width,v=materialCoordinate(y/veilDiagram.height),h=Math.cos(angle)*halfHeight;
          let key=null;
          if(k===0||k===4){let wrapped=(u%1+1)%1;if(wrapped>1-1e-7)wrapped=0;key=Math.round(wrapped*1e8)+':'+Math.round(v*1e8)+':'+k;}
          if(key&&weld.has(key)){row.push(weld.get(key));continue;}
          const shade=.86+.018*wave(u*TAU,v*8),index=vertex({kind:'velo',u,v,h},[shade,shade*.985,shade*.95]);
          if(key)weld.set(key,index);row.push(index);
        }
        ring.push(row);
      });
      for(let j=0;j<ring.length;j++)for(let k=0;k<4;k++){
        const a=ring[j][k],b=ring[(j+1)%ring.length][k],c=ring[(j+1)%ring.length][k+1],d=ring[j][k+1];
        triangle(a,b,d);triangle(b,c,d);
      }
    });
  });
  return {descriptors,indices:new Uint32Array(indices),colors:new Float32Array(colors),ranges,netNodes,edges:netEdges,veilCells:veilDiagram.cells.length,capCells:capDiagram.cells.length};
}
export function evaluate(carrier,g,out=new Float32Array(carrier.descriptors.length*3)){carrier.descriptors.forEach((d,i)=>out.set(position(d,clamp(g)),i*3));return out;}
export function interpolate(keys,frames,g,out){g=clamp(g);let k=0;while(k<keys.length-2&&keys[k+1]<g)k++;const t=clamp((g-keys[k])/(keys[k+1]-keys[k]));for(let i=0;i<out.length;i++)out[i]=mix(frames[k][i],frames[k+1][i],t);return out;}
export function visibleOpacity(id,g){if(id==='volva')return 1;return smooth(.09,.14,g);}
