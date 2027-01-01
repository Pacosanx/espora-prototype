import * as THREE from 'three';
import {instalarCamaraVisor} from '/espora-prototype/design-system/components/camara-visor.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {SparkRenderer} from '@sparkjsdev/spark';
import {mostrarFallo} from '/espora-prototype/design-system/components/fallo-visor.js';
import {installFootprints} from '../footprints.js';
import {edgeState} from './motion.js';
import {createSpecimen} from './specimen.js';
import {createGrowthFronts} from './fronts.js';
import {buildUI} from './ui.js';
import {createAnalysisLayers} from './analysis-layers.js';
import {createGrowthLayers} from './growth-layers.js';
import {colonizationAt,setVegetativeRate,thermalTime} from './lifecycle.js';
import {plateGrowthAtDay} from '../cultivation-scenario.js';
import {micelioRate} from '/espora-prototype/mapa-nodos/micelio-rate.js';
import {worldPerMm} from './plate-scale.js';
 
 
const vegetativeRate=()=>{const r=micelioRate(window.esporaFields||{},window.esporaAmbient||{});setPlateLag(r.inoculum.days);setPlateReference(r.model.vegetative.reference);return r.rate;};
import {setPlateLag} from '/espora-prototype/mapa-nodos/plate-growth.js';
import {setPlateReference} from '/espora-prototype/mapa-nodos/plate-heat.js';
import {createMaturation} from './maturation.js';
import {createPrimordia} from './primordia.js';
import {installViewerExport} from '../viewer-export.js';
import {createContamination} from './contamination-view.js';
import {dayAtTime} from './lifecycle.js';
import {createGpuColony} from './gpu-colony.js';
import {createActiveEdgeCounter} from './active-edges.js';
import {exposureFor} from '/espora-prototype/mapa-nodos/contamination-management.js';
const ui=buildUI();
const viewerExport=installViewerExport({name:'micelio',capture:()=>{renderer.render(scene,camera);return renderer.domElement;}});
const $=id=>document.getElementById(id);
let renderer,scene,camera,orbit,splats,lines,footprints,manifest,edges,counts,linePositions;
let growth=.75,playing=false,dirty=true,mode='splats',last=0,lastUpdate=0,frameCount=0,perfStart=0,updateMs=0,intervalUpdates=0,intervalUpdateMs=0;
const playbackSamples=[];
let specimen,showDrops=true;
let growthFronts,growthLayers,analysis,maturation,primordia,contamination,edgeCells,gpuColony,countActive;
let extractionPreviewTimer=0,extractionPreviewKey='';
let spark,platePreviewCamera,platePreviewCache,platePreviewKey='';
async function capturePlatePreview(){
 if(!renderer||!contamination)return null;
 const captureTime=growth;
 const detected=contamination.frameAt(captureTime).readings.detected;
 const key=JSON.stringify([growth,contamination.revision,parts,mode]);
 if(key===platePreviewKey)return platePreviewCache;
 if(dirty)update();
 platePreviewCamera??=new THREE.PerspectiveCamera(40,1,.001,40);
 platePreviewCamera.up.set(0,1,0);platePreviewCamera.position.set(0,0,14);
 platePreviewCamera.lookAt(0,0,.15);platePreviewCamera.updateMatrixWorld();
 await spark.update({scene,camera:platePreviewCamera});
 const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio();
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 try{
  renderer.setPixelRatio(1);renderer.setSize(512,512,false);renderer.render(scene,platePreviewCamera);
  const ctx=canvas.getContext('2d');ctx.fillStyle='#040506';ctx.fillRect(0,0,512,512);ctx.drawImage(renderer.domElement,0,0);
 }finally{renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false);}
 const focus=exposureFor(contamination.model.config),point=new THREE.Vector3(focus.xMm*4.3/45,focus.yMm*4.3/45,.25).project(platePreviewCamera);
 platePreviewKey=key;
 return platePreviewCache={time:captureTime,image:canvas.toDataURL('image/png'),focus:{x:(point.x+1)/2,y:(1-point.y)/2},detected,day:dayAtTime(captureTime)};
}
function scheduleExtractionPreview(){
 if(parent===window||extractionPreviewTimer)return;
 extractionPreviewTimer=setTimeout(()=>{
  extractionPreviewTimer=0;
  const detail=captureExtractionPreview();
  if(detail)parent.postMessage({source:'espora-mycelium',type:'extraction-preview',detail},location.origin);
 },120);
}
function captureExtractionPreview(){
 if(!analysis||!renderer)return null;
 if(dirty)update();
 const state=analysis.state,detail={time:growth,selected:state.selected,zones:state.zones,image:null};
 if(!state.zones.length)return detail;
  
  
 renderer.render(scene,camera);
 const source=renderer.domElement,canvas=document.createElement('canvas');
 const selected=state.zones.find(z=>z.id===state.selected)||state.zones.find(z=>!z.future)||state.zones[0];
 const mm=worldPerMm(),local=selected.type==='circle'?Array.from({length:64},(_,i)=>({x:selected.radius*Math.cos(i/64*Math.PI*2),y:selected.radius*Math.sin(i/64*Math.PI*2)})):selected.type==='rectangle'?[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>({x:x*selected.width/2*mm,y:y*selected.height/2*mm})):selected.points;
 const projected=local.map(point=>new THREE.Vector3(selected.position.x+point.x,selected.position.y+point.y,.25).project(camera)).filter(p=>p.z>=-1&&p.z<=1);
 let crop={x:0,y:0,width:source.width,height:source.height};
 if(projected.length){
  const xs=projected.map(p=>(p.x*.5+.5)*source.width),ys=projected.map(p=>(-p.y*.5+.5)*source.height);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const height=Math.min(source.height,source.width/2,Math.max(30,x1-x0,y1-y0)*2),width=height*2;
  crop={x:Math.max(0,Math.min(source.width-width,(x0+x1-width)/2)),y:Math.max(0,Math.min(source.height-height,(y0+y1-height)/2)),width,height};
 }
 canvas.width=640;canvas.height=Math.max(1,Math.round(640*crop.height/crop.width));
 const context=canvas.getContext('2d');context.fillStyle='#040506';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(source,crop.x,crop.y,crop.width,crop.height,0,0,canvas.width,canvas.height);
 if(state.extraction)for(const zone of state.zones){
  if(zone.future)continue;
  const p=new THREE.Vector3(zone.position.x,zone.position.y,.25).project(camera);
  if(p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;
  context.font='12px "Source Sans 3",sans-serif';context.fillStyle=zone.color;
  context.fillText('Zona '+zone.id,((p.x*.5+.5)*source.width-crop.x)*canvas.width/crop.width+6,((-p.y*.5+.5)*source.height-crop.y)*canvas.height/crop.height-6);
 }
 detail.image=canvas.toDataURL('image/png');return detail;
}
const parts={plate:true,agar:true,inoculum:true,mycelium:true,drops:true,primordia:true};
function applyParts(){if(!specimen)return;specimen.plate.visible=parts.plate;specimen.agar.visible=parts.agar;specimen.inoculum.visible=parts.inoculum;splats.visible=parts.mycelium&&mode==='splats';lines.visible=parts.mycelium&&mode==='lines';if(maturation)maturation.mesh.visible=parts.mycelium&&mode==='splats'&&maturation.active;if(primordia)primordia.group.visible=parts.primordia&&mode==='splats';specimen.update(colonizationAt(growth),parts.drops);}
function setPart(part,on){parts[part]=on;ui.setEye('part-'+part,on);if(part==='drops'){showDrops=on;const legacyDrops=$('drops');if(legacyDrops){legacyDrops.setAttribute('aria-pressed',String(on));legacyDrops.textContent=on?'Visibles':'Ocultas';}}applyParts();scheduleExtractionPreview();}
 
 
let pendingFrame=false;
 
const BARRA=.06;
const hasSize=()=>$('stage').clientWidth>0&&$('stage').clientHeight>0;
function viewport(){return hasSize()?{width:$('stage').clientWidth,height:$('stage').clientHeight}:{width:16,height:9};}
function resizeViewer(){if(!renderer||!hasSize())return;const {width,height}=viewport();renderer.setSize(width,height);camera.aspect=width/height;camera.setViewOffset(width,height,0,-height*BARRA,width,height);camera.updateProjectionMatrix();growthFronts?.resize(width,height);growthLayers?.resize(width,height);if(pendingFrame){pendingFrame=false;topCamera();}}
const state=new Float64Array(9);
function fail(error){mostrarFallo($('loading'),error,'la placa');}
window.addEventListener('error',e=>fail(e.error||new Error(e.message)));window.addEventListener('unhandledrejection',e=>fail(e.reason));
async function binary(name,Type){const r=await fetch('./data/'+name+'.gz');if(!r.ok)throw Error('Falta '+name);return new Type(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
function resetCamera(){orbit.target.set(0,0,.15);camera.position.set(3.3,-11.3,17.9);orbit.update();}
function topCamera(){if(!hasSize())pendingFrame=true;orbit.target.set(0,0,.15);const {width,height}=viewport();camera.position.set(0,-.001,Math.max(18.2,18.2*height/width));orbit.update();}
function macroCamera(){orbit.target.set(1.325,-.65,.17);camera.position.set(1.845,-1.5,1.42);orbit.update();}
function dropCamera(){orbit.target.fromArray(specimenSource.drops[0].center);camera.position.copy(orbit.target).add(new THREE.Vector3(.12,-.22,.30));orbit.update();}
let specimenSource;
function setPlaying(value){playing=value;ui.setPlaying(value);$('play').setAttribute('aria-label',value?'Pausar crecimiento':'Reproducir crecimiento');}
 
for(const name of ['espora-ambient','espora-fields'])window.addEventListener(name,()=>{setVegetativeRate(vegetativeRate());growthFronts?.invalidate();growthLayers?.invalidate();analysis?.refreshHeat();dirty=true;ui.update(growth);});
function setGrowth(value){
 const next=Math.max(0,Math.min(1,value));setPlaying(false);if(next===growth)return;
 growth=next;dirty=true;ui.commitTime(growth);
  
  
}
function update(){
 const timings={},checkpoint=()=>performance.now();let checkpointTime=checkpoint();
  
 setVegetativeRate(vegetativeRate());
 const begin=performance.now(),simulationTime=thermalTime(contamination?.effectiveTime(growth)??growth),colony=colonizationAt(simulationTime);
 const affected=contamination?.activeAt(growth),field=affected?contamination.frameAt(growth):null,model=contamination?.model;
 const active=countActive(colony,field,affected?model.blocked:null);
 if(mode==='lines')for(let i=0;i<manifest.edges;i++){
  const cell=edgeCells?.[i],localGrowth=affected?Math.min(colony,plateGrowthAtDay(model.blocked[cell])):colony;
   
  edgeState(edges,i,localGrowth,state);
  const l=i*6;for(let k=0;k<3;k++){linePositions[l+k]=state[k];linePositions[l+3+k]=state[8]>.05?state[k+3]:state[k];}
 }
 gpuColony.update(colony,growth);specimen?.updateContamination();if(mode==='lines')lines.geometry.attributes.position.needsUpdate=true;
 timings.colony=checkpoint()-checkpointTime;checkpointTime=checkpoint();
 splats.visible=mode==='splats';lines.visible=mode==='lines';
 $('growth').value=growth;$('growth-value').textContent=growth.toFixed(2);
 $('status').textContent=active.toLocaleString('en-US')+' / '+manifest.edges.toLocaleString('en-US')+' tramos activos';
 dirty=false;
 specimen?.update(colony,showDrops);maturation?.update(simulationTime,contamination?.revision);primordia?.update(simulationTime,affected?(x,y)=>contamination.sample(x,y,growth):null,contamination?.revision);
 timings.extras=checkpoint()-checkpointTime;checkpointTime=checkpoint();
 contamination?.update(growth);
 timings.mold=checkpoint()-checkpointTime;checkpointTime=checkpoint();
 growthFronts?.update(growth);growthLayers?.update(growth);
 timings.fronts=checkpoint()-checkpointTime;checkpointTime=checkpoint();
 analysis?.update(growth);applyParts();
 timings.analysis=checkpoint()-checkpointTime;checkpointTime=checkpoint();
 ui.update(growth);
 timings.ui=checkpoint()-checkpointTime;
 updateMs=performance.now()-begin;
 $('stats').dataset.updateMs=updateMs.toFixed(2);
 $('stats').dataset.timings=JSON.stringify(timings);
 window.myceliumStats={...(window.myceliumStats||{}),growth,active,mode,splats:manifest.splats,updateMs,contamination:contamination?.frameAt(growth).readings,referenceMode:contamination?.referenceMode};
}
async function start(){
 manifest=await(await fetch('./data/manifest.json')).json();[edges,counts]=await Promise.all([binary('edges.f32',Float32Array),binary('counts.u32',Uint32Array)]);
 if(!counts.every(n=>n===1))throw Error('Esta versión requiere un splat por tramo.');
 const {width,height}=viewport();
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(width,height);renderer.setClearColor(0x040506,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;$('stage').appendChild(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,width/height,.001,40);camera.up.set(0,0,1);camera.setViewOffset(width,height,0,-height*BARRA,width,height);
 orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=.035;orbit.maxDistance=26;topCamera();instalarCamaraVisor({camera,orbit,canvas:renderer.domElement,encuadrar:topCamera,nombre:'Placa de Petri en 3D'});
 spark=new SparkRenderer({renderer});footprints=installFootprints(spark);scene.add(spark);
 linePositions=new Float32Array(manifest.edges*6);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(linePositions,3));
 lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xbdbbac}));lines.frustumCulled=false;scene.add(lines);
 specimenSource=await(await fetch('./data/extras.json')).json();specimen=await createSpecimen(scene,specimenSource);
 growthFronts=await createGrowthFronts(scene);growthFronts.resize(width,height);
 primordia=await createPrimordia(scene);
 contamination=await createContamination(scene,{onChange(){dirty=true;growthFronts?.invalidate();analysis?.refreshHeat();setPlaying(false);scheduleExtractionPreview();}});
 gpuColony=createGpuColony(scene,edges,contamination);splats=gpuColony.mesh;
 specimen.attachContamination(gpuColony);
 contamination.attachRenderer(gpuColony,specimen.tissueSurface);
 edgeCells=new Uint16Array(manifest.edges);for(let i=0;i<manifest.edges;i++)edgeCells[i]=contamination.model.indexWorld((edges[i*12]+edges[i*12+3])/2,(edges[i*12+1]+edges[i*12+4])/2);
 countActive=createActiveEdgeCounter(edges,edgeCells,contamination.model.size);
 growthFronts.setCompetition(contamination);
 maturation=await createMaturation(scene,growthFronts.materialContourAt,gpuColony);
 analysis=createAnalysisLayers(scene,camera,renderer.domElement,orbit,growthFronts,()=>setPlaying(false),{contamination});
 growthLayers=createGrowthLayers(scene,camera,renderer.domElement,growthFronts,ui.setEye);growthLayers.resize(width,height);
 contamination.connectAnalysis(analysis);
 analysis.subscribe(state=>{const key=JSON.stringify([state.zones.length?growth:null,state.extraction,state.selected,state.zones]);if(key!==extractionPreviewKey){extractionPreviewKey=key;scheduleExtractionPreview();}});
 orbit.addEventListener('end',scheduleExtractionPreview);
 ui.connect({fronts:growthFronts,analysis,setPart,setGrowth,pause:()=>setPlaying(false)});
  
 analysis.onHeat(detail=>{if(parent!==window)parent.postMessage({source:'espora-mycelium',type:'plate-heat',detail},location.origin);ui.update(growth);});
 update();$('loading').hidden=true;$('growth').disabled=false;$('play').disabled=false;viewerExport.enable();
 $('growth').oninput=e=>setGrowth(Number(e.target.value));$('play').onclick=()=>{if(!playing&&growth>=1)growth=0;setPlaying(!playing);dirty=true;};
 renderer.setAnimationLoop(time=>{
  if(window.esporaActive===false){last=time;perfStart=0;frameCount=intervalUpdates=intervalUpdateMs=0;return;}
  if(!perfStart)perfStart=time;
  const delta=Math.min(.1,(time-last)/1000);last=time;if(playing){growth=Math.min(1,growth+delta/manifest.duration);dirty=true;if(growth===1)setPlaying(false);}
  if(dirty&&time-lastUpdate>30){update();lastUpdate=time;intervalUpdates++;intervalUpdateMs+=updateMs;}
  orbit.update();growthFronts.animate(time);analysis.render();growthLayers.render();renderer.render(scene,camera);frameCount++;
  if(time-perfStart>1500){const fps=frameCount*1000/(time-perfStart);window.myceliumStats={...window.myceliumStats,fps,camera:camera.position.toArray()};$('stats').textContent=manifest.splats.toLocaleString('en-US')+' splats de micelio + '+primordia.count.toLocaleString('en-US')+' de primordios · '+fps.toFixed(0)+' fps';
   if(intervalUpdates>=3){playbackSamples.push({day:dayAtTime(growth),fps:Number(fps.toFixed(1)),updateMs:Number((intervalUpdateMs/intervalUpdates).toFixed(2))});if(playbackSamples.length>20)playbackSamples.shift();$('stats').dataset.playbackSamples=JSON.stringify(playbackSamples);}
   frameCount=intervalUpdates=intervalUpdateMs=0;perfStart=time;
  }
 });
 window.mycelium={manifest,setTime:setGrowth,captureExtractionPreview,capturePlatePreview,setContamination:contamination.setConfig,get contamination(){return {config:contamination.model.config,referenceMode:contamination.referenceMode,...contamination.frameAt(growth).readings};},get growth(){return growth;},get playing(){return playing;},get fronts(){return growthFronts.state;}};
}
window.addEventListener('resize',resizeViewer);
start().catch(fail);
