import * as THREE from 'three';
import {instalarCamaraVisor} from '/espora-prototype/design-system/components/camara-visor.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {SparkRenderer,SplatMesh,PackedSplats} from '@sparkjsdev/spark';
import {mostrarFallo} from '/espora-prototype/design-system/components/fallo-visor.js';
import {smooth,interpolate} from './motion.js';
import {EmissionRings} from './emission-rings.js';
import {growthAt,timeAtGrowth,clampTime,setFruitingRate,dayLabel} from './calendar.js';
import {fruitingFactor,modelFromFields} from '/espora-prototype/mapa-nodos/thermal-model.js';
import {deformSpecimens} from '/espora-prototype/mapa-nodos/morfologia-deformacion.js';
import {installMorphPanel} from './morph-panel.js';
import {applyContext} from './context.js';
import {buildInspector,setEye,timeline} from './inspector.js';
import {DemoOverlays,vertexPart} from './demo-overlays.js';
import {DemoController} from './demo-controller.js';
import {createCoarseWireframe} from './coarse-wireframe.js';
import {installViewerExport} from './viewer-export.js';
import {MushroomCutaway} from './cutaway.js';
import {CutEditor} from './cut-editor.js';
let coarseWireframe;
let cutaway;
let cutEditor;
const specimenQuery=new URLSearchParams(location.search),specimenId=/^[0-6]$/.test(specimenQuery.get('specimen')||'')?Number(specimenQuery.get('specimen')):null;
const specimenBase=specimenId===null?null:'/espora-prototype/sustrato-engine/data/individuals/'+specimenId+'/';
buildInspector();installMorphPanel();
if(specimenId!==null){
 document.querySelector('.inspector h1').textContent='SETA '+(specimenId+1);
 document.querySelector('.inspector .subtitle').textContent='Análisis individual · Sustrato 3';
 const back=document.createElement('a');back.dataset.returnSubstrate='true';back.href='/espora-prototype/sustrato/?time='+(specimenQuery.get('time')||'0');back.textContent='← Volver al sustrato';back.className='specimen-return';document.querySelector('.viewer-navigation').replaceChildren(back,document.createTextNode('Seta '+(specimenId+1)));
}
const viewerExport=installViewerExport({name:'setas',capture:()=>{const render=()=>{renderer.render(scene,camera);return renderer.domElement;};return cutEditor?cutEditor.gizmo.capture(render):render();}});
const $=id=>document.getElementById(id),stage=$('stage'),loading=$('loading');
let renderer,scene,camera,orbit,splatMesh,surface,geometry,manifest,frames,positions,bindings,weights,radii,gills,albedo,baseAreas,rings;
let timePosition=0,growth=0,playing=false,ready=false,dirty=true,mode='splats',last=0,lastUpdate=0,frameCount=0,perfStart=0,demo;
const visibleParts={cap:true,stem:true,gills:true},partMaterial={cap:0,stem:1,gills:2};
let context='open',contextAmount=1,neckIds=[];
const center=new THREE.Vector3(),scale=new THREE.Vector3(),quaternion=new THREE.Quaternion(),normal=new THREE.Vector3(),zAxis=new THREE.Vector3(0,0,1),color=new THREE.Color();
const key=new THREE.Vector3(-2.5,1,2.4).normalize(),fill=new THREE.Vector3(2,3,1.5).normalize();
function fail(error){mostrarFallo(loading,error,'la seta');playing=false;}
window.addEventListener('error',e=>fail(e.error||new Error(e.message)));
window.addEventListener('unhandledrejection',e=>fail(e.reason));
async function binary(name,Type){const perSpecimen=specimenBase&&(/^(key_|albedo\.f32|splat_albedo\.f32|triangles\.u32|triangle_material\.u8)/.test(name));const r=await fetch((perSpecimen?specimenBase:'./data/')+name+'.gz');if(!r.ok)throw new Error('Falta el archivo '+name);return new Type(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
 
function setaAdulta(){const ratios=window.esporaMorfologia?.ratios;if(!ratios)return frames.at(-1);const p=frames.at(-1).slice();deformSpecimens(p,null,ratios);return p;}
function resetCamera(){if(frames&&(specimenId!==null||window.esporaMorfologia?.ratios)){const box=new THREE.Box3().setFromBufferAttribute(new THREE.BufferAttribute(setaAdulta(),3)),c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()).length();camera.position.copy(c).add(new THREE.Vector3(.55,.85,.38).normalize().multiplyScalar(size*2.2*Math.max(1,1.3/(camera.aspect||1.3))));orbit.target.copy(c);}else{orbit.target.set(0,.73,.50);camera.position.set(2.65,3.8,1.75).sub(orbit.target).multiplyScalar(Math.max(1,1.3/(camera.aspect||1.3))).add(orbit.target);}orbit.update();}
function resize(){if(!renderer)return;const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.clearViewOffset();camera.updateProjectionMatrix();}
function areaFor(p,s){const a=bindings[s]*3,b=bindings[s+1]*3,c=bindings[s+2]*3;const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);}
function updateGrowth(){
 interpolate(manifest.keys,frames,growth,positions);
 applyContext(positions,growth,context,contextAmount,neckIds);
  
 if(window.esporaMorfologia?.ratios)deformSpecimens(positions,null,window.esporaMorfologia.ratios);
 geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
 cutaway.update(positions,visibleParts,growth,mode);
 const normals=geometry.attributes.normal.array,packed=splatMesh.packedSplats,opening=smooth(.16,.90,growth),birth=smooth(0,.025,growth),lamella=smooth(.001,.018,opening);
 for(let i=0;i<manifest.splats;i++){
  const s=i*3,a=bindings[s]*3,b=bindings[s+1]*3,c=bindings[s+2]*3,wa=weights[s],wb=weights[s+1],wc=weights[s+2];
  center.set(positions[a]*wa+positions[b]*wb+positions[c]*wc,positions[a+1]*wa+positions[b+1]*wb+positions[c+1]*wc,positions[a+2]*wa+positions[b+2]*wb+positions[c+2]*wc);
  normal.set(normals[a]*wa+normals[b]*wb+normals[c]*wc,normals[a+1]*wa+normals[b+1]*wb+normals[c+1]*wc,normals[a+2]*wa+normals[b+2]*wb+normals[c+2]*wc).normalize();
  if(normal.lengthSq()<.1)normal.copy(zAxis);
  quaternion.setFromUnitVectors(zAxis,normal);
  const deformation=Math.sqrt(Math.max(1e-8,areaFor(positions,s)/baseAreas[i])),r=Math.max(.00001,radii[i]*deformation);
  scale.set(r,r,r*.045);
  const shade=(.38+.9*Math.max(0,normal.dot(key))+.35*Math.max(0,normal.dot(fill)))*(gills[i]?.85:1);
  color.setRGB(albedo[s]*shade,albedo[s+1]*shade,albedo[s+2]*shade).convertLinearToSRGB();
  const part=gills[i]?'gills':vertexPart(bindings[s]);
  packed.setSplat(i,center,scale,quaternion,visibleParts[part]&&cutaway.contains(center)?.94*birth*(gills[i]?lamella:1):0,color);
 }
 packed.needsUpdate=true;splatMesh.updateVersion();
 splatMesh.visible=mode==='splats'&&growth>0;surface.visible=mode==='surface'&&growth>0;
 coarseWireframe.mesh.visible=mode==='wireframe'&&growth>0;
 if(mode==='wireframe')coarseWireframe.update(positions,visibleParts,growth,lamella);
 for(const part of Object.keys(visibleParts))surface.material[partMaterial[part]].visible=visibleParts[part]&&(part!=='gills'||lamella>.001);
 surface.material[2].opacity=lamella;
 rings?.update(growth);
 timeline.update(timePosition);$('growth-value').textContent=growth.toFixed(2);
 demo?.refresh();
 dirty=false;
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-render-mode]');if(!button||!surface)return;
 mode=button.dataset.renderMode;
 document.querySelectorAll('[data-render-mode]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
 dirty=true;
});
function setPlaying(value){playing=value;$('play').classList.toggle('is-playing',playing);$('play').setAttribute('aria-label',playing?'Pausar crecimiento':'Reproducir crecimiento');}
async function start(){
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setClearColor(0x040506,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;stage.appendChild(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.01,100);camera.up.set(0,0,1);
 orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=.35;orbit.maxDistance=9;resize();resetCamera();instalarCamaraVisor({camera,orbit,canvas:renderer.domElement,encuadrar:resetCamera,nombre:'Seta en 3D'});
 resize();
 const spark=new SparkRenderer({renderer});scene.add(spark);
 manifest=await(await fetch('./data/manifest.json')).json();
 if(specimenId!==null){const individual=await(await fetch('/espora-prototype/sustrato-engine/data/individuals/manifest.json')).json();manifest={...manifest,keys:individual.keys,mmPerUnit:individual.mm_per_unit,gillMaterial:2,specimenId};$('progress').max=manifest.keys.length;timePosition=clampTime(specimenQuery.get('time')||0);growth=growthAt(timePosition);}
 neckIds=(await(await fetch('./data/context-anchors.json')).json()).neck;
 let loaded=0;frames=await Promise.all(manifest.keys.map((_,i)=>binary('key_'+String(i).padStart(2,'0')+'.f32',Float32Array).then(a=>{$('progress').value=++loaded;return a;})));
 if(specimenId!==null){
  const {applySpecimenVariation}=await import('/espora-prototype/sustrato-engine/specimen-morphology.js');
  const response=await fetch('/espora-prototype/sustrato-engine/data/specimen-morphology.json');
  if(!response.ok)throw new Error('Faltan los perfiles de las setas');
  const morphology=await response.json();
  frames.forEach((frame,key)=>applySpecimenVariation(frame,morphology.profiles[key],null,null,specimenId));
 }
 const [tris,mi,bind,w,r,gi,alb,vertexAlbedo]=await Promise.all([binary('triangles.u32',Uint32Array),binary('triangle_material.u8',Uint8Array),binary('bindings.u32',Uint32Array),binary('weights.f32',Float32Array),binary('radii.f32',Float32Array),binary('gills.u8',Uint8Array),binary('splat_albedo.f32',Float32Array),binary('albedo.f32',Float32Array)]);
 if(specimenId!==null||window.esporaMorfologia?.ratios)resetCamera();
 bindings=bind;weights=w;radii=r;gills=gi;albedo=alb;positions=frames.at(-1).slice();
 geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(vertexAlbedo,3));
 const cap=[],stem=[],folds=[];for(let t=0;t<mi.length;t++){const out=mi[t]===manifest.gillMaterial?folds:vertexPart(tris[t*3])==='stem'?stem:cap;out.push(tris[t*3],tris[t*3+1],tris[t*3+2]);}
 geometry.setIndex(cap.concat(stem,folds));geometry.addGroup(0,cap.length,0);geometry.addGroup(cap.length,stem.length,1);geometry.addGroup(cap.length+stem.length,folds.length,2);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 coarseWireframe=createCoarseWireframe(geometry);scene.add(coarseWireframe.mesh);coarseWireframe.mesh.visible=false;
 const fleshMaterial=()=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 surface=new THREE.Mesh(geometry,[fleshMaterial(),fleshMaterial(),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true})]);surface.frustumCulled=false;scene.add(surface);
 scene.add(new THREE.AmbientLight(0xffffff,.38));const l1=new THREE.DirectionalLight(0xffffff,.9);l1.position.copy(key);scene.add(l1);const l2=new THREE.DirectionalLight(0xffffff,.35);l2.position.copy(fill);scene.add(l2);
 baseAreas=new Float32Array(manifest.splats);for(let i=0;i<manifest.splats;i++)baseAreas[i]=Math.max(1e-12,areaFor(positions,i*3));
 const packed=new PackedSplats({maxSplats:manifest.splats});for(let i=0;i<manifest.splats;i++)packed.pushSplat(center,scale.set(.001,.001,.0001),quaternion,0,color);
 splatMesh=new SplatMesh({packedSplats:packed,raycastable:false});await splatMesh.initialized;scene.add(splatMesh);
 rings=new EmissionRings(scene,geometry,bindings,weights,gills,albedo);
 rings.enabled=false;rings.visibleParts=visibleParts;rings.gillMaterialIndex=2;
 const depth=rings.occluder.material[0].clone();rings.occluder.material.push(depth);
 cutaway=new MushroomCutaway(scene,geometry,neckIds);
 rings.cutaway=cutaway;
 const cutMaterials=[...surface.material,...coarseWireframe.mesh.material,...rings.occluder.material];
 const setCutaway=enabled=>{cutaway.setEnabled(enabled,cutMaterials);if(!enabled)cutEditor?.edit(false);setEye('view-cutaway',enabled);dirty=true;};
 $('view-cutaway').onclick=event=>{event.preventDefault();event.stopPropagation();window.EsporaShared?.pause?.();setPlaying(false);setCutaway(!cutaway.enabled);};
 const overlays=new DemoOverlays({scene,camera,geometry,manifest,frames,bindings,weights,gills,neckIds,stage});
 overlays.cutaway=cutaway;
 demo=new DemoController({get ready(){return ready;},get growth(){return growth;},get time(){return timePosition;},get playing(){return playing;},get context(){return context;},get amount(){return contextAmount;},get positions(){return positions;},canvas:renderer.domElement,camera,orbit,surface,geometry,manifest,frames,neckIds,
  pause:()=>setPlaying(false),play:()=>setPlaying(true),setCutaway,restoreCut:state=>cutEditor.restore(state),containsPoint:p=>cutaway.contains(p),setTime:v=>{timePosition=clampTime(v);growth=growthAt(timePosition);setPlaying(false);dirty=true;},setGrowth:v=>{growth=Math.max(0,Math.min(1,v));timePosition=timeAtGrowth(growth);setPlaying(false);dirty=true;},setParts:parts=>{Object.assign(visibleParts,parts);dirty=true;}
 },overlays,rings);
 cutEditor=new CutEditor({scene,camera,orbit,canvas:renderer.domElement,stage,cutaway,pause:()=>{window.EsporaShared?.pause?.();setPlaying(false);},setEnabled:setCutaway,changed:()=>{dirty=true;},beforeEdit:()=>{demo.pickMode=null;demo.updatePickUI();},marker:(name,state)=>{if(window.EsporaShared)window.EsporaShared.addMarker(name,'#fafafa',state);else demo.addMarker('cut',name,state);}});
 for(const name of ['morph','comparison'])$('sector-'+name).addEventListener('click',()=>cutEditor.edit(false),{capture:true});
 ready=true;updateGrowth();loading.hidden=true;$('growth').disabled=false;$('play').disabled=false;viewerExport.enable();
 $('status').textContent='Arrastrá para girar · rueda para acercarte';
 $('growth').addEventListener('input',e=>{setPlaying(false);timePosition=clampTime(e.target.value);growth=growthAt(timePosition);dirty=true;});
 $('play').onclick=()=>{if(!playing&&timePosition>=1){timePosition=0;growth=0;}setPlaying(!playing);dirty=true;};
 $('footprints').disabled=false;
 $('footprints').onclick=()=>{setPlaying(false);rings.enabled=!rings.enabled;setEye('footprints',rings.enabled);$('ring-settings').hidden=!rings.enabled;rings.update(growth);};
 $('ring-zone').onchange=e=>{rings.zone=e.target.value;rings.select();rings.update(growth);};
 $('ring-size').oninput=e=>{rings.size=Number(e.target.value);$('ring-size-value').textContent=rings.size.toFixed(1)+'×';rings.update(growth);};
 $('ring-count').oninput=e=>{rings.count=Number(e.target.value);$('ring-count-value').textContent=String(rings.count);rings.select();rings.update(growth);};
  
 const ausente=$('seta-ausente'),primerDia=()=>timeAtGrowth(0);
 function avisarAusencia(){ausente.hidden=growth>.03;if(!ausente.hidden){const texto=growth>.001?'La seta recién asoma y todavía no se distingue.':'Todavía no hay seta. Aparece el '+dayLabel(primerDia())+'.';if(ausente.firstElementChild.textContent!==texto)ausente.firstElementChild.textContent=texto;ausente.querySelector('button').textContent=growth>.001?'Ir a cuando se distingue':'Ir a ese momento';}}
 ausente.querySelector('button').onclick=()=>{const time=Math.min(1,timeAtGrowth(.2));if(window.parent!==window)window.parent.postMessage({source:'espora-specimen',type:'set-time',time},location.origin);else window.espora.setTime(time);};
 renderer.setAnimationLoop(time=>{
  if(window.esporaActive===false){last=time;return;}
  const delta=Math.min(.1,(time-last)/1000);last=time;
  if(playing){timePosition=Math.min(1,timePosition+delta/20);growth=growthAt(timePosition);dirty=true;if(timePosition===1)setPlaying(false);}
  if(dirty&&time-lastUpdate>30){updateGrowth();avisarAusencia();lastUpdate=time;}
  orbit.update();demo.frame(time/1000,stage.clientWidth,stage.clientHeight);cutEditor.frame(growth,stage.clientWidth,stage.clientHeight);renderer.render(scene,camera);
  frameCount++;if(time-perfStart>1500){window.esporaStats={fps:frameCount*1000/(time-perfStart),growth,splats:manifest.splats,mode};frameCount=0;perfStart=time;}
 });
  
 const applyFruitingRate=()=>{setFruitingRate(fruitingFactor(window.esporaAmbient||{},modelFromFields(window.esporaFields||{}).fruiting));growth=growthAt(timePosition);dirty=true;};
 let formaVista=JSON.stringify(window.esporaMorfologia?.ratios||null);
 window.addEventListener('espora-morfologia',()=>{dirty=true;const forma=JSON.stringify(window.esporaMorfologia?.ratios||null);if(forma!==formaVista){formaVista=forma;resetCamera();}});
 window.addEventListener('espora-fields',applyFruitingRate);
 window.addEventListener('espora-ambient',applyFruitingRate);applyFruitingRate();
  
 window.espora={restoreCut:state=>cutEditor.restore(state),setTime:v=>{timePosition=clampTime(v);growth=growthAt(timePosition);setPlaying(false);dirty=true;},setGrowth:v=>{growth=Math.max(0,Math.min(1,v));timePosition=timeAtGrowth(growth);setPlaying(false);dirty=true;},get time(){return timePosition;},get growth(){return growth;},get extent(){const box=new THREE.Box3().setFromBufferAttribute(geometry.attributes.position);return box.getSize(new THREE.Vector3()).toArray();},get context(){return context;},get playing(){return playing;},get cutaway(){return cutaway.enabled;},get sectionTriangles(){return cutaway.mesh.visible?cutaway.geometry.drawRange.count/3:0;},get layers(){return {...demo.layers};},get selectedPart(){return demo.overlays.part;},manifest};
 setPlaying(window.parent===window&&specimenId===null);
 if(specimenId!==null){const back=document.querySelector('[data-return-substrate]');back.onclick=e=>{e.preventDefault();setPlaying(false);if(window.parent!==window)window.parent.postMessage({source:'espora-specimen',type:'return-substrate',time:timePosition},location.origin);else location.href='/espora-prototype/sustrato/?time='+timePosition;};document.body.dataset.specimen=String(specimenId);}
}
window.addEventListener('resize',resize);
start().catch(fail);
