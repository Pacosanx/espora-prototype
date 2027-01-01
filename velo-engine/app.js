import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {SparkRenderer,SplatMesh,PackedSplats} from '@sparkjsdev/spark';
import {interpolate,stageAt,visibleOpacity,clamp,smooth} from './model.js';
const $=id=>document.getElementById(id),stage=$('stage');
const state={growth:1,playing:false,mode:'mesh',layers:[true,true,true,true],edges:false};
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;stage.append(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.01,30);camera.up.set(0,0,1);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=.45;orbit.maxDistance=12;orbit.autoRotateSpeed=.8;
const spark=new SparkRenderer({renderer});scene.add(spark);
scene.add(new THREE.AmbientLight(0xffffff,.62));
const key=new THREE.DirectionalLight(0xfff9f0,1.2);key.position.set(-3,4,5);scene.add(key);
const fill=new THREE.DirectionalLight(0xe2f1fa,.5);fill.position.set(4,-2,3);scene.add(fill);
function focus(view='default'){
  orbit.target.set(.02,0,.89);
  const distance=camera.aspect<.75?6.5:4.35;
  const directions={default:[2.2,4,1.25],front:[0,4.8,.18],side:[4.8,0,.18],top:[0,.001,4.8]};
  camera.position.copy(orbit.target).add(new THREE.Vector3(...directions[view]).normalize().multiplyScalar(distance));orbit.update();
}
function resize(){if(!stage.clientWidth||!stage.clientHeight)return;renderer.setSize(stage.clientWidth,stage.clientHeight);camera.aspect=stage.clientWidth/stage.clientHeight;
  
 const w=stage.clientWidth,h=stage.clientHeight;if(window.parent!==window)camera.setViewOffset(w,h,0,-h*.07,w,h);camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);resize();focus();
