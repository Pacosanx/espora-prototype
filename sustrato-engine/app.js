import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {SparkRenderer,SplatMesh,PackedSplats,dyno} from '@sparkjsdev/spark';
import {clamp,smooth,interpolate,sectionNormal,sectionDistance,stageAt} from './model.js';
import {configureBagFilm} from './bag-film.js';
import {BAG_SCALE,MM_PER_UNIT,scaleRecords,scaleMesh,scaleRoots,relocateFungus} from './calibration.js';
import {normalizeFruitingOpening,openingReference,openingConfigFromPoint,attachedOpeningPlacement,applyOpeningPlacement,openingRadius} from './opening-model.js';
import {createNodePreviewCapture} from './node-previews.js';
import {frameSubstrateCamera} from './substrate-camera.js';
import {applySpecimenVariation} from './specimen-morphology.js';
import {deformSpecimens} from '/espora-prototype/mapa-nodos/morfologia-deformacion.js';
 
let nodeTraits=null;

const $=id=>document.getElementById(id),stage=$('stage');
const dataURL=new URL('./data/',import.meta.url),frameHooks=new Set();
let customSection=null,fungusOwners;
const state={time:99/239,mode:'splats',playing:false,cut:false,offset:.06,yaw:0,pitch:0,detail:false,edges:false,condensation:false,fruitingOpening:null,layers:{bag:true,straw:true,spawn:true,mycelium:true,fungus:true}};
const renderer=new THREE.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.localClippingEnabled=true;
stage.appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(37,1,.02,80);camera.up.set(0,0,1);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=1.1*BAG_SCALE;orbit.maxDistance=18*BAG_SCALE;
function focus(){const rise=document.body.dataset.substrateView ? .4 : 0;camera.position.set(4.6,7.8,3.0+rise).multiplyScalar(BAG_SCALE);orbit.target.set(0,.15,-.25+rise).multiplyScalar(BAG_SCALE);orbit.update();}
focus();
const spark=new SparkRenderer({renderer});scene.add(spark);
spark.renderOrder=0;
scene.add(new THREE.AmbientLight(0xffffff,.62));
const key=new THREE.DirectionalLight(0xfff9ed,1.35);key.position.set(-3,4,6);scene.add(key);
const fill=new THREE.DirectionalLight(0xd9f0ec,.55);fill.position.set(5,-2,3);scene.add(fill);
const plane=new THREE.Plane(),n=new THREE.Vector3(),cutVector=new THREE.Vector4();
const matTime={value:state.time},matMyc={value:1},matCutOn={value:0};
const matCondensation={value:0};
const openingUniforms={eOpeningMode:{value:0},eOpeningEnabled:{value:0},eOpeningCenter:{value:new THREE.Vector3()},eOpeningNormal:{value:new THREE.Vector3(0,1,0)},eOpeningRadius:{value:1}};
let fruitingReference,fruitingPlacement=null,openingSurface=null;
const dTime=dyno.dynoFloat(state.time),dMyc=dyno.dynoFloat(1),dCut=dyno.dynoVec4(cutVector),dCutOn=dyno.dynoFloat(0);
const dCamera=dyno.dynoVec3(camera.position);
const geometryGroups={straw:new THREE.Group(),spawn:new THREE.Group(),mycelium:new THREE.Group(),fungus:new THREE.Group(),bag:new THREE.Group()};
Object.values(geometryGroups).forEach(g=>scene.add(g));
const splatGroups={},materials=[],strawMeshes=[[],[]];
let manifest,growth,arrivals,segments,grains,straw,patches,frames,fungusGeometry,fungusMesh,fungusPacked,fungusSplats,fungusDepth,fungusBindings,fungusWeights,fungusRadii,fungusColors,fungusAreas;
let lastAge=-1,dirty=true,cutDirty=true,ready=false,fieldGLSL='',lastTime=0,fpsFrames=0,fpsSince=0;
const dummy=new THREE.Object3D(),center=new THREE.Vector3(),scale=new THREE.Vector3(),quat=new THREE.Quaternion(),color=new THREE.Color(),normal=new THREE.Vector3(),yAxis=new THREE.Vector3(0,1,0),zAxis=new THREE.Vector3(0,0,1);

