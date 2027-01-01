 
 
 
import * as THREE from 'three';
import {ribbonsGeometry,ribbonMaterial} from './fronts.js';
import {AGAR_RADIUS,dayAtTime} from './lifecycle.js';
import {timeAtDay} from '../cultivation-scenario.js';
import {micelioRate} from '/espora-prototype/mapa-nodos/micelio-rate.js';
import {renderVisibilityButton} from '/espora-prototype/design-system/components/visibility.js';
import {appearancePanel,bindAppearance,applyRibbon} from './layer-appearance.js';
const $=id=>document.getElementById(id),Z=.26,TAU=Math.PI*2;
const coma=(v,d=1)=>Number(v).toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d});
const SECTORES=['Norte','Noreste','Este','Sudeste','Sur','Sudoeste','Oeste','Noroeste'];

 
 
export function areaPercent(radii,limit=AGAR_RADIUS){let s=0;for(const r of radii)s+=r*r;return s/radii.length/(limit*limit)*100;}
 
export function sectorMeans(radii){
 const sum=Array(8).fill(0),n=Array(8).fill(0);
 radii.forEach((r,i)=>{const s=Math.round(((Math.PI/2-i/radii.length*TAU+TAU*2)%TAU)/(Math.PI/4))%8;sum[s]+=r;n[s]++;});
 return sum.map((v,i)=>v/n[i]);
}
 
export function isochroneDays(day,step,radiusAt,full=99.5){
 const days=[];for(let d=1+step;d<=day+1e-9;d+=step){const r=radiusAt(d);if(r<1)continue;days.push(d);if(r>=full)break;}
 return days;
}

 
const fila=(label,id)=>`<div class="temperature-data-row"><span>${label}</span><output id="${id}">—</output></div>`;
const elegir=(id,label,options,value)=>`<label class="slider-label" for="${id}">${label}</label><select id="${id}" class="full-select">${options.map(([v,t])=>`<option value="${v}"${v===value?' selected':''}>${t}</option>`).join('')}</select>`;
const CAPAS={
 area:{title:'ÁREA COLONIZADA',eye:'área colonizada',look:{color:'green',opacity:30},body:()=>fila('Del agar','area-percent')+fila('Superficie','area-cm2')+fila('Avance en el último día','area-rate')},
 direction:{title:'DIRECCIÓN DE CRECIMIENTO',eye:'dirección de crecimiento',look:{color:'cyan',opacity:90,width:1.5,style:'solid'},body:()=>fila('Avance actual','direction-speed')+fila('Sector con más avance','direction-sector')+fila('Diferencia entre sectores','direction-spread')+'<p class="temperature-note">Cada flecha muestra lo que avanzó el borde en un día: más larga, más rápido.</p>'},
 isochrones:{title:'ISÓCRONAS',eye:'isócronas',look:{color:'pink',opacity:80,width:1.25,style:'solid'},body:()=>elegir('isochrones-step','Una línea cada',[['1','1 día'],['2','2 días'],['3','3 días']],'1')+fila('Primera línea','isochrones-first')+fila('Placa completa','isochrones-full')+'<p class="temperature-note">Cada línea une los puntos que el micelio alcanzó el mismo día.</p>'},
 grid:{title:'RETÍCULA Y ESCALA',eye:'retícula y escala',look:{color:'light',opacity:45,width:1,style:'solid'},body:()=>elegir('grid-step','Lado de cada cuadro',[['5','5 mm'],['10','10 mm'],['20','20 mm']],'10')+fila('Diámetro del agar','grid-diameter')}
};
export function growthLayerPanel(id){const c=CAPAS[id];return `<details class="section layer-section" id="section-${id}"><summary>${c.title}${renderVisibilityButton('layer-'+id,c.eye,false)}</summary><div class="section-body analysis-body growth-layer-body">${appearancePanel(id,c.eye,c.look)}<details class="subsection" open><summary>LECTURA</summary><div class="growth-layer-reading">${c.body()}</div></details></div></details>`;}

