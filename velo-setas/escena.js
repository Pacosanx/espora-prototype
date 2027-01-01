 
 
 
 
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {visibleOpacity} from '/espora-prototype/velo-engine/model.js';
import {respuestaEn,disponer,MAX_MODELADOS} from '/espora-prototype/mapa-nodos/velo-model.js';

const DATOS='/espora-prototype/velo-engine/data-v07/',ANCHO=512,CM=.1; 
const VOLVA=0,PIE=1,SOMBRERO=2,VELO=3,HUNDIDO=.05;
async function binario(nombre,Tipo=Float32Array){
 const r=await fetch(DATOS+nombre+'.gz');if(!r.ok)throw new Error('Falta '+nombre);
 return new Tipo(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
const respiro=()=>new Promise(r=>setTimeout(r,0));

 
function normalEn16(x,y,z){
 const l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;let u=x/l,v=y/l;
 if(z<0){const a=(1-Math.abs(v))*(u<0?-1:1);v=(1-Math.abs(u))*(v<0?-1:1);u=a;}
 return Math.round((u*.5+.5)*255)*256+Math.round((v*.5+.5)*255);
}
 
async function cargarModelo(prestados,avance){
 const manifest=prestados?.manifest||await (await fetch(DATOS+'manifest.json')).json();
 const [colores,indices]=await Promise.all([binario('colors.f32'),binario('triangles.u32',Uint32Array)]);
 const n=manifest.vertices,alto=Math.ceil(n/ANCHO),K=manifest.keys.length,datos=new Uint16Array(ANCHO*alto*4*K);
  
 const minimo=[-1,-1,-.5],lado=3,normales=new Float32Array(n*3),cajas=[],muestras=[];
 for(let k=0;k<K;k++){
  const p=prestados?prestados.frames[k]:await binario('key_'+String(k).padStart(2,'0')+'.f32');
  normales.fill(0);
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
   const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
   const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
   normales[a]+=x;normales[a+1]+=y;normales[a+2]+=z;normales[b]+=x;normales[b+1]+=y;normales[b+2]+=z;normales[c]+=x;normales[c+1]+=y;normales[c+2]+=z;
  }
  const base=k*ANCHO*alto*4;
  for(let i=0;i<n;i++){const o=base+i*4,j=i*3;for(let e=0;e<3;e++)datos[o+e]=Math.max(0,Math.min(65535,Math.round((p[j+e]-minimo[e])/lado*65535)));datos[o+3]=normalEn16(normales[j],normales[j+1],normales[j+2]);}
  const caja=manifest.ranges.map(r=>{const c=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];for(let i=r.vertexStart*3;i<(r.vertexStart+r.vertexCount)*3;i+=3)for(let e=0;e<3;e++){if(p[i+e]<c[e*2])c[e*2]=p[i+e];if(p[i+e]>c[e*2+1])c[e*2+1]=p[i+e];}return c;});
  cajas.push(caja);muestras.push(medir(manifest,caja,manifest.keys[k]));
  avance?.((k+1)/K);await respiro();
 }
 const textura=new THREE.DataArrayTexture(datos,ANCHO,alto,K);
 textura.format=THREE.RGBAIntegerFormat;textura.type=THREE.UnsignedShortType;textura.internalFormat='RGBA16UI';textura.minFilter=textura.magFilter=THREE.NearestFilter;textura.generateMipmaps=false;textura.unpackAlignment=1;textura.needsUpdate=true;
 const geometry=new THREE.BufferGeometry();
  
 geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));geometry.setAttribute('color',new THREE.BufferAttribute(colores,3));geometry.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3).fill(.577),3));
 geometry.setIndex(new THREE.BufferAttribute(indices,1));manifest.ranges.forEach((r,i)=>geometry.addGroup(r.start,r.count,i));
 return {manifest,textura,geometry,cajas,muestras,minimo:new THREE.Vector3(...minimo),lado};
}
 