function fail(error){console.error(error);$('loading').hidden=false;$('loading').textContent='No se pudo abrir el estudio: '+error.message;state.playing=false;}
window.addEventListener('error',e=>fail(e.error||new Error(e.message)));window.addEventListener('unhandledrejection',e=>fail(e.reason));
async function binary(name,Type=Float32Array){const r=await fetch(new URL(name+'.gz',dataURL));if(!r.ok)throw new Error('Falta '+name);return new Type(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
async function documentData(name){const r=await fetch(new URL(name,dataURL));if(!r.ok)throw new Error('Falta '+name);return r.json();}
function geometry(doc){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(doc.vertices.flat(),3));g.setIndex(doc.triangles.flat());g.computeVertexNormals();g.computeBoundingSphere();return g;}
function scenePointShader(material,kind='plain'){
 material.onBeforeCompile=shader=>{
  shader.uniforms.eTime=matTime;shader.uniforms.eMyc=matMyc;shader.uniforms.eCut={value:cutVector};shader.uniforms.eCutOn=matCutOn;
  if(kind==='bag')Object.assign(shader.uniforms,openingUniforms);
  const declarations='uniform float eTime; uniform float eMyc; varying vec3 ePosition; varying float eGrowth;\n'+fieldGLSL+'\n';
  shader.vertexShader=declarations+((kind==='patch'||kind==='straw')?'attribute float eArrival;\n':kind==='wire'?'attribute vec4 eSegment; attribute float eFine; uniform vec4 eCut; uniform float eCutOn;\n':'')+shader.vertexShader;
  let deformation='eGrowth=1.0;';
  if(kind==='patch')deformation='eGrowth=epFraction(eArrival,eTime); transformed*=eGrowth;';
  if(kind==='straw')deformation='eGrowth=epFraction(eArrival,eTime);';
  if(kind==='wire')deformation='eGrowth=epTip(eSegment.x,eSegment.y,eTime); transformed.y=-.5+(transformed.y+.5)*eGrowth; transformed.xz*=mix(.35,1.,smoothstep(eSegment.y,eSegment.y+.10,epClock(eTime))); eGrowth*=epDetail(instanceMatrix[3].xyz,eFine,cameraPosition,eCut,eCutOn); transformed.xz*=eGrowth>0.?1.:0.;';
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+deformation);
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
   vec4 epWorld=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    epWorld=instanceMatrix*epWorld;
   #endif
   ePosition=(modelMatrix*epWorld).xyz;`);
  shader.fragmentShader=declarations+shader.fragmentShader;
  let effect='';
  if(kind==='straw')effect='diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.64,.56),epCoat(ePosition)*eGrowth*eMyc);';
  if(kind==='spawn')effect='diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.69,.62),(.60+.33*epCoat(ePosition))*eMyc);';
  if(kind==='patch'||kind==='wire')effect='if(eGrowth<.008)discard;';
  if(kind==='bag'){
   shader.fragmentShader='uniform float eOpeningMode,eOpeningEnabled,eOpeningRadius; uniform vec3 eOpeningCenter,eOpeningNormal;\n'+shader.fragmentShader;
   effect=`if(eOpeningMode>.5){
    if(eOpeningEnabled>.5 && eTime>=.75){
     vec3 epOpeningDelta=ePosition-eOpeningCenter;
     float epOpeningDepth=dot(epOpeningDelta,eOpeningNormal);
     vec3 epOpeningTangent=epOpeningDelta-eOpeningNormal*epOpeningDepth;
     // A local depth gate prevents the disk from piercing the opposite wall.
     if(dot(epOpeningTangent,epOpeningTangent)<eOpeningRadius*eOpeningRadius && abs(epOpeningDepth)<max(.3,eOpeningRadius*.7))discard;
    }
   }else if(eTime>.8 && (${manifest.roots.map(p=>`distance(ePosition,vec3(${p.map(v=>v.toFixed(7)).join(',')}))<.135`).join(' || ')}))discard;`;
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+effect);
 };
 material.customProgramCacheKey=()=>kind;
 materials.push(material);return material;
}
function flesh(rgb,kind='plain'){return scenePointShader(new THREE.MeshLambertMaterial({color:new THREE.Color(...rgb),side:THREE.DoubleSide}),kind);}
function instance(meshDoc,count,material){const mesh=new THREE.InstancedMesh(geometry(meshDoc),material,count);mesh.frustumCulled=false;return mesh;}
function commitPacked(packed){packed.needsUpdate=true;}
function modifier(kind,meta=null){
 const inputs={t:dTime,myc:dMyc,cut:dCut,on:dCutOn,eye:dCamera};
 const inTypes={gsplat:dyno.Gsplat,t:'float',myc:'float',cut:'vec4',on:'float',eye:'vec3'};
 if(meta){inputs.meta=dyno.dynoSampler2D(meta);inTypes.meta='sampler2D';}
 return new dyno.Dyno({inTypes,outTypes:{gsplat:dyno.Gsplat},inputs,
  globals:()=>[dyno.defineGsplat,fieldGLSL],
  statements:({inputs:i,outputs:o})=>{
   const g=o.gsplat;
   let effect='';
   if(kind==='straw')effect=`vec4 m=texelFetch(${i.meta},ivec2(${g}.index%128,${g}.index/128),0);vec3 n=epRotate(${g}.quaternion,vec3(0.,0.,1.));float light=.28+.90*max(0.,dot(n,normalize(vec3(-3.,4.,6.))))+.28*max(0.,dot(n,normalize(vec3(5.,-2.,3.))));${g}.rgba.rgb=mix(${g}.rgba.rgb,epSrgb(vec3(.66,.64,.56)*light),epCoat(${g}.center)*epFraction(m.x,${i.t})*${i.myc});`;
   if(kind==='spawn')effect=`${g}.rgba.rgb=mix(${g}.rgba.rgb,epSrgb(vec3(.70,.69,.62)),(.60+.33*epCoat(${g}.center))*${i.myc});`;
   if(kind==='patch')effect=`vec4 m=texelFetch(${i.meta},ivec2(${g}.index%128,${g}.index/128),0);float f=epFraction(m.x,${i.t}); ${g}.scales*=f; ${g}.rgba.a*=step(.008,f);`;
   if(kind==='wire')effect=`vec4 m=texelFetch(${i.meta},ivec2(${g}.index%128,${g}.index/128),0);float f=epTip(m.x,m.y,${i.t});${g}.center-=epRotate(${g}.quaternion,vec3(0.,m.w*(1.-f)*.5,0.));${g}.scales.y*=f;${g}.scales.xz*=mix(.35,1.,smoothstep(m.y,m.y+.10,epClock(${i.t})));${g}.rgba.a*=smoothstep(0.,.06,f)*epDetail(${g}.center,m.z,${i.eye},${i.cut},${i.on});`;
   return [`${g}=${i.gsplat};`,effect,`if(${i.on}>.5 && dot(${g}.center,${i.cut}.xyz)>${i.cut}.w){${g}.rgba.a=0.;}`];
  }});
}
async function splatMesh(packed,kind,meta){const mesh=new SplatMesh({packedSplats:packed,raycastable:false,objectModifier:modifier(kind,meta)});await mesh.initialized;mesh.frustumCulled=false;scene.add(mesh);return mesh;}
function push(packed,p,s,q,c,opacity=.95){center.fromArray(p);scale.fromArray(s);quat.fromArray(q);color.setRGB(...c).convertLinearToSRGB();packed.pushSplat(center,scale,quat,opacity,color);}
function metadata(values){const data=new Float32Array(128*Math.ceil(values.length/4/128)*4);data.set(values);const texture=new THREE.DataTexture(data,128,data.length/512,THREE.RGBAFormat,THREE.FloatType);texture.needsUpdate=true;return texture;}

function updateStraw(){
 const counts=Array.from({length:2},()=>Array(12).fill(0));
 const norm=sectionNormal(state.yaw,state.pitch);
 for(let i=0;i<manifest.straw;i++){
  const k=i*11,p=straw.subarray(k,k+3),distance=n.x*p[0]+n.y*p[1]+n.z*p[2]-cutVector.w;
  if(state.cut&&distance>.26*BAG_SCALE)continue;
  const quality=state.detail||(state.cut&&Math.abs(distance)<.15*BAG_SCALE)?1:0,variant=straw[k+9];
  dummy.position.fromArray(p);dummy.rotation.set(straw[k+3],straw[k+4],straw[k+5],'XYZ');dummy.scale.fromArray(straw,k+6);dummy.updateMatrix();
  const mesh=strawMeshes[quality][variant],index=counts[quality][variant]++;mesh.setMatrixAt(index,dummy.matrix);mesh.geometry.attributes.eArrival.array[index]=arrivals[i]+.045;
 }
 for(let q=0;q<2;q++)for(let v=0;v<12;v++){const mesh=strawMeshes[q][v];mesh.count=counts[q][v];mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.eArrival.needsUpdate=true;}
}
function updateSection(){
 n.fromArray(customSection?.normal||sectionNormal(state.yaw,state.pitch));const constant=customSection?.constant??(n.z*(-.65)+state.offset)*BAG_SCALE;
 plane.normal.copy(n).negate();plane.constant=constant;cutVector.set(n.x,n.y,n.z,constant);
 dCut.value=cutVector;dCut.uniform.value=cutVector;dCutOn.value=state.cut?1:0;dCutOn.uniform.value=dCutOn.value;matCutOn.value=dCutOn.value;
 for(const material of materials){if(Boolean(material.clippingPlanes?.length)!==state.cut){material.clippingPlanes=state.cut?[plane]:[];material.needsUpdate=true;}}
 updateStraw();cutDirty=false;
}
function triangleArea2(p,a,b,c){const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);}
function updateFungus(){
 const age=clamp((state.time-.8)/.2);if(age===lastAge)return;lastAge=age;
 const p=fungusGeometry.attributes.position.array;interpolate(manifest.fungus.keys,frames,age,p);
 if(fruitingPlacement)applyOpeningPlacement(p,fruitingPlacement,fungusOwners);
 if(nodeTraits)deformSpecimens(p,fungusOwners,nodeTraits,nodeTraits.visible);
 fungusGeometry.attributes.position.needsUpdate=true;fungusGeometry.computeVertexNormals();
  
  
 fungusGeometry.boundingSphere=null;fungusGeometry.boundingBox=null;
 const norms=fungusGeometry.attributes.normal.array,alb=fungusColors;
 for(let i=0;i<manifest.fungus.splats;i++){
  const k=i*3,a=fungusBindings[k]*3,b=fungusBindings[k+1]*3,c=fungusBindings[k+2]*3,wa=fungusWeights[k],wb=fungusWeights[k+1],wc=fungusWeights[k+2];
  center.set(p[a]*wa+p[b]*wb+p[c]*wc,p[a+1]*wa+p[b+1]*wb+p[c+1]*wc,p[a+2]*wa+p[b+2]*wb+p[c+2]*wc);
  normal.set(norms[a]*wa+norms[b]*wb+norms[c]*wc,norms[a+1]*wa+norms[b+1]*wb+norms[c+1]*wc,norms[a+2]*wa+norms[b+2]*wb+norms[c+2]*wc).normalize();if(normal.lengthSq()<.1)normal.copy(zAxis);
  quat.setFromUnitVectors(zAxis,normal);
  const r=fungusRadii[i]*Math.sqrt(Math.max(1e-8,triangleArea2(p,a,b,c)/fungusAreas[i]));
  scale.set(r,r,Math.max(.00001,r*.045));
  const shade=.48+.85*Math.max(0,normal.z*.65+normal.y*.55-normal.x*.3);
  color.setRGB((alb[a]*wa+alb[b]*wb+alb[c]*wc)*shade,(alb[a+1]*wa+alb[b+1]*wb+alb[c+1]*wc)*shade,(alb[a+2]*wa+alb[b+2]*wb+alb[c+2]*wc)*shade).convertLinearToSRGB();
  fungusPacked.setSplat(i,center,scale,quat,.96*smooth(0,.035,age),color);
 }
 commitPacked(fungusPacked);
}
function refresh(){
 matCondensation.value=state.condensation?1:0;
 $('condensation').disabled=!state.layers.bag;
 matTime.value=state.time;matMyc.value=state.layers.mycelium?1:0;dTime.value=state.time;dTime.uniform.value=state.time;dMyc.value=matMyc.value;dMyc.uniform.value=matMyc.value;
 if(cutDirty)updateSection();
 updateFungus();
 const fungusAllowed=state.fruitingOpening?.enabled!==false;
 for(const [name,group] of Object.entries(geometryGroups))group.visible=state.layers[name]&&(name==='bag'||state.mode==='geometry')&&(name!=='fungus'||(state.time>.8&&fungusAllowed));
 splatGroups.straw.visible=state.layers.straw&&state.mode==='splats';
 splatGroups.spawn.visible=state.layers.spawn&&state.mode==='splats';
 splatGroups.patch.visible=splatGroups.wire.visible=state.layers.mycelium&&state.mode==='splats';
 fungusSplats.visible=state.layers.fungus&&state.mode==='splats'&&state.time>.8&&fungusAllowed;
 fungusDepth.visible=fungusSplats.visible&&state.layers.bag;
 Object.values(splatGroups).forEach(m=>m.updateVersion());fungusSplats.updateVersion();
 for(const material of materials)if(material!==geometryGroups.bag.children[0]?.material)material.wireframe=state.mode==='geometry'&&state.edges;
 $('timeline').value=1+state.time*239;$('frame-value').textContent=Math.round(1+state.time*239);$('stage-name').textContent=stageAt(1+state.time*239);
 $('mode-name').textContent=state.mode==='splats'?'Splats':'Geometrías';$('edges-row').hidden=state.mode!=='geometry';$('detail').disabled=state.mode!=='geometry';
 stage.dataset.mode=state.mode;stage.dataset.frame=(1+state.time*239).toFixed(3);stage.dataset.cut=String(state.cut);stage.dataset.offset=String(state.offset);stage.dataset.yaw=String(state.yaw);stage.dataset.pitch=String(state.pitch);stage.dataset.layers=JSON.stringify(state.layers);
 stage.dataset.playing=String(state.playing);
 stage.dataset.condensation=String(state.condensation);
 stage.dataset.fruitingOpening=JSON.stringify(state.fruitingOpening);
 stage.dataset.fruitingVisible=String(fungusAllowed&&state.time>.8&&state.layers.fungus);
 if(!document.body.dataset.substrateView){$('play').textContent=state.playing?'Ⅱ':'▶';$('play').setAttribute('aria-label',state.playing?'Pausar':'Reproducir');}
 dirty=false;
 document.dispatchEvent(new CustomEvent('sustrato:update',{detail:structuredClone(state)}));
}

async function start(){
 manifest=await documentData('manifest.json');
 const originalRoots=manifest.roots;
 manifest.roots=scaleRoots(originalRoots);
 fruitingReference=openingReference(manifest.roots);
 scaleMesh(manifest.prototypes.tie);
 manifest.prototypes.tie.location=manifest.prototypes.tie.location.map(v=>v*BAG_SCALE);
 growth=await documentData('connected-growth.json');
 [arrivals,segments,grains]=await Promise.all([binary('connected-arrival.f32'),binary('connected-segments.f32'),binary('spawn.f32')]);
 scaleRecords(segments,12,[0,3],[],[8]);
 scaleRecords(grains,11,[0],[6]);
 fieldGLSL=`float epClock(float t){return pow(clamp(t/.75,0.,1.),2.2);}
 float epFraction(float a,float t){return smoothstep(a,a+.16,epClock(t));}
 float epTip(float birth,float end,float t){return clamp((epClock(t)-birth)/max(.00001,end-birth),0.,1.);}
 float epCoat(vec3 p){p/=${BAG_SCALE.toFixed(12)};float a=sin(p.x*27.+sin(p.z*19.))*sin(p.y*23.+p.z*11.);return .44+.43*smoothstep(-.55,.7,a);}
 float epDetail(vec3 p,float fine,vec3 eye,vec4 cut,float on){float near=1.-smoothstep(4.5,6.,distance(p,eye)/${BAG_SCALE.toFixed(12)});float section=on*(1.-smoothstep(.12,.25,abs(dot(p,cut.xyz)-cut.w)/${BAG_SCALE.toFixed(12)}));return mix(1.,max(near,section),fine);}
 vec3 epRotate(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
 vec3 epSrgb(vec3 c){return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));}`;
 [straw,patches,frames,fungusBindings,fungusWeights,fungusRadii,fungusColors]=await Promise.all([
  binary('straw.f32'),binary('patches.f32'),Promise.all(manifest.fungus.keys.map((_,i)=>binary('fungus-'+String(i).padStart(2,'0')+'.f32'))),binary('fungus-bindings.u32',Uint32Array),binary('fungus-weights.f32'),binary('fungus-radii.f32'),binary('fungus-colors.f32')]);
 scaleRecords(straw,11,[0],[6]);scaleRecords(patches,9,[0],[6]);
 fungusOwners=await binary('fungus-owners.u8',Uint8Array);
 const morphology=await documentData('specimen-morphology.json');
 frames.forEach((frame,key)=>applySpecimenVariation(frame,morphology.profiles[key],originalRoots,fungusOwners));
 relocateFungus(frames,fungusOwners,originalRoots);
 for(let quality=0;quality<2;quality++)for(let v=0;v<12;v++){
  const mesh=instance(manifest.prototypes.straw[quality][v],Math.ceil(manifest.straw/12),flesh(manifest.colors[v%4],'straw'));
  mesh.geometry.setAttribute('eArrival',new THREE.InstancedBufferAttribute(new Float32Array(Math.ceil(manifest.straw/12)),1));
  strawMeshes[quality].push(mesh);geometryGroups.straw.add(mesh);
 }
 const patchMat=flesh(manifest.mycelium_color,'patch'),patchMesh=instance(manifest.prototypes.patch,manifest.patches,patchMat),patchArrivals=new Float32Array(manifest.patches),patchMetadata=new Float32Array(manifest.patches*4);
 const patchPacked=new PackedSplats({maxSplats:manifest.patches});
 for(let i=0;i<manifest.patches;i++){
  const k=i*9;dummy.position.fromArray(patches,k);dummy.rotation.set(patches[k+3],patches[k+4],patches[k+5],'XYZ');dummy.scale.fromArray(patches,k+6);dummy.updateMatrix();patchMesh.setMatrixAt(i,dummy.matrix);
  patchArrivals[i]=arrivals[i*3]+.08;patchMetadata[i*4]=patchArrivals[i];quat.copy(dummy.quaternion);
  push(patchPacked,patches.subarray(k,k+3),Array.from(patches.subarray(k+6,k+9),x=>x*.55),quat.toArray(),manifest.mycelium_color,.58);
 }
 patchMesh.geometry.setAttribute('eArrival',new THREE.InstancedBufferAttribute(patchArrivals,1));patchMesh.instanceMatrix.needsUpdate=true;geometryGroups.mycelium.add(patchMesh);
 const wireMat=flesh(manifest.mycelium_color,'wire'),wireMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,3,1,true),wireMat,growth.segments);
 const wireSegments=new Float32Array(growth.segments*4),wireFine=new Float32Array(growth.segments),wirePacked=new PackedSplats({maxSplats:growth.segments});
 const endpoint=new THREE.Vector3(),begin=new THREE.Vector3(),mid=new THREE.Vector3(),delta=new THREE.Vector3();
 for(let i=0;i<growth.segments;i++){
  const k=i*12;begin.fromArray(segments,k);endpoint.fromArray(segments,k+3);delta.subVectors(endpoint,begin);const length=delta.length(),radius=segments[k+8];mid.addVectors(begin,endpoint).multiplyScalar(.5);quat.setFromUnitVectors(yAxis,delta.normalize());
  dummy.position.copy(mid);dummy.quaternion.copy(quat);dummy.scale.set(radius,length,radius);dummy.updateMatrix();wireMesh.setMatrixAt(i,dummy.matrix);
  wireFine[i]=segments[k+9];wireSegments.set([segments[k+6],segments[k+7],wireFine[i],length],i*4);
  push(wirePacked,mid.toArray(),[radius*.65,length*.36,radius*.65],quat.toArray(),manifest.mycelium_color,.90);
 }
 wireMesh.geometry.setAttribute('eSegment',new THREE.InstancedBufferAttribute(wireSegments,4));wireMesh.geometry.setAttribute('eFine',new THREE.InstancedBufferAttribute(wireFine,1));wireMesh.frustumCulled=false;wireMesh.instanceMatrix.needsUpdate=true;geometryGroups.mycelium.add(wireMesh);
 const strawSplats=await binary('straw-splats.f32'),strawPacked=new PackedSplats({maxSplats:manifest.straw_splats});
 scaleRecords(strawSplats,12,[0],[3]);
 const lightDir=new THREE.Vector3(-3,4,6).normalize(),fillDir=new THREE.Vector3(5,-2,3).normalize();
 const strawMetadata=new Float32Array(manifest.straw_splats*4);
 for(let i=0;i<manifest.straw_splats;i++){const k=i*12;strawMetadata[i*4]=arrivals[strawSplats[k+11]]+.045;quat.fromArray(strawSplats,k+6);normal.copy(zAxis).applyQuaternion(quat);const shade=.28+.9*Math.max(0,normal.dot(lightDir))+.28*Math.max(0,normal.dot(fillDir));push(strawPacked,strawSplats.subarray(k,k+3),strawSplats.subarray(k+3,k+6),strawSplats.subarray(k+6,k+10),manifest.colors[strawSplats[k+10]].map(c=>c*shade),.97);}
 const grainMesh=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),flesh([.34,.25,.11],'spawn'),growth.spawn_grains),grainPacked=new PackedSplats({maxSplats:growth.spawn_grains});
 for(let i=0;i<growth.spawn_grains;i++){const k=i*11;dummy.position.fromArray(grains,k);dummy.rotation.set(grains[k+3],grains[k+4],grains[k+5],'XYZ');dummy.scale.fromArray(grains,k+6);dummy.updateMatrix();grainMesh.setMatrixAt(i,dummy.matrix);push(grainPacked,grains.subarray(k,k+3),Array.from(grains.subarray(k+6,k+9),v=>v*.55),dummy.quaternion.toArray(),[.34,.25,.11],.98);}
 grainMesh.frustumCulled=false;grainMesh.instanceMatrix.needsUpdate=true;geometryGroups.spawn.add(grainMesh);
 [splatGroups.straw,splatGroups.patch,splatGroups.wire,splatGroups.spawn]=await Promise.all([splatMesh(strawPacked,'straw',metadata(strawMetadata)),splatMesh(patchPacked,'patch',metadata(patchMetadata)),splatMesh(wirePacked,'wire',metadata(wireSegments)),splatMesh(grainPacked,'spawn')]);
 const film=await documentData('bag-film.json');
 scaleMesh(film);
 const bagMaterial=configureBagFilm(scenePointShader(new THREE.MeshPhongMaterial({color:0xf1f3ed,emissive:0x0a0c0c,specular:0xffffff,transparent:true,opacity:1,shininess:130,side:THREE.FrontSide,depthWrite:false}),'bag'),matCondensation,BAG_SCALE);
 const bagMesh=new THREE.Mesh(geometry(film),bagMaterial);
  
  
 bagMesh.renderOrder=10;geometryGroups.bag.add(bagMesh);
 const bagSurfaceAt=point=>{
  const direction=new THREE.Vector3(point[0],point[1],0).normalize(),origin=direction.clone().multiplyScalar(5*BAG_SCALE);origin.z=point[2];
  bagMesh.updateMatrixWorld(true);
  const hit=new THREE.Raycaster(origin,direction.clone().negate()).intersectObject(bagMesh,false)[0];
  return hit?{point:hit.point.toArray(),normal:direction.toArray()}:null;
 };
 const nativeRootDepths=manifest.roots.map(point=>{
  const surface=bagSurfaceAt(point);
  return surface?Math.max(0,surface.point.reduce((depth,value,axis)=>depth+(value-point[axis])*surface.normal[axis],0)):5/MM_PER_UNIT;
 });
 const tie=new THREE.Mesh(geometry(manifest.prototypes.tie),flesh([.2,.15,.085]));tie.position.fromArray(manifest.prototypes.tie.location);geometryGroups.bag.add(tie);
 fungusGeometry=new THREE.BufferGeometry();fungusGeometry.setAttribute('position',new THREE.BufferAttribute(frames.at(-1).slice(),3));fungusGeometry.setAttribute('color',new THREE.BufferAttribute(fungusColors,3));fungusGeometry.setIndex(new THREE.BufferAttribute(await binary('fungus-triangles.u32',Uint32Array),1));fungusGeometry.computeVertexNormals();
 fungusMesh=new THREE.Mesh(fungusGeometry,scenePointShader(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));fungusMesh.frustumCulled=false;geometryGroups.fungus.add(fungusMesh);
  
  
 const fungusDepthMaterial=new THREE.MeshBasicMaterial({transparent:true,colorWrite:false,depthWrite:true,side:THREE.DoubleSide});materials.push(fungusDepthMaterial);
 fungusDepth=new THREE.Mesh(fungusGeometry,fungusDepthMaterial);fungusDepth.renderOrder=5;fungusDepth.frustumCulled=false;scene.add(fungusDepth);
 fungusPacked=new PackedSplats({maxSplats:manifest.fungus.splats});
 fungusAreas=new Float32Array(manifest.fungus.splats);
 for(let i=0;i<manifest.fungus.splats;i++){const k=i*3;fungusAreas[i]=Math.max(1e-10,triangleArea2(frames.at(-1),fungusBindings[k]*3,fungusBindings[k+1]*3,fungusBindings[k+2]*3));}
 for(let i=0;i<manifest.fungus.splats;i++)push(fungusPacked,[0,0,0],[.001,.001,.0001],[0,0,0,1],[.6,.6,.6],0);
 fungusSplats=await splatMesh(fungusPacked,'fungus');
 const massEstimate=await documentData('straw-mass-estimate.json');
 $('bag-size').textContent='20 cm de ancho · 31 cm de alto con cierre';
 const dry=massEstimate.dry_straw_equivalent_grams_range.map(g=>Math.round(g/10)*10);
 $('straw-mass').textContent='≈ '+massEstimate.volume_liters.toFixed(1).replace('.',',')+' L · '+dry.join('–')+' g de paja seca equivalente.';
 $('straw-mass').title='Estimación inicial: 950–1430 g hidratada y escurrida. Depende del picado, la compactación y el agua retenida; excluye spawn y plástico.';
 stage.dataset.mmPerUnit=String(MM_PER_UNIT);stage.dataset.bagScale=String(BAG_SCALE);
 ready=true;refresh();$('loading').hidden=true;
 const captureNodePreviews=createNodePreviewCapture({renderer,scene,groups:geometryGroups,materials,cutUniform:matCutOn,myceliumUniform:matMyc,condensationUniform:matCondensation,openingReference:fruitingReference,prepare:()=>{if(dirty)refresh();const cut=state.cut;if(cut){state.cut=false;updateStraw();state.cut=cut;}return()=>{if(cut)updateStraw();};}});
 window.sustrato={get state(){return structuredClone(state)},manifest,massEstimate,
 context:{scene,camera,orbit,renderer,bagMesh,fungusMesh,fungusGeometry,fungusOwners,frames,get openingSurface(){return openingSurface?{center:openingSurface.center.clone(),normal:openingSurface.normal.clone(),radius:openingSurface.radius}:null;}},
 getFruitingOpening(){return state.fruitingOpening?{...state.fruitingOpening}:null;},
 configFromSurfacePoint(point){return openingConfigFromPoint(fruitingReference,point,state.fruitingOpening||undefined);},
 setFruitingOpening(config){
  const next=normalizeFruitingOpening({...state.fruitingOpening,...config});
  if(JSON.stringify(next)===JSON.stringify(state.fruitingOpening))return;
  const azimuth=fruitingReference.angle+THREE.MathUtils.degToRad(next.angle);
  const direction=new THREE.Vector3(Math.cos(azimuth),Math.sin(azimuth),0);
  const z=(-2.15+3.2*next.height)*BAG_SCALE;
  const origin=direction.clone().multiplyScalar(5*BAG_SCALE);origin.z=z;
  const raycaster=new THREE.Raycaster(origin,direction.clone().negate());
  bagMesh.updateMatrixWorld(true);
   
   
  const hit=raycaster.intersectObject(bagMesh,false)[0];
  if(!hit)throw new Error('No se encontró superficie de bolsa para la abertura');
  openingSurface={center:hit.point.clone(),normal:direction,radius:openingRadius(next)};
  fruitingPlacement=attachedOpeningPlacement(fruitingReference,manifest.roots,hit.point.toArray(),next.angle,bagSurfaceAt,nativeRootDepths,next.sizeMm);
  state.fruitingOpening=next;state.playing=false;
  openingUniforms.eOpeningMode.value=1;openingUniforms.eOpeningEnabled.value=next.enabled?1:0;
  openingUniforms.eOpeningCenter.value.copy(hit.point);openingUniforms.eOpeningNormal.value.copy(direction);openingUniforms.eOpeningRadius.value=openingSurface.radius;
  lastAge=-1;dirty=true;
 },
 onFrame(callback){frameHooks.add(callback);return()=>frameHooks.delete(callback);},
  
 setMorphology(next){nodeTraits=next?{...next}:null;lastAge=-1;dirty=true;},
 get nodeTraits(){return nodeTraits?{...nodeTraits}:null;},
 setState(changes){
  let changed=false;
  if(changes.layers)for(const [key,value] of Object.entries(changes.layers))if(state.layers[key]!==value){state.layers[key]=value;changed=true;}
  for(const [key,value] of Object.entries(changes))if(key!=='layers'&&state[key]!==value){if(['cut','offset','yaw','pitch','detail'].includes(key))cutDirty=true;state[key]=value;changed=true;}
  state.playing=false;dirty=dirty||changed;
 },
 setPlane(normal,constant){customSection={normal:[...normal],constant};dirty=cutDirty=true;},
 focusNodePreview(){
  const damping=orbit.enableDamping;orbit.enableDamping=false;orbit.update();
  orbit.target.copy(frameSubstrateCamera(camera,new THREE.Box3().setFromObject(geometryGroups.bag),fruitingReference.angle));
  orbit.update();orbit.enableDamping=damping;
 },
 focus,captureNodePreviews,capture(){renderer.render(scene,camera);return renderer.domElement;},
 setFrame(frame){state.time=clamp((frame-1)/239);state.playing=false;dirty=true;},get metrics(){return {straw:manifest.straw,strawSplats:manifest.straw_splats,meshStrawTriangles:strawMeshes.flat().reduce((s,m)=>s+m.count*m.geometry.index.count/3,0),fungusTriangles:manifest.fungus.triangles,mode:state.mode,frame:1+239*state.time}}};
 window.sustrato.setFruitingOpening({});refresh();
 document.dispatchEvent(new Event('sustrato:ready'));
}
for(const id of ['splats','geometry'])$(id).onclick=()=>{state.mode=id==='splats'?'splats':'geometry';$('splats').setAttribute('aria-pressed',String(state.mode==='splats'));$('geometry').setAttribute('aria-pressed',String(state.mode==='geometry'));dirty=true;};
for(const layer of Object.keys(state.layers))$(layer).onchange=e=>{state.layers[layer]=e.target.checked;dirty=true;};
$('timeline').oninput=e=>{state.time=(Number(e.target.value)-1)/239;state.playing=false;dirty=true;};
document.querySelectorAll('[data-frame]').forEach(button=>button.onclick=()=>{state.time=(Number(button.dataset.frame)-1)/239;state.playing=false;dirty=true;});
$('play').onclick=()=>{if(state.time>=1)state.time=0;state.playing=!state.playing;dirty=true;};
$('cut').onchange=e=>{state.cut=e.target.checked;$('cut-settings').hidden=!state.cut;cutDirty=dirty=true;};
for(const id of ['offset','yaw','pitch'])$(id).oninput=e=>{state[id]=Number(e.target.value);$(id+'-value').textContent=id==='offset'?state[id].toFixed(2):state[id]+'°';cutDirty=dirty=true;};
$('half').onclick=()=>{state.offset=state.yaw=state.pitch=0;for(const id of ['offset','yaw','pitch']){$(id).value=0;$(id+'-value').textContent=id==='offset'?'0.00':'0°';}cutDirty=dirty=true;};
$('detail').onchange=e=>{state.detail=e.target.checked;cutDirty=dirty=true;};$('edges').onchange=e=>{state.edges=e.target.checked;dirty=true;};$('focus').onclick=focus;
$('condensation').onchange=e=>{state.condensation=e.target.checked;dirty=true;};
function resize(){renderer.setSize(stage.clientWidth,stage.clientHeight);camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();}window.addEventListener('resize',resize);resize();
renderer.setAnimationLoop(time=>{const dt=Math.min(.05,(time-lastTime)/1000);lastTime=time;if(window.esporaActive===false)return;if(ready){if(state.playing){state.time=Math.min(1,state.time+dt/24);if(state.time>=1)state.playing=false;dirty=true;}if(dirty)refresh();orbit.update();for(const hook of frameHooks)hook(time);renderer.render(scene,camera);fpsFrames++;if(time-fpsSince>2000){window.sustratoStats={fps:Math.round(fpsFrames*1000/(time-fpsSince)),mode:state.mode,playing:state.playing};stage.dataset.fps=String(window.sustratoStats.fps);fpsFrames=0;fpsSince=time;}}});
start().catch(fail);
orbit.addEventListener('change',()=>{if(ready){dCamera.value=camera.position;dCamera.uniform.value=camera.position;splatGroups.wire.updateVersion();}});