export function createGrowthLayers(scene,camera,canvas,fronts,setEye){
 const visible={area:false,direction:false,isochrones:false,grid:false},labels=[];
 let growth=0,resolution=[1,1],historyKey='',history=[];
 const overlay=document.createElement('div');overlay.className='analysis-labels';canvas.parentElement.append(overlay);
 const look={};
  
 function ribbon(id,order){const material=ribbonMaterial({...CAPAS[id].look,color:'#fff'});material.toneMapped=false;const mesh=new THREE.Mesh(new THREE.BufferGeometry(),material);mesh.frustumCulled=false;mesh.renderOrder=order;mesh.visible=false;scene.add(mesh);return mesh;}
 const fill=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
 fill.renderOrder=9990;fill.frustumCulled=false;fill.visible=false;scene.add(fill);
 const mesh={area:fill,grid:ribbon('grid',9991),isochrones:ribbon('isochrones',9992),direction:ribbon('direction',9993)};
 function draw(id,lines){
  mesh[id].geometry.dispose();mesh[id].geometry=ribbonsGeometry(lines);
 }
 const setLabels=(id,list)=>{for(let i=labels.length-1;i>=0;i--)if(labels[i].id===id){labels[i].el.remove();labels.splice(i,1);}for(const [text,x,y] of list){const el=document.createElement('span');el.className='analysis-label growth-layer-label';el.textContent=text;overlay.append(el);labels.push({id,el,at:new THREE.Vector3(x,y,Z)});}};
 const plate=()=>micelioRate(window.esporaFields||{},window.esporaAmbient||{}).plate.diameterMm||90;
  
 function byDay(){
  const probe=[4,8,12,20].map(d=>fronts.materialContourAt(timeAtDay(d)).reduce((a,b)=>a+b,0).toFixed(3)).join();
  if(probe!==historyKey){historyKey=probe;history=[];}
  return d=>history[d]??=fronts.materialContourAt(timeAtDay(d));
 }
 const mean=r=>r.reduce((a,b)=>a+b,0)/r.length;
 const place=(r,i,n)=>[r*Math.cos(i/n*TAU),r*Math.sin(i/n*TAU),Z];
 const update_={
  area(){
   const {clean:r,triangles}=fronts.activeAt(growth),n=r.length,points=[],index=[];
   if(triangles)for(let i=0;i<triangles.length;i+=2)points.push(triangles[i],triangles[i+1],Z);
   else{points.push(0,0,Z);for(let i=0;i<n;i++){points.push(...place(r[i],i,n));index.push(0,i+1,(i+1)%n+1);}}
   fill.geometry.dispose();fill.geometry=new THREE.BufferGeometry();fill.geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));if(!triangles)fill.geometry.setIndex(index);
   const areaAt=time=>{const clean=fronts.materialContourAt(time);return areaPercent(clean)*fronts.shareAt(time,clean);},percent=areaAt(growth),cm2=Math.PI*(plate()/20)**2,day=dayAtTime(growth),before=day>2?areaAt(timeAtDay(day-1)):null,delta=before===null?null:(percent-before)/100*cm2;
   $('area-percent').textContent=coma(percent)+' %';$('area-cm2').textContent=coma(percent/100*cm2)+' cm²';
   $('area-rate').textContent=delta===null?'—':Math.abs(delta)<.05?'Sin cambios':(delta>0?'+':'−')+coma(Math.abs(delta))+' cm²';
  },
  direction(){
   const at=byDay(),day=dayAtTime(growth),mm=plate()/2/AGAR_RADIUS,lines=[],spokes=24;
   for(let d=1;d+1<=Math.floor(day);d++){
    const a=at(d),b=at(d+1);if(mean(b)<.05)continue;
    for(let s=0;s<spokes;s++){
     const k=Math.round(s/spokes*a.length)%a.length,from=a[k],length=(b[k]-from)*.72;if(length<.05)continue;
     const p=place(from,k,a.length),q=place(from+length,k,a.length),head=Math.min(.13,length*.45),angle=k/a.length*TAU;
     lines.push([...p,...q]);
     for(const turn of [2.6,-2.6])lines.push([...q,q[0]+head*Math.cos(angle+turn),q[1]+head*Math.sin(angle+turn),Z]);
    }
    if(mean(a)/AGAR_RADIUS>.995)break;
   }
   draw('direction',lines);
   const now=fronts.materialContourAt(growth),prev=day>2?fronts.materialContourAt(timeAtDay(day-1)):null,speed=prev?(mean(now)-mean(prev))*mm:null;
   const complete=mean(now)/AGAR_RADIUS>.995,started=mean(now)>.05;
   $('direction-speed').textContent=complete?'Placa completa':speed===null||!started?'Sin avance todavía':coma(speed)+' mm por día';
    
   let ref=now;if(complete)for(let d=Math.floor(day);d>1;d--){const r=at(d);if(mean(r)/AGAR_RADIUS<.9){ref=r;break;}}
   const sectors=sectorMeans(Array.from(ref)),best=sectors.indexOf(Math.max(...sectors));
   $('direction-sector').textContent=started?SECTORES[best]:'—';$('direction-spread').textContent=started?coma((Math.max(...sectors)-Math.min(...sectors))*mm)+' mm':'—';
  },
  isochrones(){
   const at=byDay(),step=Number($('isochrones-step').value),radius=d=>mean(at(d))/AGAR_RADIUS*100,days=isochroneDays(dayAtTime(growth),step,radius);
   draw('isochrones',days.map(d=>{const r=at(d),line=[];for(let i=0;i<=r.length;i++)line.push(...place(r[i%r.length],i,r.length));return line;}));
    
   const list=[];let last=-1;for(const d of days){const r=at(d),k=Math.round(r.length*.125),v=r[k];if(v-last<.42)continue;last=v;const [x,y]=place(v,k,r.length);list.push(['Día '+String(d).padStart(2,'0'),x,y]);}
   setLabels('isochrones',list);
   let first=null,full=null;for(let d=1;d<=60;d++){const r=radius(d);if(first===null&&r>=1)first=d;if(r>=99.5){full=d;break;}}
   $('isochrones-first').textContent=days.length?'Día '+days[0]:first?'Desde el día '+first:'Sin crecimiento';$('isochrones-full').textContent=full?'Día '+full:'No se completa';
  },
  grid(){
   const diameter=plate(),step=Number($('grid-step').value)*AGAR_RADIUS/(diameter/2),lines=[],n=Math.floor(AGAR_RADIUS/step+1e-6);
   for(let i=-n;i<=n;i++){const c=i*step,h=Math.sqrt(Math.max(0,AGAR_RADIUS**2-c*c));if(h<.01)continue;lines.push([c,-h,Z,c,h,Z],[-h,c,Z,h,c,Z]);}
   const y=-AGAR_RADIUS*.93,x1=AGAR_RADIUS*1.02,x0=x1-step;lines.push([x0,y,Z,x1,y,Z],[x0,y-.08,Z,x0,y+.08,Z],[x1,y-.08,Z,x1,y+.08,Z]);
   draw('grid',lines);
   const e=AGAR_RADIUS+.36;setLabels('grid',[['N',0,e],['E',e,0],['S',0,-e],['W',-e,0],[$('grid-step').value+' mm',(x0+x1)/2,y-.34]]);
   $('grid-diameter').textContent=coma(diameter,diameter%1?1:0)+' mm';
  }
 };
 function show(id){mesh[id].visible=visible[id];if(id==='area'){fill.material.color.set(look.area.color);fill.material.opacity=look.area.opacity/100;}else applyRibbon(mesh[id].material,look[id],performance.now());}
 function refresh(id){update_[id]();show(id);}
 function setVisible(id,on){visible[id]=on;setEye('layer-'+id,on);refresh(id);}
 for(const id of Object.keys(CAPAS)){
  const button=$('layer-'+id);button.onclick=e=>{e.preventDefault();setVisible(id,!visible[id]);if(visible[id])$('section-'+id).open=true;};
  look[id]=bindAppearance(id,CAPAS[id].eye,CAPAS[id].look,()=>show(id));
   
  $('section-'+id).addEventListener('toggle',()=>{if($('section-'+id).open)refresh(id);});
 }
 $('isochrones-step').onchange=()=>refresh('isochrones');$('grid-step').onchange=()=>refresh('grid');
 const projected=new THREE.Vector3();
 return {
  update(time){growth=time;for(const id of Object.keys(CAPAS))if(id!=='grid'&&(visible[id]||$('section-'+id).open))refresh(id);},
  invalidate(){historyKey='';if(visible.grid)refresh('grid');},
  resize(w,h){resolution=[w,h];for(const id of ['grid','isochrones','direction'])mesh[id].material.uniforms.resolution.value.set(...resolution);},
  setVisible,
  render(){for(const id of ['grid','isochrones','direction'])if(visible[id]&&look[id].style==='pulse')applyRibbon(mesh[id].material,look[id],performance.now());const w=canvas.clientWidth,h=canvas.clientHeight;for(const l of labels){if(!visible[l.id]){l.el.hidden=true;continue;}projected.copy(l.at).project(camera);l.el.hidden=projected.z>1;l.el.style.left=(projected.x*.5+.5)*w+'px';l.el.style.top=(-projected.y*.5+.5)*h+'px';}},
  get state(){return {...visible};}
 };
}