function medir(manifest,caja,g){
 const mm=manifest.mmPerUnit,ve=i=>visibleOpacity(manifest.parts[i],g)>=.01,vistas=[0,1,2,3].filter(ve),lado=(i,e)=>ve(i)?caja[i][e*2+1]-caja[i][e*2]:0;
 return {time:g,height:(Math.max(...vistas.map(i=>caja[i][5]))-Math.min(...vistas.map(i=>caja[i][4])))*mm,width:lado(VELO,0)*mm,capWidth:Math.max(lado(SOMBRERO,0),lado(SOMBRERO,1))*mm,stemHeight:lado(PIE,2)*mm};
}

const CABECERA=parte=>`
 precision highp usampler2DArray;
 uniform usampler2DArray eEstados;uniform vec3 eMinimo;uniform float eLado;uniform vec3 eTramo;
 uniform vec4 eFactores;uniform vec4 ePie;uniform vec4 eVelo;
 vec3 eDecodificar(uint w){vec2 f=vec2(float(w>>8u),float(w&255u))/255.*2.-1.;vec3 v=vec3(f,1.-abs(f.x)-abs(f.y));float t=max(-v.z,0.);v.xy-=vec2(v.x>=0.?t:-t,v.y>=0.?t:-t);return normalize(v);}
 uvec4 eLeer(float capa){return texelFetch(eEstados,ivec3(gl_VertexID%${ANCHO},gl_VertexID/${ANCHO},int(capa)),0);}
 vec3 eNormal(){return normalize(mix(eDecodificar(eLeer(eTramo.x).w),eDecodificar(eLeer(eTramo.y).w),eTramo.z)+vec3(0.,0.,1e-5));}
 vec3 ePosicion(){
  vec3 p=eMinimo+mix(vec3(eLeer(eTramo.x).xyz),vec3(eLeer(eTramo.y).xyz),eTramo.z)/65535.*eLado;
  ${parte===PIE?'p.z=ePie.x+(p.z-ePie.x)*eFactores.x;':''}
  ${parte===SOMBRERO?'p.xy=ePie.zw+(p.xy-ePie.zw)*eFactores.y;p.z+=ePie.y;':''}
  ${parte===VELO?'float u=clamp((eVelo.x-p.z)/eVelo.y/.4,0.,1.);float f=mix(eFactores.y,eFactores.z,u*u*(3.-2.*u));p.xy=ePie.zw+(p.xy-ePie.zw)*f;p.z+=ePie.y;':''}
  return p;
 }
`;
function conForma(material,uniforms,parte,{tejido=false}={}){
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=(tejido?'varying vec3 eTejido;\n':'')+CABECERA(parte)+shader.vertexShader
   .replace('#include <beginnormal_vertex>','vec3 objectNormal=eNormal();')
   .replace('#include <begin_vertex>','vec3 transformed=ePosicion();'+(tejido?'eTejido=transformed;':''));
   
  if(tejido){
   shader.fragmentShader=`varying vec3 eTejido;
    float eHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    float eRuido(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(mix(eHash(i),eHash(i+vec3(1,0,0)),f.x),mix(eHash(i+vec3(0,1,0)),eHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(eHash(i+vec3(0,0,1)),eHash(i+vec3(1,0,1)),f.x),mix(eHash(i+vec3(0,1,1)),eHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     float ePoro=eRuido(eTejido*${parte===PIE?'155.':'210.'})*${parte===PIE?'.00085':'.00024'}+eRuido(eTejido*310.)*.00010;
     vec3 eDx=dFdx(-vViewPosition),eDy=dFdy(-vViewPosition),eR1=cross(eDy,normal),eR2=cross(normal,eDx);float eDet=dot(eDx,eR1);
     normal=normalize(abs(eDet)*normal-sign(eDet)*(dFdx(ePoro)*eR1+dFdy(ePoro)*eR2));`);
   if(parte===SOMBRERO)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=.7+.5*eRuido(eTejido*45.);');
  }
 };
 material.customProgramCacheKey=()=>'velo-conjunto-'+parte+(tejido?'-t':'');return material;
}

 
function azar(semilla){let s=semilla>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const RUIDO=`float cHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float cRuido(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(cHash(i),cHash(i+vec3(1,0,0)),f.x),mix(cHash(i+vec3(0,1,0)),cHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(cHash(i+vec3(0,0,1)),cHash(i+vec3(1,0,1)),f.x),mix(cHash(i+vec3(0,1,1)),cHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float cMicelio(vec3 p){float a=cRuido(p*5.)*.6+cRuido(p*13.)*.28+cRuido(p*31.)*.12;return smoothstep(.38,.62,a);}
`;
 
function materialCultivo(color,{micelio=null,grano=0,...opciones}={}){
 const m=new THREE.MeshStandardMaterial({color,roughness:.95,metalness:0,...opciones});
 m.onBeforeCompile=shader=>{
  if(micelio)shader.uniforms.cVe=micelio;
  shader.vertexShader='varying vec3 cLugar;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
    cLugar=(instanceMatrix*vec4(transformed,1.)).xyz;
   #else
    cLugar=(modelMatrix*vec4(transformed,1.)).xyz;
   #endif`);
  shader.fragmentShader=(micelio?'uniform float cVe;\n':'')+'varying vec3 cLugar;\n'+RUIDO+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   ${grano?`diffuseColor.rgb*=${(1-grano/2).toFixed(2)}+${grano.toFixed(2)}*cRuido(cLugar*vec3(60.,60.,110.))+.25*(cRuido(cLugar*19.)-.5);`:''}
   ${micelio?'float cM=cMicelio(cLugar)*cVe;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.78,.72)*(.86+.2*cRuido(cLugar*90.)),cM*.82);':''}`);
 };
 m.customProgramCacheKey=()=>'cultivo-'+(micelio?'m':'')+grano;return m;
}

export async function crearEscena({stage,prestados,avance}){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x040506,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.localClippingEnabled=true;stage.append(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.05,60);camera.up.set(0,0,1);
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=.6;orbit.maxDistance=22;
 scene.add(new THREE.AmbientLight(0xffffff,.62));
 const key=new THREE.DirectionalLight(0xfff9f0,1.2);key.position.set(-3,4,5);scene.add(key);
 const fill=new THREE.DirectionalLight(0xe2f1fa,.5);fill.position.set(4,-2,3);scene.add(fill);
 const modelo=await cargarModelo(prestados,avance),{manifest,geometry,cajas}=modelo;
 const conjunto=new THREE.Group(),cultivo=new THREE.Group(),setas=new THREE.Group();conjunto.add(cultivo,setas);scene.add(conjunto);
 const escenaId=new THREE.Scene(),veMicelio={value:1};
 const capas={suelo:true,sustrato:true,micelio:true,partes:[true,true,true,true],setas:true};
 let modo='surface',planos=[],medidas=null,ejemplares=[],piezas=[],elegido=null,sucio=true,firmaCultivo='',firmaSetas='';
 const caja=new THREE.Box3();

  
 let lugares=[];
 const altura=(x,y)=>{let h=.02*Math.sin(x*5.1+1.3)*Math.sin(y*6.3)+.012*Math.sin(x*13+y*9);for(const l of lugares){const d=Math.hypot(x-l[0],y-l[1]);h+=.045*l[2]*Math.exp(-((d-.17*l[2])**2)/.008);}return h;};
 function vaciar(grupo){for(const o of [...grupo.children]){grupo.remove(o);o.geometry?.dispose();for(const m of [o.material].flat())m?.dispose();o.dispose?.();}}
 function armarCultivo(m){
  vaciar(cultivo);const rnd=azar(724),L=m.largo*CM,W=m.ancho*CM,H=m.alturaSustrato*CM,S=m.espesorSuelo*CM,z0=-(H+S),color=new THREE.Color(),pieza=new THREE.Object3D();
  medidas={L,W,H,S,z0};
  const agregar=(malla,capa)=>{malla.userData.capa=capa;cultivo.add(malla);return malla;};
  const caja=(l,w,h,z,material,capa)=>{const o=agregar(new THREE.Mesh(new THREE.BoxGeometry(l,w,h),material),capa);o.position.z=z;return o;};
  const lateral=()=>{const t=rnd()*(L+W)*2;return t<L?[t-L/2,-W/2,0,-1]:t<L+W?[L/2,t-L-W/2,1,0]:t<L*2+W?[t-L-W-L/2,W/2,0,1]:[-L/2,t-L*2-W-W/2,-1,0];};
   
  caja(L-.03,W-.03,H-.01,z0+H/2,materialCultivo(0x8a6a43,{micelio:veMicelio,grano:.5}),'sustrato');
  const areaLados=(L+W)*2*H,cuantas=Math.min(16000,Math.round(areaLados*2600)+(S?0:Math.round(L*W*2600)));
  const astillas=agregar(new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),materialCultivo(0xffffff,{micelio:veMicelio}),cuantas),'sustrato');
  const tonos=[0x9b7a4e,0xb08d5c,0x7d5f3b,0xc0a071,0x8f7046];
  for(let i=0;i<cuantas;i++){
   if(!S&&i>=Math.round(areaLados*2600)){const x=(rnd()-.5)*L,y=(rnd()-.5)*W;pieza.position.set(x,y,altura(x,y)-.01);}
   else{const [x,y,nx,ny]=lateral();pieza.position.set(x-nx*.012*rnd(),y-ny*.012*rnd(),z0+rnd()*H);}
   pieza.rotation.set(rnd()*6.3,rnd()*6.3,rnd()*6.3);const largo=.018+.05*rnd()**2;pieza.scale.set(largo,.006+.012*rnd(),.004+.006*rnd());pieza.updateMatrix();astillas.setMatrixAt(i,pieza.matrix);astillas.setColorAt(i,color.setHex(tonos[Math.floor(rnd()*5)]).multiplyScalar(.75+.4*rnd()));
  }
  if(S){
   caja(L-.03,W-.03,S-.03,z0+H+S/2-.015,materialCultivo(0x2c211a,{grano:.7}),'suelo');
   const cara=new THREE.PlaneGeometry(L-.03,W-.03,72,58),p=cara.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,altura(p.getX(i),p.getY(i))-.02);cara.computeVertexNormals();
   agregar(new THREE.Mesh(cara,materialCultivo(0x2c211a,{grano:.7})),'suelo');
   const arriba=Math.min(13000,Math.round(L*W*2400)),lados=Math.min(5000,Math.round((L+W)*2*S*2400));
   const granos=agregar(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),materialCultivo(0xffffff,{flatShading:true}),arriba+lados),'suelo');
   const tierra=[0x33271e,0x46362a,0x241b15,0x54422f,0x3c2f27];
   for(let i=0;i<arriba+lados;i++){
    const r=.007+.026*rnd()**3;
    if(i<arriba){const x=(rnd()-.5)*(L-.01),y=(rnd()-.5)*(W-.01);pieza.position.set(x,y,altura(x,y)-.02+r*.4);}
    else{const [x,y,nx,ny]=lateral();pieza.position.set(x-nx*.014,y-ny*.014,z0+H+rnd()*(S-.01));}
    pieza.rotation.set(rnd()*6.3,rnd()*6.3,rnd()*6.3);pieza.scale.set(r*(.7+.6*rnd()),r*(.7+.6*rnd()),r*(.6+.5*rnd()));pieza.updateMatrix();granos.setMatrixAt(i,pieza.matrix);granos.setColorAt(i,color.setHex(tierra[Math.floor(rnd()*5)]).multiplyScalar(.7+.7*rnd()));
   }
  }
  for(const o of cultivo.children)o.frustumCulled=false;
  tapas.forEach(t=>t.geometry.setDrawRange(0,0));
 }
  
 const tapas=['sustrato','suelo'].map(capa=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(24),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(24),3));g.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7]);
  const o=new THREE.Mesh(g,capa==='sustrato'?materialCultivo(0x8a6a43,{micelio:veMicelio,grano:.5,side:THREE.DoubleSide}):materialCultivo(0x2c211a,{grano:.7,side:THREE.DoubleSide}));o.frustumCulled=false;o.visible=false;o.userData.capa=capa;scene.add(o);return o;});
 function poligono(plano,z1,z2){
  if(!medidas||z2-z1<.001)return [];const {L,W}=medidas,x=L/2-.012,y=W/2-.012,v=[[-x,-y,z1],[x,-y,z1],[x,y,z1],[-x,y,z1],[-x,-y,z2],[x,-y,z2],[x,y,z2],[-x,y,z2]].map(a=>new THREE.Vector3(...a)),pts=[];
  for(const [i,j] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]){const a=plano.distanceToPoint(v[i]),b=plano.distanceToPoint(v[j]);if((a<0)!==(b<0))pts.push(v[i].clone().lerp(v[j],a/(a-b)));}
  if(pts.length<3)return [];
  const c=pts.reduce((s,p)=>s.add(p),new THREE.Vector3()).divideScalar(pts.length),u=pts[0].clone().sub(c).normalize(),w=plano.normal.clone().cross(u);
  return pts.sort((a,b)=>Math.atan2(a.clone().sub(c).dot(w),a.clone().sub(c).dot(u))-Math.atan2(b.clone().sub(c).dot(w),b.clone().sub(c).dot(u)));
 }
 const nivel=()=>medidas?{sustrato:[medidas.z0,medidas.z0+medidas.H],suelo:[medidas.z0+medidas.H,-.012]}:{};
 function actualizarTapas(){
  for(const t of tapas){const p=planos.length?poligono(planos[0],...nivel()[t.userData.capa]):[],pos=t.geometry.attributes.position,nor=t.geometry.attributes.normal,n=planos[0]?.normal;
   p.slice(0,8).forEach((v,i)=>{pos.setXYZ(i,v.x,v.y,v.z);nor.setXYZ(i,-n.x,-n.y,-n.z);});pos.needsUpdate=nor.needsUpdate=true;t.geometry.setDrawRange(0,Math.max(0,p.length-2)*3);t.userData.hay=p.length>2;}
 }
 const luz=new THREE.Color();
 function crearPieza(i){
  const uniforms={eEstados:{value:modelo.textura},eMinimo:{value:modelo.minimo},eLado:{value:modelo.lado},eTramo:{value:new THREE.Vector3()},eFactores:{value:new THREE.Vector4(1,1,1,1)},ePie:{value:new THREE.Vector4()},eVelo:{value:new THREE.Vector4(0,1,0,0)}};
  const de=f=>[0,1,2,3].map(p=>conForma(f(p),uniforms,p));
  const superficie=[0,1,2,3].map(p=>conForma(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,roughness:p===SOMBRERO?.37:.76,metalness:0}),uniforms,p,{tejido:true}));
  const malla=de(()=>new THREE.MeshBasicMaterial({color:0x6c7d82,wireframe:true,transparent:true,opacity:.08,depthWrite:false}));
  const marca=de(()=>new THREE.MeshBasicMaterial({color:0xd4fe00,wireframe:true,transparent:true,opacity:.05,depthWrite:false}));
  const id=de(()=>new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB((i+1)*20/255,0,0,THREE.LinearSRGBColorSpace),side:THREE.DoubleSide,toneMapped:false}));
  const grupo=new THREE.Group(),mallas=[superficie,malla,marca].map((m,k)=>{const o=new THREE.Mesh(geometry,m);o.frustumCulled=false;o.renderOrder=k*5;grupo.add(o);return o;});
  const toque=new THREE.Mesh(geometry,id);toque.frustumCulled=false;toque.matrixAutoUpdate=false;escenaId.add(toque);setas.add(grupo);
  return {uniforms,grupo,mallas,toque,materiales:[superficie,malla,marca,id],growth:-1};
 }
 function ubicarSetas(){
   
  const final=modelo.muestras.at(-1).width/20,radios=ejemplares.map(e=>final*e.respuesta.velo*e.respuesta.escala),p=ejemplares.length&&medidas?disponer(radios,medidas.L/CM,medidas.W/CM):[];
  lugares=p.map(([x,y],i)=>[x*CM,y*CM,ejemplares[i].respuesta.escala]);
 }
 function setEjemplares(lista,cultivoCm){
  const claveC=JSON.stringify(cultivoCm),claveS=JSON.stringify(lista.map(e=>[e.numero,e.respuesta]));if(claveC===firmaCultivo&&claveS===firmaSetas)return;
  ejemplares=lista.slice(0,MAX_MODELADOS);while(piezas.length<ejemplares.length)piezas.push(crearPieza(piezas.length));
  const antes=JSON.stringify(lugares);medidas={L:cultivoCm.largo*CM,W:cultivoCm.ancho*CM};ubicarSetas();
  if(claveC!==firmaCultivo||antes!==JSON.stringify(lugares))armarCultivo(cultivoCm);else medidas=medidasDe(cultivoCm);
  firmaCultivo=claveC;firmaSetas=claveS;
  piezas.forEach((p,i)=>{const e=ejemplares[i];p.growth=-1;if(!e)return;const [x,y]=lugares[i];p.grupo.position.set(x,y,-HUNDIDO*e.respuesta.escala);p.grupo.rotation.z=i*2.399;p.grupo.scale.setScalar(e.respuesta.escala);p.grupo.updateMatrixWorld(true);p.toque.matrix.copy(p.grupo.matrixWorld);p.toque.matrixWorldNeedsUpdate=true;});
  if(elegido!==null&&elegido>=ejemplares.length)elegido=null;
  aplicarPlanos();ver();sucio=true;
 }
 const medidasDe=m=>({L:m.largo*CM,W:m.ancho*CM,H:m.alturaSustrato*CM,S:m.espesorSuelo*CM,z0:-(m.alturaSustrato+m.espesorSuelo)*CM});
 function setDesarrollo(growths){
  const claves=manifest.keys;
  ejemplares.forEach((e,i)=>{
   const g=growths[i],p=piezas[i],u=p.uniforms;if(p.growth===g)return;p.growth=g;
   let k=0;while(k<claves.length-2&&claves[k+1]<g)k++;const t=Math.max(0,Math.min(1,(g-claves[k])/(claves[k+1]-claves[k])));u.eTramo.value.set(k,k+1,t);
   const c=(parte,j)=>cajas[k][parte][j]+(cajas[k+1][parte][j]-cajas[k][parte][j])*t,visible=visibleOpacity('pie',g)>=.01,r=visible?respuestaEn(g,e.respuesta):{pie:1,sombrero:1,velo:1};
   u.eFactores.value.set(r.pie,r.sombrero,r.velo,1);u.ePie.value.set(c(PIE,4),(c(PIE,5)-c(PIE,4))*(r.pie-1),(c(SOMBRERO,0)+c(SOMBRERO,1))/2,(c(SOMBRERO,2)+c(SOMBRERO,3))/2);u.eVelo.value.set(c(VELO,5),(c(VELO,5)-c(VELO,4))||1,0,0);
   sucio=true;
  });
  if(sucio)ver();
 }
  
 function ver(){
  piezas.forEach((p,i)=>{
   const activo=i<ejemplares.length&&capas.setas;p.grupo.visible=activo;p.toque.visible=activo;
   const [cara,malla,marca]=p.mallas;cara.visible=modo==='surface';malla.visible=modo==='wireframe'&&elegido!==i;marca.visible=elegido===i;
   for(const lista of p.materiales)lista.forEach((m,parte)=>{const o=capas.partes[parte]?visibleOpacity(manifest.parts[parte],Math.max(0,p.growth)):0;m.visible=o>.001;if(lista===p.materiales[0])m.opacity=o;});
  });
  veMicelio.value=capas.micelio?1:0;
  for(const o of cultivo.children){o.visible=capas[o.userData.capa];o.material.wireframe=modo==='wireframe';}
  for(const t of tapas)t.visible=!!(planos.length&&t.userData.hay&&capas[t.userData.capa]&&modo==='surface');
  sucio=true;
 }
 function aplicarPlanos(){
  const todos=[...cultivo.children.map(o=>o.material),...piezas.flatMap(p=>p.materiales.flat())];
  for(const m of todos)if((m.clippingPlanes?.length||0)!==planos.length||m.clippingPlanes?.[0]!==planos[0]){m.clippingPlanes=planos;m.needsUpdate=true;}
  actualizarTapas();
 }
 function setPlano(plano){planos=plano?[plano]:[];aplicarPlanos();ver();}
 const limites=(growthFinal=false)=>{
  caja.makeEmpty();if(medidas)caja.set(new THREE.Vector3(-medidas.L/2,-medidas.W/2,medidas.z0),new THREE.Vector3(medidas.L/2,medidas.W/2,0));
  ejemplares.forEach((e,i)=>{
   const p=piezas[i],u=p.uniforms.eTramo.value,g=growthFinal?1:Math.max(0,p.growth),s=e.respuesta.escala,[x,y]=lugares[i];
   const de=j=>growthFinal?cajas.at(-1)[j]:cajas[u.x][j].map((v,n)=>v+(cajas[u.y][j][n]-v)*u.z),r=respuestaEn(g,e.respuesta),pie=de(PIE);
   const alto=visibleOpacity('pie',g)<.01?de(VOLVA)[5]:Math.max(de(VOLVA)[5],pie[5]+(pie[5]-pie[4])*(r.pie-1)),radio=visibleOpacity('pie',g)<.01?.19:Math.max(.19,(de(VELO)[1]-de(VELO)[0])/2*r.velo);
   caja.expandByPoint(new THREE.Vector3(x-radio*s,y-radio*s,0));caja.expandByPoint(new THREE.Vector3(x+radio*s,y+radio*s,(alto-HUNDIDO)*s));
  });
  return caja;
 };
  
 function direccion(alto=1.7){
  let mejor=1.07,separa=-1;
  for(const base of [Math.PI/4,3*Math.PI/4])for(let d=-.35;d<=.36;d+=.05){const a=base+d,x=lugares.map(l=>-l[0]*Math.sin(a)+l[1]*Math.cos(a)).sort((p,q)=>p-q),m=x.length>1?Math.min(...x.slice(1).map((v,i)=>v-x[i])):0;if(m>separa+1e-6){separa=m;mejor=a;}}
  return [4.565*Math.cos(mejor),4.565*Math.sin(mejor),alto];
 }
  
 const ARRIBA=128,ABAJO=84,embebido=window.parent!==window;
 function encuadre(cam,b,margen=1.04,hacia=direccion(),alto=1){
   
  const c=b.getCenter(new THREE.Vector3()),dir=new THREE.Vector3(...hacia).normalize(),adelante=dir.clone().negate(),lado=adelante.clone().cross(new THREE.Vector3(0,0,1)).normalize(),arriba=lado.clone().cross(adelante),t=Math.tan(cam.fov*Math.PI/360),tv=t*alto,th=t*cam.aspect;let d=0;
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=new THREE.Vector3(x,y,z).sub(c),f=v.dot(dir);d=Math.max(d,f+Math.abs(v.dot(lado))/th,f+Math.abs(v.dot(arriba))/tv);}
  return {centro:c,posicion:c.clone().addScaledVector(dir,d*margen)};
 }
 function encuadrar({final=false}={}){const h=stage.clientHeight||1,{centro,posicion}=encuadre(camera,limites(final),1.05,direccion(),embebido?Math.max(.4,(h-ARRIBA-ABAJO)/h):.9);orbit.target.copy(centro);camera.position.copy(posicion);orbit.update();sucio=true;}
 function redimensionar(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;
   
  if(embebido)camera.setViewOffset(w,h,0,-(ARRIBA-ABAJO)/2,w,h);camera.updateProjectionMatrix();sucio=true;
 }
 new ResizeObserver(redimensionar).observe(stage);redimensionar();
  
 const LADO=9,blanco=new THREE.WebGLRenderTarget(LADO,LADO,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),leidos=new Uint8Array(LADO*LADO*4);
 function setaEn(clientX,clientY){
  const r=renderer.domElement.getBoundingClientRect(),cam=camera.clone(),offset=camera.view?.enabled?camera.view.offsetY:0;
  cam.setViewOffset(r.width,r.height,clientX-r.left-(LADO>>1),clientY-r.top+offset-(LADO>>1),LADO,LADO);cam.updateProjectionMatrix();
  const color=renderer.getClearColor(new THREE.Color()),alfa=renderer.getClearAlpha();renderer.setRenderTarget(blanco);renderer.setClearColor(0,0);renderer.clear();renderer.render(escenaId,cam);renderer.readRenderTargetPixels(blanco,0,0,LADO,LADO,leidos);renderer.setRenderTarget(null);renderer.setClearColor(color,alfa);
  let mejor=null,cerca=Infinity;for(let y=0;y<LADO;y++)for(let x=0;x<LADO;x++){const v=leidos[(y*LADO+x)*4],d=Math.hypot(x-(LADO>>1),y-(LADO>>1));if(v&&d<cerca){cerca=d;mejor=Math.round(v/20)-1;}}
  return mejor;
 }
  
 function capturar(ancho=768,alto=260){
  const antes={modo,capas:{...capas,partes:[...capas.partes]},planos,elegido},tam=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio(),otros=scene.children.filter(o=>o!==conjunto&&!o.isLight).map(o=>[o,o.visible]);
  const cam=new THREE.PerspectiveCamera(34,ancho/alto,.05,60);cam.up.set(0,0,1);const {centro,posicion}=encuadre(cam,limites(true).clone(),1.02,direccion(1.1));cam.position.copy(posicion);cam.lookAt(centro);
  modo='surface';Object.assign(capas,{suelo:true,sustrato:true,micelio:true,setas:true,partes:[true,true,true,true]});elegido=null;renderer.localClippingEnabled=false;otros.forEach(([o])=>o.visible=false);ver();
  renderer.setPixelRatio(1);renderer.setSize(ancho,alto,false);renderer.render(scene,cam);const image=renderer.domElement.toDataURL('image/png');
  modo=antes.modo;Object.assign(capas,antes.capas);elegido=antes.elegido;renderer.localClippingEnabled=true;otros.forEach(([o,v])=>o.visible=v);renderer.setPixelRatio(ratio);renderer.setSize(tam.x,tam.y,false);ver();
  return image;
 }
 let previa='';
 function dibujar(forzar=false){
  orbit.update();const vista=camera.matrixWorld.elements.join()+camera.projectionMatrix.elements.join();
  if(!forzar&&!sucio&&vista===previa)return false;previa=vista;sucio=false;renderer.render(scene,camera);return true;
 }
 return {scene,camera,orbit,renderer,manifest,muestras:modelo.muestras,capas,setEjemplares,setDesarrollo,setPlano,ver,limites,encuadrar,setaEn,capturar,dibujar,redibujar(){sucio=true;},
  setModo(m){modo=m;ver();},get modo(){return modo;},elegir(i){elegido=i;ver();},get elegido(){return elegido;},get lugares(){return lugares;},get medidas(){return medidas;},get cuantas(){return ejemplares.length;},poligonos:()=>planos.length?Object.entries(nivel()).map(([capa,z])=>[capa,poligono(planos[0],...z)]):[]};
}
