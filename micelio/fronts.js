import * as THREE from 'three';
import {AGAR_RADIUS} from './lifecycle.js';
import {syncNumberControl} from '/espora-prototype/design-system/components/number-control.js';
import {ACTIVE_RETENTION,retentionAt,activeShare,activeShape} from './active-area.js';
import {contourOf,heatActivity} from './plate-contour.js';

 
export function ribbonGeometry(points){
 const start=[],end=[],endpoint=[],side=[],distance=[];let total=0;
 for(let i=0;i<points.length/3-1;i++){
  const a=points.slice(i*3,i*3+3),b=points.slice(i*3+3,i*3+6),length=Math.hypot(...a.map((v,k)=>b[k]-v));
  for(const [at,sign] of [[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]]){
   start.push(...a);end.push(...b);endpoint.push(at);side.push(sign);distance.push(total+at*length);
  }total+=length;
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(start,3));
 geometry.setAttribute('segmentEnd',new THREE.Float32BufferAttribute(end,3));
 for(const [name,array] of [['endpoint',endpoint],['side',side],['lineDistance',distance]])geometry.setAttribute(name,new THREE.Float32BufferAttribute(array,1));
 return geometry;
}
 
export function ribbonsGeometry(lines){
 const parts=lines.map(ribbonGeometry),out=new THREE.BufferGeometry();
 for(const [name,size] of [['position',3],['segmentEnd',3],['endpoint',1],['side',1],['lineDistance',1]]){
  const total=parts.reduce((n,p)=>n+p.attributes[name].array.length,0),array=new Float32Array(total);let at=0;for(const p of parts){array.set(p.attributes[name].array,at);at+=p.attributes[name].array.length;}
  out.setAttribute(name,new THREE.BufferAttribute(array,size));
 }
 return out;
}
export function ribbonMaterial(a){
 return new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,
  uniforms:{color:{value:new THREE.Color(a.color)},alpha:{value:a.opacity/100},width:{value:a.width},resolution:{value:new THREE.Vector2(1,1)},dashed:{value:a.style==='dashed'}},
  vertexShader:`attribute vec3 segmentEnd; attribute float endpoint; attribute float side; attribute float lineDistance;
   uniform vec2 resolution; uniform float width; varying float vDistance;
   void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.0);vec4 b=projectionMatrix*modelViewMatrix*vec4(segmentEnd,1.0);
    vec2 delta=(b.xy/b.w-a.xy/a.w)*resolution;float len=length(delta);vec2 normal=len>0.00001?vec2(-delta.y,delta.x)/len:vec2(0.0);
    vec4 p=mix(a,b,endpoint);p.xy+=normal*side*width/resolution*p.w;gl_Position=p;vDistance=lineDistance;}`,
  fragmentShader:`uniform vec3 color;uniform float alpha;uniform bool dashed;varying float vDistance;
   void main(){if(dashed&&mod(vDistance,0.24)>0.14)discard;gl_FragColor=vec4(color,alpha);
    #include <colorspace_fragment>
   }`
 });
}

