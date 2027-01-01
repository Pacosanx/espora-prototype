import {PALETTE,COLOR_FAMILIES} from './palette.js';
import * as THREE from 'three';
import {interpolate,smooth,centerAt} from './motion.js';
import {applyContext} from './context.js';
import {hash,chooseRingIds} from './emission-rings.js';
import {PARTS,CARRIER,vertexPart} from './specimen-parts.js';
export {PARTS,CARRIER,vertexPart} from './specimen-parts.js';
export function partBox(p,part){const box=new THREE.Box3(),v=new THREE.Vector3();for(let i=0;i<p.length/3;i++)if(!part||vertexPart(i)===part)box.expandByPoint(v.set(p[i*3],p[i*3+1],p[i*3+2]));return box;}
export function primaryMeasure(p,part){const s=partBox(p,part).getSize(new THREE.Vector3());return part==='stem'?s.z:Math.max(s.x,s.y);}
export function contour(p,part){
 const result=[];
 const loop=(first)=>{for(let i=0;i<256;i++){const a=(first+i)*3,b=(first+(i+1)%256)*3;result.push(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2]);}};
 if(part==='stem'){loop(CARRIER.fleshStart+256);loop(CARRIER.fleshStart+256*11);for(let angle=0;angle<256;angle+=64)for(let ring=1;ring<11;ring++){const a=(CARRIER.fleshStart+ring*256+angle)*3,b=a+256*3;result.push(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2]);}}
 else {loop(CARRIER.rimStart);if(part==='gills')for(let gill=0;gill<128;gill+=8)for(let u=0;u<32;u++){const a=(gill*33*8+u*8)*3,b=a+24;result.push(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2]);}}
 return result;
}
 
