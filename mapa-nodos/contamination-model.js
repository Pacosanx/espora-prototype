import {normalizeContamination,clamp} from './contamination-config.js';
import {plateDayAtGrowth} from './plate-growth.js';
import {LAST_DAY} from './cultivation-scenario.js';
 
 
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
export function createCompetition(reference,configuration){
 const config=normalizeContamination(configuration),{size}=reference,n=size*size,dx=90/(size-1),valid=[],neighbors=[];
  
  
 const arrival=Float32Array.from(reference.arrival,day=>day>=1000?1000:plateDayAtGrowth((day-1)/13));
 const x=new Float32Array(n),y=new Float32Array(n),p=new Float32Array(n),m=new Float32Array(n),resource=new Float32Array(n),next=new Float32Array(n);
 const blocked=new Float32Array(n).fill(1000),established=new Float32Array(n).fill(1000),frames=[];
  
  
 const materialMold=new Float32Array(n),depositedSpores=new Float32Array(n);
 for(let i=0;i<n;i++){
  x[i]=(i%size)*dx-45;y[i]=Math.floor(i/size)*dx-45;
  if(arrival[i]>=1000)continue;valid.push(i);resource[i]=1;
  neighbors[i]=[i%size?i-1:i,i%size<size-1?i+1:i,i>=size?i-size:i,i<n-size?i+size:i].map(j=>arrival[j]<1000?j:i);
 }
 const baseline=(i,day)=>smooth(arrival[i],arrival[i]+.8,day);
 const rate=1.6,diffusion=config.speed**2/(4*rate),dt=1/48;
  
 function evolve(from,to){
  const h=to-from;
  for(const i of valid){
   const base=baseline(i,to);
   if(to<=config.day||config.load===0){p[i]=base;resource[i]=1-.35*base;continue;}
   let flux=0;
   for(const j of neighbors[i])flux+=(m[j]-m[i])*(.2+.4*(resource[i]+resource[j]));
   const growth=rate*m[i]*Math.max(0,1-m[i]-.45*p[i])*resource[i];
   next[i]=clamp(m[i]+h*(diffusion*flux/(dx*dx)+growth),0,1);
  }
  if(to<=config.day||config.load===0)return;
  for(const i of valid){
   const base=baseline(i,to),previousBase=baseline(i,from),old=m[i];
   const demand=Math.max(0,base-previousBase)*resource[i]/Math.max(.1,1-.35*base)*(1-next[i])**2;
   const recovery=.4*p[i]*Math.max(0,base-p[i]-next[i])*resource[i]*h;
   const gain=demand+recovery,loss=.65*p[i]*next[i]*h;
   p[i]=clamp(p[i]+gain-loss,0,base);
   resource[i]=clamp(resource[i]-.35*gain-.25*Math.max(0,next[i]-old)-.012*old*h,0,1);
   m[i]=next[i];
   if(m[i]>=.08&&established[i]===1000)established[i]=to;
   if(m[i]>=.18&&blocked[i]===1000)blocked[i]=to;
  }
 }
 function inoculate(){for(const i of valid){const distance=Math.hypot(x[i]-config.xMm,y[i]-config.yMm);if(distance>4)continue;m[i]=config.load*.18*Math.exp(-distance*distance/2);}}
 let day=1,injected=false;
 if(config.load>0&&config.day===1){inoculate();injected=true;}
  
 const lastDay=Math.max(60,LAST_DAY),lastFrame=Math.ceil((lastDay-1)*4);
 for(let f=0;f<=lastFrame;f++){
  const target=1+f/4;
  while(day<target-1e-9){
   let end=Math.min(target,day+dt);
   if(!injected&&config.load>0&&config.day>day&&config.day<end)end=config.day;
   evolve(day,end);day=end;
   if(!injected&&config.load>0&&day>=config.day-1e-9){inoculate();injected=true;}
  }
  for(const i of valid){
   materialMold[i]=Math.max(materialMold[i],m[i]);
   if(materialMold[i]>=.08)depositedSpores[i]=Math.max(depositedSpores[i],smooth(.75,2,day-established[i]));
  }
  frames.push({p:p.slice(),m:m.slice(),resource:resource.slice(),materialMold:materialMold.slice(),depositedSpores:depositedSpores.slice()});
 }
 let cachedDay=-1,cached;
 const indexMm=(xx,yy)=>Math.round(clamp(yy/dx+(size-1)/2,0,size-1))*size+Math.round(clamp(xx/dx+(size-1)/2,0,size-1));
 function frameAt(day){
  day=clamp(Number(day)||1,1,lastDay);if(cachedDay===day)return cached;
  cachedDay=day;const offset=(day-1)*4,a=Math.min(lastFrame,Math.floor(offset)),b=Math.min(lastFrame,a+1),u=offset-a;
  const retention=new Float32Array(n).fill(1),mold=new Float32Array(n),spores=new Float32Array(n),nutrient=new Float32Array(n),materialMold=new Float32Array(n),depositedSpores=new Float32Array(n);
  let area=0,host=0,ref=0,green=0,totalP=0,totalRef=0;
  for(const i of valid){
   const base=baseline(i,day),pp=day<=config.day||config.load===0?base:frames[a].p[i]+(frames[b].p[i]-frames[a].p[i])*u;
   mold[i]=day<config.day?0:frames[a].m[i]+(frames[b].m[i]-frames[a].m[i])*u;
   retention[i]=config.load===0||day<=config.day?1:base>.0001?clamp(pp/base,0,1):1;
   nutrient[i]=frames[a].resource[i]+(frames[b].resource[i]-frames[a].resource[i])*u;
   spores[i]=mold[i]>.08?smooth(.75,2,day-established[i]):0;
   materialMold[i]=day<config.day?0:frames[a].materialMold[i]+(frames[b].materialMold[i]-frames[a].materialMold[i])*u;
   depositedSpores[i]=day<config.day?0:frames[a].depositedSpores[i]+(frames[b].depositedSpores[i]-frames[a].depositedSpores[i])*u;
   if(mold[i]>=.08)area++;if(spores[i]>.5)green++;
   if(pp>=.08)host++;if(base>=.08)ref++;
   totalP+=pp;totalRef+=base;
  }
  return cached={retention,mold,spores,nutrient,materialMold,depositedSpores,day,readings:{moldArea:area/valid.length*100,hostArea:host/valid.length*100,referenceArea:ref/valid.length*100,relativeMycelium:totalRef?clamp(totalP/totalRef,0,1)*100:100,greenArea:green/valid.length*100,state:config.load===0?'Sin contaminación':day<config.day?'Entrada pendiente':area===0?'Establecimiento':green>0?'Esporulación':'Expansión'}};
 }
 return {config,size,dx,valid,x,y,arrival,blocked,established,frameAt,indexMm,indexWorld:(x,y)=>indexMm(x*45/4.3,y*45/4.3),
  sampleWorld(x,y,day){const frame=frameAt(day),i=indexMm(x*45/4.3,y*45/4.3);return {retention:frame.retention[i],mold:frame.mold[i],spores:frame.spores[i],blocked:blocked[i]};},
   
  activeAt:day=>config.load>0&&day>config.day};
}
