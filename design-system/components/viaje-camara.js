 
 
 
 
const DURACION=320;
 
function curva(t){
 const x=u=>3*(1-u)*(1-u)*u*.2+3*(1-u)*u*u*.3+u*u*u,y=u=>3*(1-u)*(1-u)*u*.7+3*(1-u)*u*u*1+u*u*u;
 let a=0,b=1;for(let i=0;i<20;i++){const m=(a+b)/2;if(x(m)<t)a=m;else b=m;}return y((a+b)/2);
}

export function viajarCamara(camera,orbit,mover,{duracion=DURACION,win=globalThis}={}){
 const p0=camera.position.clone(),t0=orbit.target.clone();
 mover();
 const p1=camera.position.clone(),t1=orbit.target.clone();
 const reducido=win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(reducido||(p0.distanceToSquared(p1)<1e-10&&t0.distanceToSquared(t1)<1e-10))return;
 if(orbit.__viaje)orbit.__viaje();
 let vivo=true;const parar=()=>{vivo=false;orbit.removeEventListener?.('start',parar);if(orbit.__viaje===parar)orbit.__viaje=null;};
 orbit.__viaje=parar;orbit.addEventListener?.('start',parar);
 camera.position.copy(p0);orbit.target.copy(t0);orbit.update();
 const inicio=win.performance.now();
 const paso=ahora=>{
  if(!vivo)return;
  const u=Math.min(1,(ahora-inicio)/duracion),e=curva(u);
  camera.position.lerpVectors(p0,p1,e);orbit.target.lerpVectors(t0,t1,e);orbit.update();
  if(u<1)win.requestAnimationFrame(paso);else parar();
 };
 win.requestAnimationFrame(paso);
}