export class Ribbons extends THREE.Mesh {
 constructor(tint,depthTest=false){
  const geometry=new THREE.InstancedBufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,-1,0,1,1,0,0,1,0],3));
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest,side:THREE.DoubleSide,uniforms:{tint:{value:new THREE.Color(tint)},opacity:{value:.45},width:{value:2},resolution:{value:new THREE.Vector2(1,1)},pattern:{value:0},time:{value:0}},
   vertexShader:`attribute vec3 start;attribute vec3 end;uniform vec2 resolution;uniform float width;varying float along;varying float side;
   void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(start,1.);vec4 b=projectionMatrix*modelViewMatrix*vec4(end,1.);vec2 delta=(b.xy/b.w-a.xy/a.w)*resolution*.5;float len=max(length(delta),.001);vec2 n=vec2(-delta.y,delta.x)/len;vec4 c=mix(a,b,position.x);c.xy+=n*position.y*width/resolution*c.w;gl_Position=c;along=position.x*len;side=position.y;}`,
   fragmentShader:`uniform vec3 tint;uniform float opacity;uniform float pattern;uniform float time;varying float along;varying float side;
   void main(){float alpha=opacity*(1.-smoothstep(.65,1.,abs(side)));if(pattern>.5&&pattern<1.5)alpha*=1.-smoothstep(2.,3.,mod(along,7.));if(pattern>1.5)alpha*=.55+.45*sin(time*3.-along*.025);if(alpha<.01)discard;gl_FragColor=vec4(tint,alpha);\n#include <colorspace_fragment>\n}`});
  super(geometry,material);this.frustumCulled=false;this.renderOrder=5;
 }
 setSegments(values){const count=values.length/6,a=new Float32Array(count*3),b=new Float32Array(count*3);for(let i=0;i<count;i++){a.set(values.slice(i*6,i*6+3),i*3);b.set(values.slice(i*6+3,i*6+6),i*3);}this.geometry.setAttribute('start',new THREE.InstancedBufferAttribute(a,3));this.geometry.setAttribute('end',new THREE.InstancedBufferAttribute(b,3));this.geometry.instanceCount=count;}
 style(opacity,width,pattern){const u=this.material.uniforms;u.opacity.value=opacity;u.width.value=width;u.pattern.value=pattern==='pulse'?2:pattern==='dotted'?1:0;}
 frame(t,w,h){const u=this.material.uniforms;u.time.value=t;u.resolution.value.set(w,h);}
}
function pointMaterial(color,size=2.5){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{tint:{value:new THREE.Color(color)},opacity:{value:.45},size:{value:size}},vertexShader:`uniform float size;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}`,fragmentShader:`uniform vec3 tint;uniform float opacity;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.6,1.,r))*opacity;if(a<.01)discard;gl_FragColor=vec4(tint,a);\n#include <colorspace_fragment>\n}`});}
function clipOverlay(material,line){
 material.uniforms.cutOn={value:0};material.uniforms.cutPlane={value:new THREE.Vector4()};
 material.vertexShader='varying vec3 sectionPosition;\n'+material.vertexShader.replace('void main(){','void main(){sectionPosition='+ (line?'mix(start,end,position.x)':'position')+';');
 material.fragmentShader='uniform float cutOn;uniform vec4 cutPlane;varying vec3 sectionPosition;\n'+material.fragmentShader.replace('void main(){','void main(){if(cutOn>.5&&dot(cutPlane.xyz,sectionPosition)+cutPlane.w<0.)discard;');
}
export class DemoOverlays{
 constructor({scene,camera,geometry,manifest,frames,bindings,weights,gills,neckIds,stage}){
  Object.assign(this,{scene,camera,geometry,manifest,frames,bindings,weights,gills,neckIds,stage});
  this.part='cap';this.state={};this.visibleParts={cap:true,stem:true,gills:true};this.compared=0.5862;this.currentContour=true;this.previousContour=true;this.styles={morph:[.45,2,'solid'],comparison:[.45,1,'solid'],spores:[.45,1,'solid']};
  this.colors={morph:'green',comparison:'cyan',spores:'pink'};
  this.previous=frames[0].slice();this.mm=manifest.mmPerUnit??84.2/primaryMeasure(frames.at(-1),'cap');this.labels=[];this.selections={morph:null,comparison:null};this.sporeCount=400;
  this.current=new Ribbons(PALETTE.green);this.old=new Ribbons(PALETTE.cyan);this.measureLines=new Ribbons(PALETTE.green);this.trails=new Ribbons(PALETTE.pink);this.boundsLines=new Ribbons(PALETTE.white);
  for(const mesh of [this.current,this.old,this.measureLines,this.trails,this.boundsLines]){mesh.visible=false;scene.add(mesh);}
  this.particleGeometry=new THREE.BufferGeometry();this.particleGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(1200*3),3));this.particles=new THREE.Points(this.particleGeometry,pointMaterial(PALETTE.pink));this.particles.frustumCulled=false;this.particles.renderOrder=6;scene.add(this.particles);
  this.depositGeometry=new THREE.BufferGeometry();this.depositGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(1200*3),3));this.deposits=new THREE.Points(this.depositGeometry,pointMaterial(PALETTE.pinkDark,2));this.deposits.frustumCulled=false;this.deposits.renderOrder=6;scene.add(this.deposits);
  this.sectorPoints={};
  for(const layer of ['morph','comparison']){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));const point=new THREE.Points(geometry,pointMaterial(this.color(layer),10));point.material.uniforms.opacity.value=1;point.renderOrder=7;point.frustumCulled=false;point.visible=false;scene.add(point);this.sectorPoints[layer]=point;}
  this.clippedOverlays=[this.current,this.old,this.trails,this.particles,this.deposits,...Object.values(this.sectorPoints)];
  for(const mesh of this.clippedOverlays)clipOverlay(mesh.material,mesh instanceof Ribbons);
  this.emitterIds=chooseRingIds(gills,'gills',1200);this.origins=new Float32Array(1200*3);this.segments=[];
 }
 color(layer,dark=false){return COLOR_FAMILIES[this.colors[layer]][dark?'dark':'bright'];}
 applyColors(){
  const tint=(mesh,color)=>mesh.material.uniforms.tint.value.set(color);
  tint(this.current,this.color(this.state.morph?'morph':'comparison'));
  tint(this.old,this.color('comparison',!this.state.morph));
  tint(this.measureLines,this.color('morph'));tint(this.trails,this.color('spores'));
  tint(this.particles,this.color('spores'));tint(this.deposits,this.color('spores',true));
  for(const [layer,point] of Object.entries(this.sectorPoints))tint(point,this.color(layer));
 }
 label(text,position,muted=false,color=null){const el=document.createElement('div');el.className='annotation'+(muted?' muted':'');if(!color&&!muted)color=this.color('morph');if(color)el.style.color=color;el.textContent=text;document.getElementById('viewport-annotations').appendChild(el);this.labels.push({el,position});return el;}
 clearLabels(){for(const {el} of this.labels)el.remove();this.labels=[];}
 hide(){for(const mesh of [this.current,this.old,this.measureLines,this.trails,this.boundsLines,this.particles,this.deposits,...Object.values(this.sectorPoints)])mesh.visible=false;this.clearLabels();}
 update(p,growth,context,amount){
  this.positions=p;this.growth=growth;this.context=context;this.amount=amount;this.clearLabels();this.applyColors();
  interpolate(this.manifest.keys,this.frames,this.compared,this.previous);applyContext(this.previous,this.compared,context,amount,this.neckIds);
  if(growth===0){this.hide();for(const id of ['measure-primary','measure-secondary','measure-height','spore-height','module-cap-diameter','module-cap-thickness','module-height','module-stem-diameter'])document.getElementById(id).textContent='0,0 mm';for(const id of ['spore-count-value','module-spore-count'])document.getElementById(id).textContent='0';return;}
  const shown=this.visibleParts[this.part],box=partBox(p),size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());this.box=box;
  const primary=primaryMeasure(p,this.part)*this.mm,height=size.z*this.mm,capBox=partBox(p,'cap');
  document.getElementById('measure-primary-label').textContent=this.part==='stem'?'Altura del pie':this.part==='gills'?'Extensión del himenio':'Diámetro del sombrero';
  document.getElementById('measure-secondary-label').textContent=this.part==='stem'?'Diámetro del pie':this.part==='gills'?'Cantidad de laminillas':'Grosor del tejido';
  const stemSize=partBox(p,'stem').getSize(new THREE.Vector3());
   
  let thickness=0;for(let a=0;a<256;a++){const under=(CARRIER.fleshStart+20*256+a)*3,top=(CARRIER.fleshStart+36*256+a)*3;thickness+=Math.abs(p[top+2]-p[under+2]);}thickness=thickness/256*this.mm;
  const fmt=x=>x.toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1});
  document.getElementById('measure-primary').textContent=fmt(primary)+' mm';document.getElementById('measure-secondary').textContent=this.part==='gills'?'128':fmt(this.part==='stem'?Math.max(stemSize.x,stemSize.y)*this.mm:thickness)+' mm';
  document.getElementById('measure-height').textContent=fmt(height)+' mm';document.getElementById('spore-height').textContent=fmt(height)+' mm';document.querySelectorAll('.selected-part-name').forEach(el=>el.textContent=PARTS[this.part].toUpperCase());
  for(const [id,value] of [['module-cap-diameter',primaryMeasure(p,'cap')*this.mm],['module-cap-thickness',thickness],['module-height',height],['module-stem-diameter',Math.max(stemSize.x,stemSize.y)*this.mm]])document.getElementById(id).textContent=fmt(value)+' mm';
  const count=smooth(.60,.95,growth)>.001?this.sporeCount:0;for(const id of ['spore-count-value','module-spore-count'])document.getElementById(id).textContent=count.toLocaleString('es-AR');
  this.current.setSegments(contour(p,this.part));this.old.setSegments(contour(this.previous,this.part));
  this.current.style(...(this.state.morph?this.styles.morph:this.styles.comparison));this.old.style(...this.styles.comparison);
  this.current.visible=shown&&(this.state.morph||(this.state.comparison&&this.currentContour));this.old.visible=shown&&this.state.comparison&&this.previousContour&&this.compared>0;
  this.measureLines.visible=this.state.morph&&shown;this.measureLines.style(...this.styles.morph);
  const partBounds=partBox(p,this.part),z=partBounds.max.z+.06,segments=[];
  const dimensionLabel=partBounds.getCenter(new THREE.Vector3());
  if(this.part==='stem'){
   const x=partBounds.max.x+.08;segments.push(x,dimensionLabel.y,partBounds.min.z,x,dimensionLabel.y,partBounds.max.z);
   for(const height of [partBounds.min.z,partBounds.max.z])segments.push(x-.035,dimensionLabel.y,height,x+.035,dimensionLabel.y,height);
   dimensionLabel.x=x+.20;
  }else{
   segments.push(partBounds.min.x,c.y,z,partBounds.max.x,c.y,z);
   for(const x of [partBounds.min.x,partBounds.max.x])segments.push(x,c.y-.035,z,x,c.y+.035,z);
   dimensionLabel.set((partBounds.min.x+partBounds.max.x)/2,c.y,z+.10);
  }
  this.measureLines.setSegments(segments);
  if(this.measureLines.visible)this.label(`${PARTS[this.part]} · ${fmt(primary)} mm`,dimensionLabel,false,this.color('morph'));
  if(this.old.visible){const prevBox=partBox(this.previous,this.part);this.label('Comparado · '+fmt(primaryMeasure(this.previous,this.part)*this.mm)+' mm',prevBox.getCenter(new THREE.Vector3()).setZ(prevBox.max.z+.1),true,this.color('comparison'));}
  const edges=[];const mn=box.min,mx=box.max;for(let axis=0;axis<3;axis++)for(let b=0;b<2;b++)for(let d=0;d<2;d++){const a=[mn.x,mn.y,mn.z],e=a.slice();a[(axis+1)%3]=e[(axis+1)%3]=b?mx.getComponent((axis+1)%3):mn.getComponent((axis+1)%3);a[(axis+2)%3]=e[(axis+2)%3]=d?mx.getComponent((axis+2)%3):mn.getComponent((axis+2)%3);e[axis]=mx.getComponent(axis);edges.push(...a,...e);}
  this.boundsLines.setSegments(edges);this.boundsLines.visible=this.state.bounds||this.state.dimensions;this.boundsLines.style(.55,1,this.state.bounds?'dotted':'solid');
  if(this.state.dimensions){this.label(fmt(size.x*this.mm)+' mm',new THREE.Vector3(c.x,mn.y-.1,mn.z),true);this.label(fmt(size.y*this.mm)+' mm',new THREE.Vector3(mx.x+.1,c.y,mn.z),true);this.label(fmt(height)+' mm',new THREE.Vector3(mx.x+.08,c.y,c.z),true);}
  if(this.state.spores&&this.visibleParts.gills){for(let i=0;i<this.sporeCount;i++)centerAt(p,this.bindings,this.weights,this.emitterIds[i],this.origins.subarray(i*3,i*3+3));this.updateTrails();}
  const sporeMaturity=smooth(.60,.95,growth),showSpores=this.state.spores&&this.visibleParts.gills&&sporeMaturity>.001;
  this.trails.visible=showSpores&&this.state.trajectories;this.particles.visible=showSpores&&this.state.density;this.deposits.visible=showSpores&&this.state.deposit;
  this.trails.style(this.styles.spores[0]*sporeMaturity,this.styles.spores[1],this.styles.spores[2]);this.particles.material.uniforms.opacity.value=this.styles.spores[0]*sporeMaturity;this.deposits.material.uniforms.opacity.value=this.styles.spores[0]*sporeMaturity;this.particleGeometry.setDrawRange(0,this.sporeCount);this.depositGeometry.setDrawRange(0,this.sporeCount);
  this.updateSectors(p,growth);
  return {primary,height,thickness};
 }
 updateSectors(p,growth){
  for(const [layer,point] of Object.entries(this.sectorPoints)){
   const selected=this.selections[layer];point.visible=!!selected&&!!this.state[layer]&&!!this.visibleParts[selected.part]&&growth>0;
   if(!selected)continue;
   const v=new THREE.Vector3();for(let j=0;j<3;j++){const id=selected.ids[j]*3;v.addScaledVector(new THREE.Vector3(p[id],p[id+1],p[id+2]),selected.weights[j]);}
   point.geometry.attributes.position.setXYZ(0,v.x,v.y,v.z+.004);point.geometry.attributes.position.needsUpdate=true;
   if(point.visible&&(!this.cutaway||this.cutaway.contains(v)))this.label(layer==='morph'?'Sector · Análisis morfológico':'Sector · Comparación de crecimiento',v.clone().add(new THREE.Vector3(0,0,.08)),false,this.color(layer));
  }
 }
 path(i,t,out){const s=i*3,ox=this.origins[s],oy=this.origins[s+1],oz=this.origins[s+2],drop=Math.max(.02,oz-this.box.min.z+.12);const dx=(hash(i,541)-.5)*.44,dy=(hash(i,549)-.5)*.44;out.set(ox+dx*t*t+.014*Math.sin(t*9+i)*t,oy+dy*t*t+.014*Math.cos(t*8+i)*t,oz-drop*t);return out;}
 updateTrails(){const segments=[],a=new THREE.Vector3(),b=new THREE.Vector3();for(let i=0;i<Math.min(48,Math.ceil(this.sporeCount/12));i++)for(let j=0;j<12;j++){this.path(i,j/12,a);this.path(i,(j+1)/12,b);segments.push(...a.toArray(),...b.toArray());}this.trails.setSegments(segments);const dep=this.depositGeometry.attributes.position;for(let i=0;i<this.sporeCount;i++){this.path(i,1,b);dep.setXYZ(i,b.x,b.y,b.z);}dep.needsUpdate=true;}
 frame(time,width,height){
  for(const mesh of this.clippedOverlays){mesh.material.uniforms.cutOn.value=this.cutaway?.enabled?1:0;const p=this.cutaway?.plane;if(p)mesh.material.uniforms.cutPlane.value.set(p.normal.x,p.normal.y,p.normal.z,p.constant);}
  for(const mesh of [this.current,this.old,this.measureLines,this.trails,this.boundsLines])mesh.frame(time,width,height);
  if(this.particles.visible){const p=this.particleGeometry.attributes.position,v=new THREE.Vector3();for(let i=0;i<this.sporeCount;i++){const age=(time*(.10+.03*hash(i,931))+hash(i,941))%1;this.path(i,age,v);p.setXYZ(i,v.x,v.y,v.z);}p.needsUpdate=true;}
  const rect=this.stage.getBoundingClientRect(),occupied=[];for(const item of this.labels){const v=item.position.clone().project(this.camera);let x=(v.x+1)*.5*rect.width,y=(1-v.y)*.5*rect.height;item.el.hidden=v.z<-1||v.z>1||x<0||x>rect.width||y<75||y>rect.height-8;
   if(!item.el.hidden){item.width??=item.el.offsetWidth;const width=item.width;x=Math.max(width/2+8,Math.min(rect.width-width/2-8,x));for(let tries=0;tries<8&&occupied.some(r=>Math.abs(r.y-y)<25&&Math.abs(r.x-x)<(r.width+width)/2+8);tries++)y+=26;occupied.push({x,y,width});item.el.hidden=y>rect.height-12;}
   item.el.style.left=rect.left+x+'px';item.el.style.top=rect.top+y+'px';}
 }
}
