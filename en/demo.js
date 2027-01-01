 
 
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
 if(!abierto('new')){cerrar(document.querySelector('#workspace-menu [data-project=new]'),'not in this demo');cerrar(document.querySelector('#espora-main-menu [data-view=new]'),'not in this demo');}
 if(!abierto('velo'))cerrar(document.querySelector('#workspace-menu [data-project=velo]'),'preview only');

 EsporaGuia.montar({hayVelo:abierto('velo')});
}
})();
