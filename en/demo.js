 
 
(()=>{
const ABIERTOS=['demo','velo'];
const CODIGOS={demo:'PO-W-2024',velo:'VN-07'};
const abierto=p=>ABIERTOS.includes(p);
const proyectoDe=vista=>/^new(-|$)/.test(vista)?'new':/^velo(-|$)/.test(vista)?'velo':'demo';
window.EsporaDemo={abierto,
 permite:vista=>abierto(proyectoDe(vista)),
 ruta:hash=>abierto(proyectoDe(hash))?hash:'projects',
 codigoAbierto:codigo=>Object.keys(CODIGOS).some(p=>CODIGOS[p]===codigo&&abierto(p)),
 entorno};
function cerrar(boton,nota){if(!boton)return;boton.disabled=true;const s=document.createElement('small');s.className='demo-note';s.textContent=nota;boton.append(s);}

addEventListener('DOMContentLoaded',()=>{
 if(document.getElementById('open-project'))biblioteca();
});

function biblioteca(){
 if(!abierto('new'))cerrar(document.getElementById('new-project'),'not in this demo');
 const boton=document.getElementById('open-project'),titulo=document.getElementById('project-title'),panel=document.getElementById('inspector');
 function actualizar(){const libre=EsporaDemo.codigoAbierto(window.EsporaLibrary?.selected()?.code);
  if(boton.disabled!==!libre)boton.disabled=!libre;
  const texto=libre?'Open project':'Preview only';if(boton.textContent!==texto)boton.textContent=texto;}
 new MutationObserver(actualizar).observe(panel,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(actualizar).observe(titulo,{childList:true,characterData:true,subtree:true});
 actualizar();
  
 if(parent!==window)new MutationObserver(()=>parent.document.dispatchEvent(new CustomEvent('demo:vista',{detail:document.body.dataset.view}))).observe(document.body,{attributes:true,attributeFilter:['data-view']});
}

 
function entorno(){
 const W=window.EsporaWorkspace,cosecha=W.getState().time;
 if(!abierto('new')){cerrar(document.querySelector('#workspace-menu [data-project=new]'),'not in this demo');cerrar(document.querySelector('#espora-main-menu [data-view=new]'),'not in this demo');}
 if(!abierto('velo'))cerrar(document.querySelector('#workspace-menu [data-project=velo]'),'preview only');

 const mapa=()=>[...document.querySelectorAll('iframe')].find(f=>f.src.includes('/espora-prototype/mapa-nodos/')&&!f.hidden);
 const enfocar=nodeId=>mapa()?.contentWindow.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId}},location.origin);
 const ir=vista=>{if(W.getState().screen!==vista)W.navigate(vista);};
 const PASOS=[
  {vista:'map',nodo:'petri',titulo:'Move through time',texto:'Each node is one step of the same cultivation, linked from the dish to the mushrooms. Drag the handle on the timeline, or press play, and they all change together.'},
  {vista:'micelio',titulo:'Look inside the dish',texto:'This is the mycelium at the moment you chose. Drag to orbit and scroll to zoom. The Layers tab shows or hides each part.'},
  {vista:'setas',titulo:'See the mushrooms in 3D',texto:'By day 56 they are ready to harvest. Orbit the bag, then click a mushroom to select it.'},
  {vista:'map',nodo:'nutrients',titulo:'Change a value',texto:'Raise the Dextrose in Nutrients 1. Its C:N ratio and the composition percentages are recalculated as you go.'+(abierto('velo')?' There is a second project to explore, Bridal veil: open the project menu at the top and choose Recent.':'')},
 ];
 const CLAVE='espora-demo-guide';
 const leer=()=>{try{return localStorage.getItem(CLAVE);}catch{return null;}},guardar=()=>{try{localStorage.setItem(CLAVE,'done');}catch{}};
 let paso=-1,activa=leer()!=='done'&&/^(|#opening|#projects)$/.test(location.hash),bienvenida=activa,vista='garden';
 const tarjeta=document.createElement('section');tarjeta.id='demo-guide';tarjeta.hidden=true;tarjeta.setAttribute('aria-label','Guide');
 tarjeta.innerHTML='<p class="demo-step"></p><h2></h2><p class="demo-text" aria-live="polite"></p><div class="demo-actions"><button type="button" data-guide="skip"></button><span></span><button type="button" data-guide="back">Back</button><button type="button" data-guide="next" class="primary"></button></div>';
 document.body.append(tarjeta);
 const q=s=>tarjeta.querySelector(s);
 const reabrir=document.createElement('button');reabrir.type='button';reabrir.id='demo-guide-open';reabrir.textContent='Guide';
 document.querySelector('.app-header .close').before(reabrir);
 function pintar(){
  const {screen,project}=W.getState(),entrando=document.body.classList.contains('is-opening'),enBiblioteca=screen==='projects';
  reabrir.hidden=enBiblioteca||project!=='demo';
  if(activa&&!enBiblioteca&&project==='demo'&&paso<0){paso=0;bienvenida=false;}
  const saludo=enBiblioteca&&bienvenida&&vista==='garden';
  tarjeta.hidden=!activa||entrando||!(saludo||(!enBiblioteca&&project==='demo'));
  if(tarjeta.hidden)return;
  tarjeta.dataset.lado=screen==='projects'||screen==='map'?'derecha':'izquierda';
  const p=saludo?{titulo:'Welcome to Espora',texto:'A tool to plan and simulate mushroom cultivation. The best place to start is a complete project, followed from the Petri dish to the harvest.'}:PASOS[paso];
  q('.demo-step').textContent=saludo?'Interactive prototype':`Step ${paso+1} of ${PASOS.length}`;q('h2').textContent=p.titulo;q('.demo-text').textContent=p.texto;
  q('[data-guide=skip]').textContent=saludo?'Look around':'Skip guide';q('[data-guide=skip]').hidden=!saludo&&paso===PASOS.length-1;
  q('[data-guide=back]').hidden=saludo||paso===0;q('[data-guide=next]').textContent=saludo?'Open project':paso===PASOS.length-1?'Done':'Next';
 }
 function mostrar(n){
  paso=n;activa=true;const p=PASOS[n];
   
  if(p.vista==='micelio'&&W.getState().time<cosecha*.1)W.setTime(cosecha*.17);
  if(p.vista==='setas'&&W.getState().time<cosecha)W.setTime(cosecha);
  ir(p.vista);if(p.nodo)enfocar(p.nodo);pintar();
 }
 function terminar(){activa=false;paso=-1;guardar();pintar();}
 tarjeta.addEventListener('click',e=>{
  const accion=e.target.closest('[data-guide]')?.dataset.guide;if(!accion)return;
  if(W.getState().screen==='projects'){bienvenida=false;if(accion==='next')mostrar(0);else pintar();return;}
  if(accion==='skip'||(accion==='next'&&paso===PASOS.length-1)){terminar();reabrir.focus({preventScroll:true});}
  else mostrar(paso+(accion==='next'?1:-1));
 });
 reabrir.onclick=()=>mostrar(0);
 new MutationObserver(pintar).observe(document.body,{attributes:true,attributeFilter:['data-screen','data-project','class']});
 document.addEventListener('demo:vista',e=>{vista=e.detail;pintar();});
 pintar();
}
})();
