export function mountMainMenu({trigger, navigate, light=false, beforeOpen=()=>{}, available=()=>true, currentView=()=>null}) {
  const css=document.createElement('link');css.rel='stylesheet';css.href='/espora-prototype/espora/main-menu.css';document.head.append(css);
  const dialog=document.createElement('dialog');dialog.className='espora-main-menu';dialog.id='espora-main-menu';dialog.dataset.theme=light?'light':'dark';dialog.setAttribute('aria-label','Menú principal de Espora');
  dialog.innerHTML=`<img class="main-menu-logo" src="/espora-prototype/espora/assets/menu-wordmark.svg" alt="Espora" width="403.12" height="92.14"><div class="main-menu-bottom"><nav class="main-menu-views" aria-label="Vistas del proyecto"><button data-view="map">Mapa de nodos</button><button data-view="micelio">Visualizador de micelio</button><button data-view="setas">Sustrato y setas</button><button data-view="report">Reporte</button></nav><div class="main-menu-actions"><button data-back autofocus>Volver</button><nav aria-label="Proyectos"><button data-view="projects">Selector de proyectos</button><button data-view="new">Nuevo proyecto</button></nav></div></div>`;
  document.body.append(dialog);
  trigger.removeAttribute('data-action');trigger.removeAttribute('data-return');trigger.setAttribute('aria-label','Abrir menú principal de Espora');trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',dialog.id);trigger.setAttribute('aria-expanded','false');
  let decoration=null, generation=0;
  async function showSplats(){
    const current=++generation;
    try{
      const {mountOpening}=await import('/espora-prototype/espora/opening.js');
      if(!dialog.open||current!==generation)return;
      const layer=document.createElement('div');layer.className='main-menu-splats';layer.setAttribute('aria-hidden','true');layer.innerHTML='<canvas></canvas>';dialog.prepend(layer);
      decoration=mountOpening(layer,{decorative:true,pointerRoot:dialog});
    }catch(error){console.warn('Fondo del menú:',error);}
  }
  function clearSplats(){generation++;decoration?.dispose();decoration=null;}
  function close(){if(dialog.open)dialog.close();}
  trigger.onclick=e=>{e.preventDefault();beforeOpen();const current=currentView();for(const b of dialog.querySelectorAll('[data-view]')){const isCurrent=b.dataset.view===current;b.disabled=isCurrent||!available(b.dataset.view);if(isCurrent)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}dialog.showModal();showSplats();trigger.setAttribute('aria-expanded','true');};
  dialog.addEventListener('close',()=>{clearSplats();trigger.setAttribute('aria-expanded','false');trigger.focus({preventScroll:true});});
  dialog.querySelector('[data-back]').onclick=close;
  dialog.addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b&&!b.disabled){const view=b.dataset.view;close();navigate(view);}});
  return {close};
}
