import * as THREE from 'three';
import {dateLabel} from './calendar.js';
import {createThermalField} from './thermal-field.js';
import {thermalPixels} from './thermal-palette.js';
import {COLOR_FAMILIES} from './palette.js';
import {ribbonGeometry,ribbonMaterial} from './fronts.js';
import {applyRibbon} from './layer-appearance.js';
import {thermalCelsius,formatCelsius} from './thermal-base.js';
import {clockKey} from './lifecycle.js';
import {DAY_SPAN} from '../cultivation-scenario.js';
import {plateDiameterMm,worldPerMm} from './plate-scale.js';
const AGAR=4.3,Z=.25;
 
let WORLD_PER_MM=AGAR/45;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const celsius=v=>formatCelsius(thermalCelsius(v));
export function createAnalysisLayers(scene,camera,canvas,orbit,fronts,pause,{contamination}={}){
 let growth=0,temperature=false,extraction=false,picking=null,selected=null,nextId=1,radius=AGAR*.08,reading='',probe=null,frontPoint=null;
 let shape='circle',dimensions={diameter:12,width:12,height:8},drawing=null,sketch=null;
 let moldProbe=null,measurementStart=null,measurementEnd=null,distanceMm=null,contaminationAnalysis=true,measureVisible=true,measureLook={color:'#fafafa',opacity:100,width:1.5,style:'solid'};
 const zoneAppearance={color:COLOR_FAMILIES.cyan.bright,opacity:45,strokeWidth:1,style:'dashed'};
 const zones=[],listeners=new Set(),ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),-Z),hit=new THREE.Vector3();
 const thermal=createThermalField(fronts.materialContourAt,{activityAt:fronts.activityAt});
  
 let heatMold=fronts.competitionKey,heatClock=clockKey();const heatListeners=new Set();
 const heatSeries=()=>({means:thermal.means,span:DAY_SPAN});
 function refreshHeat(){
  const mold=fronts.competitionKey,clock=clockKey();if(mold===heatMold&&clock===heatClock)return;
  heatMold=mold;heatClock=clock;thermal.rebuildSoon(()=>{update(growth);for(const listener of heatListeners)listener(heatSeries());});
 }
 function spatialReadout(){
  const profile=[0,.25,.5,.75,.94].map(f=>{if(!f)return thermal.sample(0,0);let total=0;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;total+=thermal.sample(Math.cos(a)*AGAR*f,Math.sin(a)*AGAR*f);}return total/16;});
  const bands=[0,0,0,0,0];let cells=0;
  for(let y=0;y<thermal.size;y++)for(let x=0;x<thermal.size;x++){
   const px=(x+.5)/thermal.size*AGAR*2-AGAR,py=(y+.5)/thermal.size*AGAR*2-AGAR;
   if(Math.hypot(px,py)>AGAR)continue;
   bands[Math.min(4,Math.floor(thermal.values[y*thermal.size+x]*5))]++;cells++;
  }
  return {mean:thermal.mean,center:profile[0],edge:profile.at(-1),profile,bands:bands.map(n=>Math.round(n/cells*100))};
 }
 let thermalReadout=spatialReadout();
 const texture=new THREE.DataTexture(thermal.pixels,thermal.size,thermal.size,THREE.RedFormat,THREE.UnsignedByteType);texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
 const palette=new THREE.DataTexture(thermalPixels(),256,1,THREE.RGBAFormat);palette.colorSpace=THREE.SRGBColorSpace;palette.minFilter=palette.magFilter=THREE.LinearFilter;palette.needsUpdate=true;
 const uniforms={alpha:{value:.45},field:{value:texture},palette:{value:palette}};
 const vertexShader=`varying vec2 point;void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const thermalFragment=`varying vec2 point;uniform float alpha;uniform sampler2D field;uniform sampler2D palette;
 vec3 thermalColor(){float value=texture2D(field,point/8.6+.5).r;return texture2D(palette,vec2((value*255.+.5)/256.,.5)).rgb;}`;
  
  
 const washMaterial=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,uniforms,vertexShader,fragmentShader:`${thermalFragment}
 void main(){gl_FragColor=vec4(thermalColor(),alpha*.08);
 #include <colorspace_fragment>
 }`});
 const tintMaterial=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,uniforms,vertexShader,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,fragmentShader:`${thermalFragment}
 void main(){gl_FragColor=vec4(mix(vec3(1.),thermalColor(),alpha),1.);
 #include <colorspace_fragment>
 }`});
 const geometry=new THREE.CircleGeometry(AGAR,128);
 const wash=new THREE.Mesh(geometry,washMaterial);wash.position.z=Z;wash.renderOrder=10002;wash.visible=false;scene.add(wash);
 const heat=new THREE.Mesh(geometry,tintMaterial);heat.position.z=Z;heat.renderOrder=10003;heat.visible=false;scene.add(heat);
 const overlay=document.createElement('div');overlay.className='analysis-labels';canvas.parentElement.appendChild(overlay);
 const hint=document.createElement('div');hint.className='analysis-pick-hint';hint.hidden=true;hint.setAttribute('role','status');canvas.parentElement.appendChild(hint);
 function ring(color,rad){const group=new THREE.Group(),points=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*2;points.push(new THREE.Vector3(Math.cos(a)*rad,Math.sin(a)*rad,0));}const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:1}));line.renderOrder=10005;group.add(line);const fill=new THREE.Mesh(new THREE.CircleGeometry(rad,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.10,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));fill.renderOrder=10004;group.add(fill);scene.add(group);return group;}
 function label(text){const el=document.createElement('span');el.className='analysis-label';el.textContent=text;overlay.appendChild(el);return el;}
 function dispose(mark){scene.remove(mark.mesh);mark.mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});if(mark.distanceLine){scene.remove(mark.distanceLine);mark.distanceLine.geometry.dispose();mark.distanceLine.material.dispose();}mark.label.remove();}
 function makeMark(point,rad,color,text){const mesh=ring(color,rad);mesh.position.copy(point);return {mesh,label:label(text),position:point.clone()};}
 function sectorAt(x,y){const angle=(Math.atan2(x,y)+Math.PI*2)%(Math.PI*2);return ['N','NE','E','SE','S','SW','W','NW'][Math.round(angle/(Math.PI/4))%8];}
 function vertices(z){if(z.type==='circle')return Array.from({length:64},(_,i)=>({x:z.radius*Math.cos(i/64*Math.PI*2),y:z.radius*Math.sin(i/64*Math.PI*2)}));if(z.type==='rectangle'){const w=z.width/2,h=z.height/2;return[{x:-w,y:-h},{x:w,y:-h},{x:w,y:h},{x:-w,y:h}];}return z.points||[];}
 function polygonMeasure(points){if(points.length<3)return{areaMm2:0,perimeterMm:0};let area=0,perimeter=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-b.x*a.y;perimeter+=Math.hypot(b.x-a.x,b.y-a.y);}const scale=1/WORLD_PER_MM;return{areaMm2:Math.abs(area/2)*scale*scale,perimeterMm:perimeter*scale};}
 function zoneFits(z){return vertices(z).every(p=>Math.hypot(p.x+z.position.x,p.y+z.position.y)<=AGAR+.0001);}
 function zoneMesh(z){const pts=vertices(z),group=new THREE.Group();if(pts.length<3)return group;const shapePath=new THREE.Shape();shapePath.moveTo(pts[0].x,pts[0].y);for(const p of pts.slice(1))shapePath.lineTo(p.x,p.y);shapePath.closePath();
  const fill=new THREE.Mesh(new THREE.ShapeGeometry(shapePath),new THREE.MeshBasicMaterial({color:z.color,transparent:true,opacity:z.opacity/100*.10,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));fill.position.z=.004;fill.renderOrder=10004;group.add(fill);
  const lineGeometry=new THREE.BufferGeometry().setFromPoints([...pts.map(p=>new THREE.Vector3(p.x,p.y,.008)),new THREE.Vector3(pts[0].x,pts[0].y,.008)]);
  const lineMaterial=z.style==='dashed'?new THREE.LineDashedMaterial({color:z.color,dashSize:.095,gapSize:.065,transparent:true,opacity:z.opacity/100,depthTest:false,toneMapped:false}):new THREE.LineBasicMaterial({color:z.color,transparent:true,opacity:z.opacity/100,depthTest:false,toneMapped:false});lineMaterial.linewidth=z.strokeWidth;
  const outline=new THREE.Line(lineGeometry,lineMaterial);outline.computeLineDistances();outline.renderOrder=10005;group.add(outline);group.position.set(z.position.x,z.position.y,Z);scene.add(group);return group;}
 function makeZone(point,type=shape){const zone={id:nextId++,type,position:point.clone(),time:growth,color:zoneAppearance.color,opacity:zoneAppearance.opacity,strokeWidth:zoneAppearance.strokeWidth,style:zoneAppearance.style,diameter:dimensions.diameter,widthMm:dimensions.width,heightMm:dimensions.height,width:dimensions.width*WORLD_PER_MM,height:dimensions.height*WORLD_PER_MM,radius:dimensions.diameter*WORLD_PER_MM/2,points:[]};zone.mesh=zoneMesh(zone);zone.label=label('Zona '+zone.id);return zone;}
 function rebuildZone(z){if(z.mesh){scene.remove(z.mesh);z.mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}z.mesh=zoneMesh(z);}
 function clearSketch(){if(sketch){scene.remove(sketch);sketch.geometry?.dispose();sketch.material?.dispose();sketch=null;}drawing=null;}
 function redrawSketch(){if(sketch){scene.remove(sketch);sketch.geometry.dispose();sketch.material.dispose();}if(drawing.points.length<2){sketch=null;return;}sketch=new THREE.Line(new THREE.BufferGeometry().setFromPoints(drawing.points.map(p=>new THREE.Vector3(p.x,p.y,Z+.02))),new THREE.LineBasicMaterial({color:zoneAppearance.color,depthTest:false,toneMapped:false}));sketch.renderOrder=10006;scene.add(sketch);}
 function currentState(){
  let point=null;
  if(probe){const p=probe.position;point={sector:sectorAt(p.x,p.y),radiusMm:Math.round(Math.hypot(p.x,p.y)/WORLD_PER_MM),date:dateLabel(growth).replace('Día','DÍA').replace(' h',''),value:thermal.sample(p.x,p.y)};}
  const items=zones.map(z=>{const measure=z.type==='circle'?{areaMm2:Math.PI*z.diameter*z.diameter/4,perimeterMm:Math.PI*z.diameter}:z.type==='rectangle'?{areaMm2:z.width/WORLD_PER_MM*z.height/WORLD_PER_MM,perimeterMm:2*(z.width+z.height)/WORLD_PER_MM}:polygonMeasure(vertices(z));return{id:z.id,type:z.type,time:z.time,radius:z.radius,diameter:z.diameter,width:z.width/WORLD_PER_MM,height:z.height/WORLD_PER_MM,position:{x:z.position.x,y:z.position.y},points:z.points,areaMm2:measure.areaMm2,perimeterMm:measure.perimeterMm,sector:sectorAt(z.position.x,z.position.y),date:dateLabel(z.time).replace('Día','Día'),future:z.time>growth,color:z.color,opacity:z.opacity,strokeWidth:z.strokeWidth,style:z.style};});
  const active=items.find(z=>z.id===selected),activeShape=active?.type||shape;
  const moldPoint=moldProbe?{...contamination.sample(moldProbe.position.x,moldProbe.position.y,growth),xMm:moldProbe.position.x/WORLD_PER_MM,yMm:moldProbe.position.y/WORLD_PER_MM}:null;
  if(moldProbe)moldProbe.label.textContent=moldPoint.mold<.01?'Sin moho visible':(moldPoint.mold*100).toFixed(1).replace('.',',')+' % · moho local';
  return {temperature,extraction,picking,selected,radius,reading,contamination:{visible:contaminationAnalysis,probe:moldPoint},measure:{visible:measureVisible,distanceMm,pending:!!measurementStart&&!measurementEnd},frontPoint:frontPoint?{distanceMm:frontPoint.distanceMm,time:frontPoint.time}:null,shape:activeShape,dimensions:active?{diameter:active.diameter,width:active.width,height:active.height,opacity:active.opacity,color:active.color,strokeWidth:active.strokeWidth,style:active.style}:{...dimensions,...zoneAppearance},thermal:{...thermalReadout,probe:point},zones:items};
 }
 function emit(){for(const listener of listeners)listener(currentState());}
 function cancel(){clearSketch();if(measurementStart&&!measurementEnd){dispose(measurementStart);measurementStart=null;}picking=null;orbit.enabled=true;canvas.style.cursor='';hint.hidden=true;emit();}
 function clearContamination(){if(moldProbe)dispose(moldProbe);moldProbe=null;if(picking==='contamination')cancel();else emit();}
  
 function paintMeasure(){for(const mark of [measurementStart,measurementEnd].filter(Boolean)){mark.mesh.children.forEach((o,i)=>{o.material.color.set(measureLook.color);o.material.opacity=measureLook.opacity/100*(i?.1:1);});if(mark.distanceLine){applyRibbon(mark.distanceLine.material,measureLook,performance.now());mark.distanceLine.material.uniforms.resolution.value.set(canvas.clientWidth||1,canvas.clientHeight||1);}}}
 function clearMeasure(){for(const mark of [measurementStart,measurementEnd].filter(Boolean))dispose(mark);measurementStart=measurementEnd=null;distanceMm=null;if(picking==='measure')cancel();else emit();}
 function begin(mode){if(picking===mode){cancel();return;}if(picking)cancel();pause();if(mode==='contamination')contaminationAnalysis=true;if(mode==='measure')measureVisible=true;picking=mode;orbit.enabled=false;canvas.style.cursor='crosshair';hint.textContent=mode==='contamination'?'Consultá un punto del agar · Esc para cancelar':mode==='measure'?'Elegí el primer punto de la medición · Esc para cancelar':mode==='temperature'?'Consultá cualquier punto de la superficie · Esc para cancelar':mode==='front'?'Marcá un punto sobre el micelio · Esc para cancelar':mode==='redraw'?'Arrastrá para redibujar el contorno · Esc para cancelar':mode==='move'?'Ubicá el corte en la placa · Esc para cancelar':shape==='freehand'?'Arrastrá para dibujar el contorno · Esc para cancelar':'Ubicá el centro del corte · Esc para cancelar';hint.hidden=false;if(mode==='temperature')temperature=true;else if(!['front','contamination','measure'].includes(mode))extraction=true;renderVisibility();emit();}
 function renderVisibility(){wash.visible=heat.visible=temperature;if(probe){probe.mesh.visible=temperature;probe.label.hidden=!probe.mesh.visible;}for(const z of zones){z.mesh.visible=extraction&&z.time<=growth;z.label.hidden=!z.mesh.visible;}if(frontPoint){frontPoint.mesh.visible=true;frontPoint.label.hidden=false;if(frontPoint.distanceLine)frontPoint.distanceLine.visible=true;}for(const mark of [moldProbe,measurementStart,measurementEnd].filter(Boolean)){mark.mesh.visible=mark===moldProbe?contaminationAnalysis:measureVisible;mark.label.hidden=!mark.mesh.visible;if(mark.distanceLine)mark.distanceLine.visible=mark.mesh.visible;}}
 function rayPoint(e){const rect=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);return ray.ray.intersectPlane(plane,hit);}
 const hasMycelium=p=>fronts.hasMycelium(growth,p.x,p.y);
 function nearestEdge(point){let best=Infinity,edge=new THREE.Vector3();for(const line of fronts.outlines())for(let i=0;i+1<line.length;i++){const a=new THREE.Vector2(...line[i]),b=new THREE.Vector2(...line[i+1]),d=b.clone().sub(a),t=clamp(new THREE.Vector2(point.x-a.x,point.y-a.y).dot(d)/Math.max(d.lengthSq(),1e-9)),q=a.addScaledVector(d,t),distance=q.distanceToSquared(new THREE.Vector2(point.x,point.y));if(distance<best){best=distance;edge.set(q.x,q.y,Z+.012);}}return best<Infinity?{point:edge,distanceMm:Math.sqrt(best)/WORLD_PER_MM}:null;}
 function updateFrontMeasurement(){if(!frontPoint)return;const edge=nearestEdge(frontPoint.position);if(!edge){frontPoint.distanceMm=null;frontPoint.label.textContent='Sin micelio activo';if(frontPoint.distanceLine){frontPoint.distanceLine.removeFromParent();frontPoint.distanceLine.geometry.dispose();frontPoint.distanceLine.material.dispose();frontPoint.distanceLine=null;}return;}frontPoint.distanceMm=edge.distanceMm;frontPoint.label.textContent=`${edge.distanceMm.toFixed(1).replace('.',',')} mm al límite`;const start=new THREE.Vector3(frontPoint.position.x,frontPoint.position.y,Z+.012);if(!frontPoint.distanceLine){frontPoint.distanceLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([start,edge.point]),new THREE.LineBasicMaterial({color:'#d4fe00',transparent:true,opacity:.95,depthTest:false,toneMapped:false}));frontPoint.distanceLine.renderOrder=10006;scene.add(frontPoint.distanceLine);}else{const positions=frontPoint.distanceLine.geometry.getAttribute('position');positions.setXYZ(0,start.x,start.y,start.z);positions.setXYZ(1,edge.point.x,edge.point.y,edge.point.z);positions.needsUpdate=true;frontPoint.distanceLine.geometry.computeBoundingSphere();}frontPoint.distanceLine.visible=frontPoint.mesh.visible;}
 canvas.addEventListener('pointerdown',e=>{if(!picking||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();const p=rayPoint(e);if(!p||Math.hypot(p.x,p.y)>AGAR){hint.textContent='Seleccioná un punto dentro del agar · Esc para cancelar';return;}if(!['temperature','contamination','measure'].includes(picking)&&!hasMycelium(p)){hint.textContent='Ahí no hay micelio en este momento · Elegí otro punto o Esc para cancelar';return;}
  if(picking==='temperature'){if(probe)dispose(probe);const value=thermal.sample(p.x,p.y);probe=makeMark(p,.07,'#fafafa',celsius(value));const colonized=hasMycelium(p);reading=(colonized?'Bajo el micelio · ':'Agar sin micelio · ')+celsius(value)+' · simulada';}
  else if(picking==='contamination'){if(moldProbe)dispose(moldProbe);moldProbe=makeMark(p,.07,'#cf2df7','');}
  else if(picking==='measure'){
   if(!measurementStart||measurementEnd){for(const mark of [measurementStart,measurementEnd].filter(Boolean))dispose(mark);measurementEnd=null;distanceMm=null;measurementStart=makeMark(p,.07,measureLook.color,'Punto A');hint.textContent='Elegí el segundo punto · Esc para cancelar';renderVisibility();emit();return;}
   distanceMm=Math.hypot(p.x-measurementStart.position.x,p.y-measurementStart.position.y)/WORLD_PER_MM;
   measurementEnd=makeMark(p,.07,measureLook.color,distanceMm.toFixed(1).replace('.',',')+' mm');
   measurementEnd.distanceLine=new THREE.Mesh(ribbonGeometry([...measurementStart.position.toArray(),...p.toArray()]),ribbonMaterial(measureLook));measurementEnd.distanceLine.frustumCulled=false;measurementEnd.distanceLine.renderOrder=10006;scene.add(measurementEnd.distanceLine);paintMeasure();
  }
  else if(picking==='front'){if(frontPoint)dispose(frontPoint);frontPoint=makeMark(p,.07,'#d4fe00','');frontPoint.label.classList.add('front-distance-label');frontPoint.time=growth;updateFrontMeasurement();}
  else if((picking==='extraction'&&shape==='freehand')||picking==='redraw'){drawing={mode:picking,zoneId:selected,points:[new THREE.Vector2(p.x,p.y)]};try{canvas.setPointerCapture(e.pointerId);}catch{}redrawSketch();return;}
  else if(picking==='move'){const z=zones.find(item=>item.id===selected);if(!z){hint.textContent='Seleccioná una zona antes de ubicarla';return;}const old=z.position.clone();z.position.set(p.x,p.y,Z);if(!zoneFits(z)){z.position.copy(old);hint.textContent='El corte debe quedar dentro de la placa';return;}z.time=growth;rebuildZone(z);}
  else{const z=makeZone(p,shape);if(!zoneFits(z)){dispose(z);hint.textContent='El corte debe quedar dentro de la placa';return;}zones.push(z);selected=z.id;}
  cancel();renderVisibility();emit();
 },true);
 canvas.addEventListener('pointermove',e=>{if(!drawing)return;const p=rayPoint(e);if(!p||Math.hypot(p.x,p.y)>AGAR)return;const previous=drawing.points.at(-1);if(Math.hypot(p.x-previous.x,p.y-previous.y)<.035)return;drawing.points.push(new THREE.Vector2(p.x,p.y));redrawSketch();});
 canvas.addEventListener('pointerup',()=>{if(!drawing)return;const sketchPoints=drawing.points.map(p=>p.clone()),mode=drawing.mode,zone=mode==='redraw'?zones.find(z=>z.id===drawing.zoneId):null;clearSketch();if(sketchPoints.length<4){hint.textContent='Dibujá un contorno más amplio · Esc para cancelar';return;}const center=sketchPoints.reduce((a,p)=>a.add(p),new THREE.Vector2()).multiplyScalar(1/sketchPoints.length),localPoints=sketchPoints.map(p=>({x:p.x-center.x,y:p.y-center.y}));if(zone){const oldPosition=zone.position.clone(),oldPoints=zone.points;zone.position.set(center.x,center.y,Z);zone.points=localPoints;if(!zoneFits(zone)){zone.position.copy(oldPosition);zone.points=oldPoints;hint.textContent='El contorno debe quedar dentro de la placa';return;}zone.time=growth;rebuildZone(zone);}else{const z=makeZone(new THREE.Vector3(center.x,center.y,Z),'freehand');z.points=localPoints;if(!zoneFits(z)){dispose(z);hint.textContent='El contorno debe quedar dentro de la placa';return;}z.mesh=zoneMesh(z);zones.push(z);selected=z.id;}cancel();renderVisibility();emit();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&picking)cancel();});
 function updateZoneGeometry(z){z.radius=z.diameter*WORLD_PER_MM/2;z.width=z.widthMm*WORLD_PER_MM;z.height=z.heightMm*WORLD_PER_MM;rebuildZone(z);}
  
 function syncPlate(){
  const next=worldPerMm();if(Math.abs(next-WORLD_PER_MM)<1e-6)return;WORLD_PER_MM=next;
  for(const z of zones){if(z.type==='freehand')continue;updateZoneGeometry(z);while(!zoneFits(z)&&Math.max(z.diameter,z.widthMm,z.heightMm)>4){z.diameter=Math.max(4,z.diameter-1);z.widthMm=Math.max(4,z.widthMm-1);z.heightMm=Math.max(4,z.heightMm-1);updateZoneGeometry(z);}}
  emit();
 }
 window.addEventListener('espora-fields',syncPlate);
 function setShape(type){if(!['circle','rectangle','freehand'].includes(type))return;shape=type;const z=zones.find(item=>item.id===selected);if(z){z.type=type;z.points=type==='freehand'?[]:z.points;z.diameter=dimensions.diameter;z.widthMm=dimensions.width;z.heightMm=dimensions.height;updateZoneGeometry(z);}emit();}
 function setDimensions(next){dimensions={...dimensions,...next};for(const k of ['diameter','width','height'])dimensions[k]=Math.max(4,Math.min(k==='diameter'?36:40,Math.floor(plateDiameterMm()*.8),Number(dimensions[k])||4));const z=zones.find(item=>item.id===selected);if(z){z.diameter=dimensions.diameter;z.widthMm=dimensions.width;z.heightMm=dimensions.height;updateZoneGeometry(z);}emit();}
 function setZoneAppearance(next){Object.assign(zoneAppearance,next);zoneAppearance.opacity=clamp(Number(zoneAppearance.opacity)/100)*100;zoneAppearance.strokeWidth=Math.max(.5,Math.min(6,Number(zoneAppearance.strokeWidth)||1));if(!['solid','dashed','pulse'].includes(zoneAppearance.style))zoneAppearance.style='dashed';const z=zones.find(item=>item.id===selected);if(z){Object.assign(z,{color:zoneAppearance.color,opacity:zoneAppearance.opacity,strokeWidth:zoneAppearance.strokeWidth,style:zoneAppearance.style});rebuildZone(z);}emit();}
 function update(g){growth=g;refreshHeat();thermal.update(g);thermalReadout=spatialReadout();texture.needsUpdate=true;if(probe){const value=thermal.sample(probe.position.x,probe.position.y),colonized=hasMycelium(probe.position);probe.label.textContent=celsius(value);reading=(colonized?'Bajo el micelio · ':'Agar sin micelio · ')+celsius(value)+' · simulada';}updateFrontMeasurement();renderVisibility();emit();}
 return {update,refreshHeat,onHeat(fn){heatListeners.add(fn);fn(heatSeries());},pick:begin,clearContamination,clearMeasure,setMeasureAppearance(look){measureLook={...look};paintMeasure();},subscribe(fn){listeners.add(fn);fn(currentState());return()=>listeners.delete(fn);},setVisible(name,on){if(name==='temperature')temperature=on;else if(name==='contamination')contaminationAnalysis=on;else if(name==='measure')measureVisible=on;else extraction=on;if(!on&&((name==='contamination'&&picking==='contamination')||(name==='measure'&&picking==='measure')||(name==='temperature'&&picking==='temperature')||(name==='extraction'&&['extraction','move','redraw'].includes(picking))))cancel();renderVisibility();emit();},setOpacity(v){uniforms.alpha.value=clamp(v);},setRadius(r){radius=clamp(r,AGAR*.03,AGAR*.2);const z=zones.find(x=>x.id===selected);if(z){z.radius=Math.min(radius,AGAR-Math.hypot(z.position.x,z.position.y));rebuildZone(z);}emit();},setShape,setDimensions,setZoneAppearance,select(id){selected=id;const z=zones.find(z=>z.id===id);if(z){shape=z.type;dimensions={diameter:z.diameter,width:z.widthMm??z.width/WORLD_PER_MM,height:z.heightMm??z.height/WORLD_PER_MM};Object.assign(zoneAppearance,{color:z.color,opacity:z.opacity,strokeWidth:z.strokeWidth,style:z.style});radius=z.radius;}emit();},remove(){const i=zones.findIndex(z=>z.id===selected);if(i>=0){dispose(zones[i]);zones.splice(i,1);selected=null;if(['move','redraw'].includes(picking))cancel();emit();}},get state(){return currentState();},render(){renderVisibility();paintMeasure();const w=canvas.clientWidth,h=canvas.clientHeight;for(const mark of [...zones,probe,frontPoint,moldProbe,measurementStart,measurementEnd].filter(Boolean)){if(!mark.mesh.visible){mark.label.hidden=true;continue;}const p=mark.position.clone().project(camera);mark.label.hidden=p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1;mark.label.style.left=(p.x*.5+.5)*w+'px';mark.label.style.top=(-p.y*.5+.5)*h+'px';mark.label.classList.toggle('selected',mark.id===selected);if(mark.type&&mark.style==='pulse'){const line=mark.mesh.children[1]?.material;if(line)line.opacity=mark.opacity/100*(.55+.45*(.5+.5*Math.sin(performance.now()*.003)));}}}};
}