let manifest,frames,geometry,positions,albedo,bindings,weights,radii,parts,areas,packed,splats,surface,wire,occluder,dirty=true,last=0,lastUpdate=-Infinity,ready=false;
const center=new THREE.Vector3(),scale=new THREE.Vector3(),normal=new THREE.Vector3(),quaternion=new THREE.Quaternion(),color=new THREE.Color(),zAxis=new THREE.Vector3(0,0,1);
const lightDirection=new THREE.Vector3(-.4,.5,.7);
const tangent=new THREE.Vector3(),bitangent=new THREE.Vector3(),basis=new THREE.Matrix4();
const materials=[];
async function binary(name,Type=Float32Array){const response=await fetch('./data-v07/'+name+'.gz');if(!response.ok)throw new Error('Falta '+name);return new Type(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
function tissueMaterial(part){
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:true,roughness:part===2?.37:.76,metalness:0});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 eTissuePosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\neTissuePosition=transformed;');
    shader.fragmentShader=`varying vec3 eTissuePosition;
      float eHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float eNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(eHash(i),eHash(i+vec3(1,0,0)),f.x),mix(eHash(i+vec3(0,1,0)),eHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(eHash(i+vec3(0,0,1)),eHash(i+vec3(1,0,1)),f.x),mix(eHash(i+vec3(0,1,1)),eHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
      `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      float ePore=eNoise(eTissuePosition*${part===1?'155.':'210.'})*${part===1?'.00085':'.00024'}+eNoise(eTissuePosition*310.)*.00010;
      vec3 eDx=dFdx(-vViewPosition),eDy=dFdy(-vViewPosition),eR1=cross(eDy,normal),eR2=cross(normal,eDx);
      float eDet=dot(eDx,eR1);
      normal=normalize(abs(eDet)*normal-sign(eDet)*(dFdx(ePore)*eR1+dFdy(ePore)*eR2));`);
    if(part===2)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=.7+.5*eNoise(eTissuePosition*45.);');
  };
  material.customProgramCacheKey=()=>String(part);return material;
}
function area(p,i){const a=bindings[i]*3,b=bindings[i+1]*3,c=bindings[i+2]*3,u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);}
function play(enabled){state.playing=enabled;$('play').classList.toggle('playing',enabled);$('play').setAttribute('aria-label',enabled?'Pausar':'Reproducir');$('play').title=enabled?'Pausar':'Reproducir';}
function setGrowth(value){play(false);const next=clamp(value);if(next!==state.growth){state.growth=next;dirty=true;}}
function measure(p,g){
 let bottom=Infinity,top=-Infinity,left=Infinity,right=-Infinity;
 manifest.ranges.forEach((r,part)=>{if(visibleOpacity(r.id,g)<.01)return;for(let k=r.vertexStart*3;k<(r.vertexStart+r.vertexCount)*3;k+=3){bottom=Math.min(bottom,p[k+2]);top=Math.max(top,p[k+2]);if(part===3){left=Math.min(left,p[k]);right=Math.max(right,p[k]);}}});
 const dims=id=>{const r=manifest.ranges.find(r=>r.id===id),box=new THREE.Box3();if(visibleOpacity(id,g)<.01)return new THREE.Vector3();for(let k=r.vertexStart*3;k<(r.vertexStart+r.vertexCount)*3;k+=3)box.expandByPoint(new THREE.Vector3().fromArray(p,k));return box.getSize(new THREE.Vector3()).multiplyScalar(manifest.mmPerUnit);};
const cap=dims('sombrero'),stem=dims('pie');
 return {time:g,stage:stageAt(g),height:(top-bottom)*manifest.mmPerUnit,width:Number.isFinite(right)?(right-left)*manifest.mmPerUnit:0,capWidth:Math.max(cap.x,cap.y),stemHeight:stem.z};
}
 
 
let respuesta=null;
 
let corte=null;
 
function deformar(p,g){const e=respuesta?.(g)?.escala??1;deformarPartes(p,g);if(e!==1)for(let i=0;i<p.length;i++)p[i]*=e;return p;}
function deformarPartes(p,g){
  const k=respuesta?.(g);if(!k||(k.pie===1&&k.sombrero===1&&k.velo===1)||visibleOpacity('pie',g)<.01)return p;
  const rango=id=>{const r=manifest.ranges.find(r=>r.id===id);return [r.vertexStart*3,(r.vertexStart+r.vertexCount)*3];};
  const caja=([a,b])=>{const c=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];for(let i=a;i<b;i+=3)for(let j=0;j<3;j++){c[j*2]=Math.min(c[j*2],p[i+j]);c[j*2+1]=Math.max(c[j*2+1],p[i+j]);}return c;};
  const pie=rango('pie'),sombrero=rango('sombrero'),velo=rango('velo'),cp=caja(pie),cs=caja(sombrero),cv=caja(velo);
  const base=cp[4],sube=(cp[5]-base)*(k.pie-1),ejeX=(cs[0]+cs[1])/2,ejeY=(cs[2]+cs[3])/2;
  for(let i=pie[0];i<pie[1];i+=3)p[i+2]=base+(p[i+2]-base)*k.pie;
  for(let i=sombrero[0];i<sombrero[1];i+=3){p[i]=ejeX+(p[i]-ejeX)*k.sombrero;p[i+1]=ejeY+(p[i+1]-ejeY)*k.sombrero;p[i+2]+=sube;}
   
  const alto=(cv[5]-cv[4])||1;
  for(let i=velo[0];i<velo[1];i+=3){const f=k.sombrero+(k.velo-k.sombrero)*smooth(0,.4,(cv[5]-p[i+2])/alto);p[i]=ejeX+(p[i]-ejeX)*f;p[i+1]=ejeY+(p[i+1]-ejeY)*f;p[i+2]+=sube;}
  return p;
}
function update(){
  deformar(interpolate(manifest.keys,frames,state.growth,positions),state.growth);geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();
  const normals=geometry.attributes.normal.array;
  for(let part=0;part<4;part++){
    const opacity=state.layers[part]?visibleOpacity(manifest.parts[part],state.growth):0;
    materials[part].visible=opacity>.001;materials[part].opacity=opacity;
    if(occluder)occluder.material[part].visible=part!==3&&opacity>.01;
  }
  if(corte){const ve=id=>state.layers[manifest.parts.indexOf(id)]&&visibleOpacity(id,state.growth)>.01;corte.update(positions,{cap:ve('sombrero'),stem:ve('pie')},state.growth,state.mode==='wireframe'?'wireframe':'surface');}
  if(state.mode==='splats')for(let i=0;i<manifest.splats;i++){
    const k=i*3,a=bindings[k]*3,b=bindings[k+1]*3,c=bindings[k+2]*3,wa=weights[k],wb=weights[k+1],wc=weights[k+2];
    center.set(positions[a]*wa+positions[b]*wb+positions[c]*wc,positions[a+1]*wa+positions[b+1]*wb+positions[c+1]*wc,positions[a+2]*wa+positions[b+2]*wb+positions[c+2]*wc);
    normal.set(normals[a]*wa+normals[b]*wb+normals[c]*wc,normals[a+1]*wa+normals[b+1]*wb+normals[c+1]*wc,normals[a+2]*wa+normals[b+2]*wb+normals[c+2]*wc).normalize();if(normal.lengthSq()<.1)normal.copy(zAxis);
    quaternion.setFromUnitVectors(zAxis,normal);
    const r=radii[i]*Math.sqrt(Math.max(1e-8,area(positions,k)/areas[i]));scale.set(r,r,Math.max(.00002,r*.09));
    if(parts[i]===3){
       
      tangent.set(positions[b]-positions[a],positions[b+1]-positions[a+1],positions[b+2]-positions[a+2]);
      const edgeLength=tangent.lengthSq(),cx=positions[c]-positions[a],cy=positions[c+1]-positions[a+1],cz=positions[c+2]-positions[a+2];
      if(cx*cx+cy*cy+cz*cz>edgeLength)tangent.set(cx,cy,cz);
      tangent.addScaledVector(normal,-tangent.dot(normal)).normalize();
      if(tangent.lengthSq()>.01){bitangent.crossVectors(normal,tangent).normalize();basis.makeBasis(tangent,bitangent,normal);quaternion.setFromRotationMatrix(basis);scale.set(r*1.65,r/1.65,Math.max(.00002,r*.09));}
    }
    const light=.66+.38*Math.abs(normal.dot(lightDirection));
    color.setRGB((albedo[a]*wa+albedo[b]*wb+albedo[c]*wc)*light,(albedo[a+1]*wa+albedo[b+1]*wb+albedo[c+1]*wc)*light,(albedo[a+2]*wa+albedo[b+2]*wb+albedo[c+2]*wc)*light).convertLinearToSRGB();
    const opacity=state.layers[parts[i]]&&(!corte||corte.contains(center))?visibleOpacity(manifest.parts[parts[i]],state.growth):0;packed.setSplat(i,center,scale,quaternion,.97*opacity,color);
  }
  packed.needsUpdate=true;splats.updateVersion();surface.visible=state.mode==='mesh';splats.visible=state.mode==='splats';occluder.visible=state.mode==='splats';wire.visible=state.mode==='wireframe'||state.mode==='mesh'&&state.edges;
  wire.geometry.clearGroups();manifest.ranges.forEach((r,i)=>{if(materials[i].visible)wire.geometry.addGroup(r.start,r.count,0);});
  let zmin=Infinity,zmax=-Infinity,xmin=Infinity,xmax=-Infinity;
  manifest.ranges.forEach((r,part)=>{
    if(visibleOpacity(r.id,state.growth)<.01)return;
    for(let k=r.vertexStart*3;k<(r.vertexStart+r.vertexCount)*3;k+=3){zmin=Math.min(zmin,positions[k+2]);zmax=Math.max(zmax,positions[k+2]);if(part===3){xmin=Math.min(xmin,positions[k]);xmax=Math.max(xmax,positions[k]);}}
  });
  const percent=Math.round(state.growth*100)+' %';$('growth-value').textContent=percent;$('time-value').textContent=percent;$('growth').value=Math.round(state.growth*1000);$('cursor').style.left=(state.growth*100)+'%';
  $('stage-name').textContent=stageAt(state.growth);$('height-value').textContent=((zmax-zmin)*manifest.mmPerUnit).toFixed(1)+' mm';$('width-value').textContent=Number.isFinite(xmax)?((xmax-xmin)*manifest.mmPerUnit).toFixed(1)+' mm':'-';
  dirty=false;
}
async function start(){
  manifest=await (await fetch('./data-v07/manifest.json')).json();
  [frames,albedo,bindings,weights,radii,parts]=await Promise.all([
    Promise.all(manifest.keys.map((_,i)=>binary('key_'+String(i).padStart(2,'0')+'.f32'))),binary('colors.f32'),binary('bindings.u32',Uint32Array),binary('weights.f32'),binary('radii.f32'),binary('parts.u8',Uint8Array)]);
  positions=new Float32Array(frames[0]);geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(albedo,3));geometry.setIndex(new THREE.BufferAttribute(await binary('triangles.u32',Uint32Array),1));geometry.computeVertexNormals();
  manifest.ranges.forEach((r,i)=>{geometry.addGroup(r.start,r.count,i);materials.push(tissueMaterial(i));});
  surface=new THREE.Mesh(geometry,materials);surface.frustumCulled=false;scene.add(surface);
   
  occluder=new THREE.Mesh(geometry,materials.map(()=>new THREE.MeshDepthMaterial({colorWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2})));
  occluder.frustumCulled=false;occluder.renderOrder=-100;scene.add(occluder);
  wire=new THREE.Mesh(geometry.clone(),new THREE.MeshBasicMaterial({color:0x6c7d82,wireframe:true,transparent:true,opacity:.22,depthWrite:false}));wire.geometry.attributes.position=geometry.attributes.position;wire.frustumCulled=false;scene.add(wire);
  packed=new PackedSplats({maxSplats:manifest.splats});
  for(let i=0;i<manifest.splats;i++)packed.pushSplat(new THREE.Vector3(),new THREE.Vector3(.001,.001,.001),new THREE.Quaternion(),0,new THREE.Color(1,1,1));
  splats=new SplatMesh({packedSplats:packed,raycastable:false});await splats.initialized;splats.frustumCulled=false;scene.add(splats);
  areas=new Float32Array(manifest.splats);for(let i=0;i<areas.length;i++)areas[i]=area(frames.at(-1),i*3);
  const names=['Volva','Pie','Sombrero y gleba','Velo / indusio'];
  names.forEach((name,i)=>{
    const row=document.createElement('div');row.className='part-row';const label=document.createElement('span');label.textContent=name;
    const button=document.createElement('button');button.setAttribute('aria-label','Mostrar u ocultar '+name);button.setAttribute('aria-pressed','true');button.title='Mostrar u ocultar '+name;
    const image=document.createElement('img');image.src='/espora-prototype/assets/figma/eye.svg';image.alt='';button.append(image);
    button.onclick=()=>{state.layers[i]=!state.layers[i];button.setAttribute('aria-pressed',String(state.layers[i]));image.src='/espora-prototype/assets/figma/'+(state.layers[i]?'eye.svg':'eyeOff.svg');dirty=true;};row.append(label,button);$('parts').append(row);
  });
  ready=true;$('loading').hidden=true;update();play(false);
  const readingSeries=frames.map((p,i)=>measure(p,manifest.keys[i]));
  window.esporaVelo={setGrowth,setTime(value){setGrowth(value);if(dirty)update();window.dispatchEvent(new CustomEvent('velo-update'));},get ready(){return ready;},readingSeries,scene,camera,renderer,orbit,geometry,surface,frames,
  setRespuesta(fn){respuesta=fn;dirty=true;},setCorte(c){corte=c;dirty=true;},redibujar(){dirty=true;},materialesDeCorte:()=>[...materials,...occluder.material,wire.material],
  setLayer(part,visible){state.layers[part]=visible;dirty=true;update();},setMode(mode){state.mode=mode==='surface'?'mesh':mode;state.edges=false;dirty=true;update();},
  positionsAt(t){const p=new Float32Array(positions.length);return deformar(interpolate(manifest.keys,frames,t,p),t);},
  readings(){if(dirty)update();return measure(positions,state.growth);},
  captureNodePreview(){if(dirty)update();const previewCamera=new THREE.PerspectiveCamera(34,1,.01,30);previewCamera.up.set(0,0,1);previewCamera.position.set(2.2,4,2.14);previewCamera.lookAt(.02,0,.89);const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio();const visibility=[surface.visible,splats.visible,occluder.visible,wire.visible],partVisibility=materials.map(m=>[m.visible,m.opacity]),overlays=scene.children.filter(o=>o instanceof THREE.Mesh&&![surface,wire,occluder].includes(o)).map(o=>[o,o.visible]);materials.forEach((m,i)=>{m.opacity=visibleOpacity(manifest.parts[i],state.growth);m.visible=m.opacity>.001;});overlays.forEach(([o])=>o.visible=false);const recorta=renderer.localClippingEnabled;renderer.localClippingEnabled=false;renderer.setPixelRatio(1);renderer.setSize(360,360,false);surface.visible=true;splats.visible=occluder.visible=wire.visible=false;renderer.render(scene,previewCamera);const image=renderer.domElement.toDataURL('image/png');[surface.visible,splats.visible,occluder.visible,wire.visible]=visibility;materials.forEach((m,i)=>{[m.visible,m.opacity]=partVisibility[i];});overlays.forEach(([o,visible])=>o.visible=visible);renderer.localClippingEnabled=recorta;renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false);return {...measure(positions,state.growth),image};},focusPart:id=>{
    const range=manifest.ranges.find(r=>r.id===id);if(!range)return;
    const box=new THREE.Box3();for(let k=range.vertexStart*3;k<(range.vertexStart+range.vertexCount)*3;k+=3)box.expandByPoint(center.fromArray(positions,k));
    box.getCenter(orbit.target);camera.position.copy(orbit.target).add(new THREE.Vector3(2.2,4,1.25).normalize().multiplyScalar(box.getSize(new THREE.Vector3()).length()*1.8));orbit.update();
  },get growth(){return state.growth;},get playing(){return state.playing;},get mode(){return state.mode;},get layers(){return [...state.layers];},manifest};
}
for(const [id,mode] of [['splats','splats'],['mesh','mesh']])$(id).onclick=()=>{state.mode=mode;$('splats').setAttribute('aria-pressed',String(mode==='splats'));$('mesh').setAttribute('aria-pressed',String(mode==='mesh'));$('edges').disabled=mode==='splats';dirty=true;};
$('edges').disabled=false;$('edges').onchange=e=>{state.edges=e.target.checked;dirty=true;};
$('play').onclick=()=>{if(!ready)return;if(!state.playing&&state.growth>=1)state.growth=0;play(!state.playing);dirty=true;};
$('restart').onclick=()=>setGrowth(0);$('growth').oninput=e=>setGrowth(Number(e.target.value)/1000);
document.querySelectorAll('[data-time]').forEach(button=>button.onclick=()=>setGrowth(Number(button.dataset.time)));
 
const viajar=mover=>import('/espora-prototype/design-system/components/viaje-camara.js').then(m=>m.viajarCamara(camera,orbit,mover)).catch(()=>mover());
for(const view of ['front','side','top'])$(view).onclick=()=>viajar(()=>focus(view));$('reset-camera').onclick=()=>viajar(()=>focus());
$('turntable').onchange=e=>orbit.autoRotate=e.target.checked;
$('tools').onclick=()=>{const panel=document.querySelector('.inspector');panel.hidden=!panel.hidden;$('tools').setAttribute('aria-expanded',String(!panel.hidden));};
$('capture').onclick=e=>{e.preventDefault();if(!ready)return;renderer.render(scene,camera);const a=document.createElement('a');a.download='Espora_Velo_de_Novia_'+Math.round(state.growth*100)+'.png';a.href=renderer.domElement.toDataURL('image/png');a.click();};
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();$('play').click();}if(e.code==='Home')setGrowth(0);});
let fpsCount=0,fpsSince=0;
renderer.setAnimationLoop(time=>{
  if(window.esporaActive===false)return;
  const dt=last?Math.min(.08,(time-last)/1000):0;last=time;
  if(ready&&state.playing){state.growth=Math.min(1,state.growth+dt/manifest.duration*Number($('speed').value));dirty=true;if(state.growth>=1)play(false);}
  if(ready&&dirty&&time-lastUpdate>32){update();lastUpdate=time;}
  orbit.update();renderer.render(scene,camera);fpsCount++;if(time-fpsSince>1200){$('fps').textContent=Math.round(fpsCount*1000/(time-fpsSince))+' FPS';fpsCount=0;fpsSince=time;}
});
start().catch(error=>{console.error(error);$('loading').hidden=false;$('loading').textContent='No se pudo abrir la seta: '+error.message;play(false);});
