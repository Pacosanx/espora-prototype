import * as THREE from 'three';
import {SparkRenderer, SplatMesh, PackedSplats} from '@sparkjsdev/spark';

 
export function mountOpening(root, {onEnter, decorative=false, pointerRoot=root}) {
 const canvas=root.querySelector('canvas'), enter=root.querySelector('#opening-enter');
 const status=root.querySelector('#opening-status');
 const workspace=document.getElementById('espora-timeline');
 const events=new AbortController(), signal=events.signal;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const pointer={x:0,y:0,targetX:0,targetY:0};
 let renderer, spark, mesh, packed, samples=[], frameId=0, last=0, time=0, leaving=false, disposed=false;
 let paused=reduced.matches, lastDeform=-1, pendingRender=null;
 const scene=new THREE.Scene(), orbit=new THREE.Group(), globe=new THREE.Group();
 const camera=new THREE.PerspectiveCamera(40,1,.01,100);
 const point=new THREE.Vector3(), scale=new THREE.Vector3();
 const localRotation=new THREE.Quaternion(),animatedRotation=new THREE.Quaternion();
 scene.add(orbit);orbit.add(globe);
 if(!decorative)workspace.inert=true;
 function resize(){
  const w=root.clientWidth,h=root.clientHeight;
  root.style.setProperty('--opening-logo-scale',String(Math.max(.5,Math.min(1,w/1920,h/1080))));
  if(!renderer)return;
  renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);
  camera.position.set(0,0,Math.max(3.3,2.65/camera.aspect));camera.lookAt(0,0,0);camera.updateProjectionMatrix();
 }
 function cleanup(){
  if(disposed)return;disposed=true;cancelAnimationFrame(frameId);events.abort();observer.disconnect();
   
   
  const limite=performance.now()+5000;
  const release=()=>{
   if(spark){clearTimeout(spark.updateTimeoutId);clearTimeout(spark.sortTimeoutId);spark.sortDirty=false;
    if(spark.sorting&&performance.now()<limite){setTimeout(release,50);return;}}
   mesh?.dispose();packed?.dispose();spark?.dispose();renderer?.dispose();
  };
  if(pendingRender)pendingRender.finally(release);else release();
  root.remove();if(!decorative){document.body.classList.remove('is-opening');workspace.inert=false;}
 }
 function enterApp(){
  if(leaving)return;leaving=true;root.classList.add('is-leaving');
  root.inert=true;workspace.inert=false;document.body.classList.remove('is-opening');
  onEnter();setTimeout(cleanup,reduced.matches?0:700);
 }
 enter?.addEventListener('click',enterApp,{signal});
 pointerRoot.addEventListener('pointermove',e=>{
  pointer.targetX=(e.clientX/root.clientWidth-.5)*2;pointer.targetY=(e.clientY/root.clientHeight-.5)*2;
 },{signal});
 pointerRoot.addEventListener('pointerleave',()=>{pointer.targetX=pointer.targetY=0;},{signal});
 window.addEventListener('keydown',e=>{
  if(!decorative&&e.key==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();enterApp();}
 },{signal});
 reduced.addEventListener('change',()=>{paused=reduced.matches;},{signal});
 const observer=new ResizeObserver(resize);observer.observe(root);resize();
 function render(now){
  if(disposed)return;
  frameId=requestAnimationFrame(render);
  if(pendingRender)return;
  const dt=last?Math.min((now-last)/1000,.05):0;last=now;
  if(document.hidden)return;
  if(!paused)time+=dt;
  const ease=1-Math.exp(-3.2*dt), interactive=!reduced.matches;
  pointer.x+=((interactive?pointer.targetX:0)-pointer.x)*ease;
  pointer.y+=((interactive?pointer.targetY:0)-pointer.y)*ease;
  orbit.rotation.set(pointer.y*(decorative?.32:.10),pointer.x*(decorative?.5:.16),0);
  if(decorative){orbit.position.set(pointer.x*.14,-pointer.y*.1,0);globe.scale.setScalar(1.18);}
  globe.rotation.set(.12+Math.sin(time*.29)*.025,1.17+time*.095,-.04);
  globe.position.y=Math.sin(time*.41)*.022;
  if(mesh&&time!==lastDeform){
   for(let i=0;i<samples.length;i++){
    const s=samples[i],p=s.center;
    const breath=1+.016*Math.sin(time*.72+p.y*1.9);
    point.copy(p).multiplyScalar(breath);
    const localTime=time*s.speed;
    point.x+=s.drift*Math.sin(localTime*.73+s.phase);
    point.y+=s.drift*.8*Math.sin(localTime*.57+s.phase*1.7);
    point.z+=s.drift*Math.sin(localTime*.67+s.phase*2.3);
    scale.copy(s.scales).multiplyScalar(1+.045*Math.sin(localTime*.61+s.phase));
    localRotation.setFromAxisAngle(s.axis,.22*Math.sin(localTime*.49+s.phase));
    animatedRotation.copy(s.quaternion).multiply(localRotation);
    packed.setSplat(i,point,scale,animatedRotation,s.opacity,s.color);
   }
   packed.needsUpdate=true;mesh.updateVersion();lastDeform=time;
  }
  if(decorative){pendingRender=spark.update({scene,camera}).then(()=>{if(!disposed)renderer.render(scene,camera);}).catch(error=>console.warn('Splats del menú:',error)).finally(()=>{pendingRender=null;});}
  else renderer.render(scene,camera);
 }
 async function start(){
  renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x040506,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
  spark=new SparkRenderer({renderer,autoUpdate:!decorative});scene.add(spark);resize();
  const responses=await Promise.all(['resource_0.ply','instances_0.bin','document.json'].map(async name=>{
   const r=await fetch(new URL('./assets/'+name,import.meta.url),{signal});
   if(!r.ok)throw new Error('No se pudo cargar '+name);
   return name.endsWith('.json')?r.json():r.arrayBuffer();
  }));
  if(disposed)return;
  packed=new PackedSplats({fileBytes:new Uint8Array(responses[0]),fileName:'resource_0.ply',fileType:'ply'});
  await packed.initialized;if(disposed){packed.dispose();return;}
  const bin=responses[1],u=new Uint32Array(bin),f=new Float32Array(bin),count=u[2];
  if(u[0]!==0x4c495353||u[1]!==1||count!==packed.numSplats)throw new Error('Instancias de splats incompatibles');
  const offset=5+count*2+Math.ceil(count/4), layer=responses[2].splats[0];
  const world=new THREE.Matrix4().compose(new THREE.Vector3(...layer.position),new THREE.Quaternion(...layer.rotation),new THREE.Vector3(...layer.scale));
  const transform=new THREE.Matrix4(), rotation=new THREE.Quaternion(), translation=new THREE.Vector3(), size=new THREE.Vector3();
  const bounds=new THREE.Box3();
  for(let i=0;i<count;i++){
    
   const raw=packed.getSplat(u[5+i]);
   const s={center:raw.center.clone(),scales:raw.scales.clone(),quaternion:raw.quaternion.clone(),color:raw.color.clone(),opacity:raw.opacity};
   const palette=u[5+count+i]&65535;
   transform.fromArray(f,offset+palette*16).premultiply(world);transform.decompose(translation,rotation,size);
   s.center.applyMatrix4(transform);s.scales.multiply(size);s.quaternion.premultiply(rotation);
   samples.push(s);bounds.expandByPoint(s.center);
  }
  const center=bounds.getCenter(new THREE.Vector3());
  const radius=Math.max(...samples.map(s=>s.center.distanceTo(center)));
  for(const s of samples){s.center.sub(center).divideScalar(radius);s.scales.divideScalar(radius);}
  samples=samples.filter((_,index)=>index%3===0);
   
   
  let seed=8317;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const fragmentRotation=new THREE.Quaternion();
  for(const s of samples){
   const azimuth=random()*Math.PI*2,z=random()*2-1,r=Math.sqrt(1-z*z);
   const spread=.22+random()*.42;
   s.center.multiplyScalar(.72).add(new THREE.Vector3(Math.cos(azimuth)*r,z,Math.sin(azimuth)*r).multiplyScalar(spread));
    
   const area=Math.sqrt(s.scales.x*s.scales.y+s.scales.y*s.scales.z+s.scales.z*s.scales.x);
   const size=THREE.MathUtils.clamp(area*1.35,.025,.15);
   s.scales.set(size*(.7+random()*.8),size*(.3+random()*.4),size*.12);
   fragmentRotation.setFromEuler(new THREE.Euler(random()*Math.PI,random()*Math.PI,random()*Math.PI));
   s.quaternion.copy(fragmentRotation);
   s.opacity*=.65+random()*.3;
   s.phase=random()*Math.PI*2;
   s.speed=.65+random()*.9;
   s.drift=.025+random()*.025;
   s.axis=new THREE.Vector3(random()-.5,random()-.5,random()-.5).normalize();
  }
   
   
  const source=packed;
  packed=new PackedSplats({maxSplats:samples.length});
  for(const s of samples)packed.pushSplat(s.center,s.scales,s.quaternion,s.opacity,s.color);
  source.dispose();
  mesh=new SplatMesh({packedSplats:packed,raycastable:false});await mesh.initialized;
  if(disposed){mesh.dispose();return;}
  globe.add(mesh);root.dataset.state='ready';root.dataset.splats=String(samples.length);
  frameId=requestAnimationFrame(render);
 }
 start().catch(error=>{
  if(disposed||signal.aborted)return;
  root.dataset.state='error';if(status)status.textContent='La animación no está disponible. Podés entrar a tus proyectos.';
  console.error('Apertura de Espora:',error);
 });
 document.addEventListener('visibilitychange',()=>{last=0;},{signal});
  
  
  
 window.addEventListener('unhandledrejection',event=>{if(disposed&&event.reason?.message==='Worker terminate')event.preventDefault();});
 window.addEventListener('pagehide',cleanup,{signal,once:true});
 return {dispose:cleanup};
}