export async function createGrowthFronts(scene){
 const response=await fetch('./data/fronts.json');if(!response.ok)throw Error('No se pudieron cargar los frentes de crecimiento.');
 const data=await response.json();
 const defaults=[{name:'Frente actual',color:'#d4fe00',opacity:90,width:1.5,style:'dashed',visible:true},
  {name:'Frente comparado',color:'#d4fe00',opacity:45,width:1,style:'dashed',visible:true}];
 let selected=0,lastGrowth=-1,comparison=null,visible=false,competition;
 let shape=null,shapeKey=[];
  
 const contourAt=(time,target)=>contourOf(data,time,competition,target);
 const affectedAt=time=>!!competition?.activeAt(time);
  
 const shareAt=(time,clean=contourAt(time))=>affectedAt(time)?activeShare(competition.model,competition.frameAt(time),clean):1;
  
 function hasMycelium(time,x,y,clean=contourAt(time)){
  const a=(Math.atan2(y,x)+Math.PI*2)%(Math.PI*2)/(Math.PI*2);if(Math.hypot(x,y)>clean[Math.floor(a*data.bins)%data.bins])return false;
  return !affectedAt(time)||retentionAt(competition.model,competition.frameAt(time),x,y)>=ACTIVE_RETENTION;
 }
  
 function activeAt(time){
  if(!affectedAt(time))return cleanShape(contourAt(time));
   
  const {model}=competition;if(shapeKey[0]===time&&shapeKey[1]===model)return shape;
  const clean=contourAt(time);shapeKey=[time,model];return shape={clean,...activeShape(model,competition.frameAt(time),clean)};
 }
 function cleanShape(clean){
  return {clean,triangles:null,outlines:[Array.from({length:data.bins+1},(_,i)=>{const k=i%data.bins,a=k/data.bins*Math.PI*2;return [clean[k]*Math.cos(a),clean[k]*Math.sin(a)];})]};
 }
 const scratch=new Float32Array(data.bins);
  
 const radius=time=>{const clean=contourAt(time,scratch);return clean.reduce((a,b)=>a+b,0)/data.bins/AGAR_RADIUS*100*Math.sqrt(shareAt(time,clean));};
 const fronts=defaults.map((appearance,index)=>{
  const geometry=new THREE.BufferGeometry();
  const material=ribbonMaterial(appearance);
  material.toneMapped=false;
  const line=new THREE.Mesh(geometry,material);line.renderOrder=10000+index;line.frustumCulled=false;line.visible=false;scene.add(line);
  return {appearance,line,material,time:0};
 });
 const $=id=>document.getElementById(id);
 function sync(resetDraft=false){
  const a=fronts[selected].appearance;
  $('appearance-title').textContent=a.name;
  $('front-opacity').value=a.opacity;$('front-opacity-value').textContent=a.opacity+'%';
  $('front-width').value=a.width;$('front-color').value=a.color;$('front-style').value=a.style;
  syncNumberControl(document,'front-opacity',resetDraft);
  syncNumberControl(document,'front-width',resetDraft);
  fronts.forEach((f,i)=>{$('front-select-'+i).setAttribute('aria-pressed',String(i===selected));$('front-visible-'+i).checked=f.appearance.visible;});
  document.dispatchEvent(new CustomEvent('front-appearance',{detail:{selected,appearance:{...a}}}));
 }
 function apply(){
  const {appearance:a,material}=fronts[selected];
  material.uniforms.color.value.set(a.color);material.uniforms.width.value=a.width;material.uniforms.alpha.value=a.opacity/100;
  material.uniforms.dashed.value=a.style==='dashed';
  fronts[selected].line.visible=visible&&a.visible&&fronts[selected].time>0;
  sync();
 }
 fronts.forEach((f,i)=>{
  $('front-select-'+i).onclick=()=>{selected=i;sync(true);};
  $('front-visible-'+i).onchange=e=>{f.appearance.visible=e.target.checked;f.line.visible=visible&&f.appearance.visible&&f.time>0;};
 });
 $('front-opacity').oninput=e=>{fronts[selected].appearance.opacity=Number(e.target.value);apply();};
 $('front-width').oninput=e=>{const v=Number(e.target.value);if(Number.isFinite(v)&&v>=.5&&v<=6){fronts[selected].appearance.width=v;apply();}};
 $('front-color').oninput=e=>{fronts[selected].appearance.color=e.target.value;apply();};
 $('front-style').onchange=e=>{fronts[selected].appearance.style=e.target.value;apply();};
 sync();
 const api={
  setCompetition(value){competition=value;lastGrowth=-1;},
  invalidate(){lastGrowth=-1;shapeKey=[];},
  update(growth){
   if(growth===lastGrowth)return;lastGrowth=growth;
   fronts.forEach((f,index)=>{
    const g=index===0?growth:comparison??Math.max(0,growth-.15);f.time=g;
    if(!visible)return;
    f.line.geometry.dispose();f.line.geometry=ribbonsGeometry(activeAt(g).outlines.map(line=>line.flatMap(([x,y])=>[data.center[0]+x,data.center[1]+y,data.planeZ])));f.line.visible=visible&&g>0&&f.appearance.visible;
   });
  },
  resize(w,h){for(const f of fronts)f.material.uniforms.resolution.value.set(w,h);},
  animate(time){for(const f of fronts)f.material.uniforms.alpha.value=f.appearance.opacity/100*(f.appearance.style==='pulse'?.55+.45*(.5+.5*Math.sin(time*.003)):1);},
  setVisible(value){const redraw=value&&!visible;visible=value;if(redraw&&lastGrowth>=0){const growth=lastGrowth;lastGrowth=-1;api.update(growth);}for(const f of fronts)f.line.visible=visible&&f.time>0&&f.appearance.visible;},
  compare(time){comparison=time===null?null:Math.max(0,Math.min(1,time));const growth=lastGrowth;lastGrowth=-1;api.update(Math.max(0,growth));},
  radius,
   
  outlines(){return lastGrowth<0?[]:activeAt(lastGrowth).outlines;},
  activeAt,shareAt,hasMycelium,
   
  activityAt:time=>heatActivity(competition,time),
   
  get competitionKey(){return affectedAt(1)?competition.model:null;},
   
  materialContourAt:contourAt,
  series:Array.from({length:181},(_,i)=>({time:i/180,value:radius(i/180)})),
  get state(){return fronts.map(f=>({...f.appearance,time:f.time}));}
 };
 return api;
}
