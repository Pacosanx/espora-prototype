 
 
 
import {viajarCamara} from './viaje-camara.js';

const GIRO=Math.PI/18,PASO=1.25;

 
export function acercar(distancia,sentido,{min=0,max=Infinity}={}){return Math.max(min,Math.min(max,distancia*(sentido>0?1/PASO:PASO)));}
export function limitarPolar(actual,delta,{min=0,max=Math.PI}={}){const borde=.02;return Math.max(min+borde,Math.min(max-borde,actual+delta))-actual;}

export function instalarCamaraVisor({camera,orbit,canvas,encuadrar,nombre='Vista 3D',doc=canvas.ownerDocument}){
 const barra=doc.createElement('div');barra.className='espora-camara';barra.setAttribute('role','group');barra.setAttribute('aria-label','Cámara');
 barra.innerHTML='<button type="button" data-camara="alejar" aria-label="Alejar" title="Alejar (−)">−</button><button type="button" data-camara="acercar" aria-label="Acercar" title="Acercar (+)">+</button><button type="button" data-camara="encuadrar" title="Volver al encuadre (0)">Encuadrar</button>';
 const mira=doc.createElement('div');mira.className='espora-camara-mira';mira.hidden=true;mira.setAttribute('aria-hidden','true');
 const ayuda=doc.createElement('p');ayuda.className='espora-camara-ayuda';ayuda.id='espora-camara-ayuda';ayuda.hidden=true;ayuda.textContent='Flechas: girar. Shift y flechas: desplazar. Más y menos: acercar. Cero: encuadrar. Enter: tocar el centro.';
 doc.body.append(barra,mira,ayuda);
 canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-label',nombre);canvas.setAttribute('aria-describedby',ayuda.id);
 const viajar=mover=>viajarCamara(camera,orbit,mover);
 const rel=()=>camera.position.clone().sub(orbit.target);
 const zoom=sentido=>viajar(()=>{const v=rel();camera.position.copy(orbit.target).add(v.setLength(acercar(v.length(),sentido,{min:orbit.minDistance,max:orbit.maxDistance})));orbit.update();});
 const girar=(h,v)=>viajar(()=>{const r=rel(),up=camera.up.clone().normalize();
  if(h)r.applyAxisAngle(up,h);
  if(v){const eje=r.clone().cross(up);if(eje.lengthSq()<1e-8)eje.set(1,0,0).applyQuaternion(camera.quaternion).negate();eje.normalize();
   const polar=r.angleTo(up),d=limitarPolar(polar,v,{min:orbit.minPolarAngle,max:orbit.maxPolarAngle});r.applyAxisAngle(eje,-d);}
  camera.position.copy(orbit.target).add(r);orbit.update();});
 const desplazar=(x,y)=>viajar(()=>{const v=rel(),paso=v.length()*.08,m=v.clone().set(x*paso,y*paso,0).applyQuaternion(camera.quaternion);camera.position.add(m);orbit.target.add(m);orbit.update();});
 const inicio=()=>viajar(encuadrar);
 const tocar=()=>{const r=canvas.getBoundingClientRect(),datos={clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,isPrimary:true,pointerId:1,bubbles:true};
  const libre=orbit.enabled;orbit.enabled=false;for(const [tipo,buttons] of [['pointermove',0],['pointerdown',1],['pointerup',0]])canvas.dispatchEvent(new PointerEvent(tipo,{...datos,buttons}));
  canvas.dispatchEvent(new MouseEvent('click',datos));if(libre)orbit.enabled=true;};
 barra.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.camara;if(a==='acercar')zoom(1);else if(a==='alejar')zoom(-1);else if(a==='encuadrar')inicio();});
 canvas.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const f={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(f){if(e.shiftKey)desplazar(f[0],f[1]);else girar(f[0]*GIRO,-f[1]*GIRO);}
  else if(e.key==='+'||e.key==='=')zoom(1);else if(e.key==='-')zoom(-1);else if(e.key==='0')inicio();else if(e.key==='Enter')tocar();else return;
  e.preventDefault();e.stopPropagation();
 });
 const ubicarMira=()=>{const r=canvas.getBoundingClientRect();mira.style.left=r.left+r.width/2+'px';mira.style.top=r.top+r.height/2+'px';};
 canvas.addEventListener('focus',()=>{if(canvas.matches(':focus-visible')){ubicarMira();mira.hidden=false;}});
 canvas.addEventListener('blur',()=>{mira.hidden=true;});canvas.addEventListener('pointerdown',e=>{if(e.isTrusted)mira.hidden=true;});
 doc.defaultView.addEventListener('resize',ubicarMira);
  
 doc.addEventListener('click',e=>{if(e.detail===0&&e.target.closest?.('[data-pide-punto],button.sector')?.getAttribute('aria-pressed')==='true'){canvas.focus({focusVisible:true});}});
 return {barra,zoom,girar,desplazar,encuadrar:inicio,tocar};
}
