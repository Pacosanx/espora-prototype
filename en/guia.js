 
 
 
window.EsporaGuia={montar({hayVelo}){
 const W=window.EsporaWorkspace,$=id=>document.getElementById(id),quieto=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cosecha=W.getState().time,dia=d=>cosecha*(d-.5)/55.5; 
 const espera=ms=>new Promise(r=>setTimeout(r,ms));

  
 const marco=()=>[...document.querySelectorAll('#node-map iframe')].find(f=>!f.hidden);
 const ventana=vista=>{const f=marco();return f?.src.includes(vista)&&f.contentDocument?.body?f:null;};
 const sePuedeVer=el=>!!el&&el.getClientRects().length>0;
 const enMarco=(f,sel,mas)=>{const el=[...f.contentDocument.querySelectorAll(sel)].find(sePuedeVer);return el?{el,f,...mas}:null;};
 const enfocar=id=>ventana('/espora-prototype/mapa-nodos/')?.contentWindow.postMessage({source:'espora-timeline',type:'focus-node',detail:{nodeId:id}},location.origin);
 const enMapa=()=>W.getState().screen==='map'&&document.body.classList.contains('collapsed')?ventana('/espora-prototype/mapa-nodos/'):null;
 function enNodo(nodo,sel,mas){
  const f=enMapa();if(!f)return null;const d=f.contentDocument,caja=d.querySelector(`article.node[data-id="${nodo}"]`);if(!caja)return null;
  const lejos=d.getElementById('world').classList.contains('simplified');
  return {f,nodo,nombre:caja.querySelector('.node-title').innerText.trim(),el:lejos?caja:caja.querySelector(sel),lejos,...mas};
 }
 const volverAlMapa=()=>{const f=ventana('/espora-prototype/micelio/')||ventana('/espora-prototype/sustrato/');return f&&enMarco(f,'.unified-view-navigation a',{rotulo:'Back to the map',sinSombra:true,orden:['derecha','abajo']});};
 const enBiblioteca=()=>{
  const f=ventana('/espora-prototype/jardin/');if(!f)return null;const w=f.contentWindow,abrir=w.document.getElementById('open-project');
  if(sePuedeVer(abrir)&&!abrir.disabled&&/^(PO-W-2024)$/.test(w.EsporaLibrary?.selected()?.code||''))return {el:abrir,f,rotulo:'Now open it',fase:1};
  const ficha=[...w.document.querySelectorAll('.tag.abierto,.project-row.abierto,.micelio-card.abierto')].find(e=>sePuedeVer(e)&&e.innerText.includes('PO-W-2024'));
  if(ficha)return {el:ficha.classList.contains('tag')?ficha.querySelector('button'):ficha,caja:ficha,f,rotulo:'Click here',fase:0};
  const loading=w.document.getElementById('loading');if(sePuedeVer(loading))return null;
  return enMarco(f,w.document.body.dataset.collection==='setas'?'#garden':'#setas',{rotulo:'Back to the garden',fase:0});
 };
 const enTiempo=(desde,hasta,meta,nombre)=>W.getState().project==='demo'&&W.getState().screen!=='projects'?{el:$('time'),tiempo:{desde,hasta,meta,nombre},rotulo:'Drag to '+nombre}:null;
 const enRango=(a,b)=>{const t=W.getState().time;return t>=a&&t<=b;};
 const dextrosa=()=>$('node-map-frame').contentDocument?.getElementById('nutrients-composition-1')?.value;
 const relacionCN=()=>$('node-map-frame').contentDocument?.querySelector('[data-id="nutrients"] [data-medium-reading="cn"]')?.innerText;

  
 const enPanel=(f,id,fase,rotulo)=>{
  const d=f.contentDocument,el=d.getElementById(id),pestana=d.getElementById('tab-layers');if(!el)return null;
  if(!sePuedeVer(el))return sePuedeVer(pestana)?{el:pestana,f,fase,rotulo:'Open Layers',orden:['izquierda']}:null;
   
  const fila=el.closest('summary');return {el,caja:fila||el,marca:fila&&el,f,fase,rotulo,panel:true,nombre:rotulo,orden:!fila?['izquierda']:fase?['arriba','abajo']:['abajo','arriba']};
 };
 const prendido=(vista,id)=>ventana(vista)?.contentDocument.getElementById(id)?.getAttribute('aria-pressed')==='true';
  
 const capas=(vista,listo,ids)=>{const f=ventana(vista);if(!f||!listo(f.contentWindow))return null;const i=ids.findIndex(([id])=>!prendido(vista,id));return i<0?null:enPanel(f,ids[i][0],i,ids[i][1]);};
 const estanLas=(vista,ids)=>ids.every(([id])=>prendido(vista,id));
  
 async function apagar(vista,ids){for(let i=0;i<20&&!ventana(vista);i++)await espera(50);if(ventana(vista)&&estanLas(vista,ids))for(const [id] of ids)ventana(vista).contentDocument.getElementById(id).click();}
 const DE_PLACA=[['layer-isochrones','Show isochrones'],['layer-direction','Show growth direction']],DE_SETA=[['view-cutaway','Show section'],['layer-spores','Show spores']];
  
 let recuadro=null,recuadroEn=0;
 function recuadroSetas(f){
  const ahora=performance.now();if(recuadro&&ahora-recuadroEn<100)return recuadro;recuadroEn=ahora;
  const {camera,fungusGeometry,renderer}=f.contentWindow.sustrato.context,p=fungusGeometry.attributes.position,c=rectDe(renderer.domElement,f),v=camera.position.clone();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let i=0;i<p.count;i+=80){v.fromBufferAttribute(p,i).project(camera);const x=c.x+(v.x+1)/2*c.w,y=c.y+(1-v.y)/2*c.h;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  return recuadro={x:x0,y:y0,w:x1-x0,h:y1-y0};
 }
 const hayCosecha=()=>W.getState().time>=dia(53),aLaCosecha=()=>enTiempo(dia(55),dia(58),cosecha,'Day 56');
 function enSetas(){
  const f=W.getState().screen==='setas'&&ventana('/espora-prototype/sustrato/');if(!f||!f.contentWindow.substrateViewer?.ready||!f.contentWindow.sustrato)return null;
  if(!hayCosecha())return aLaCosecha();
  const d=f.contentDocument,elegida=d.body.dataset.selectedSpecimen;
  if(elegida)return enPanel(f,'analyze-specimen',1,'Analyze it');
  const lista=d.getElementById('specimen');return {el:f.contentWindow.sustrato.context.renderer.domElement,f,fase:0,rect:()=>recuadroSetas(f),rotulo:'Click a mushroom',orden:['derecha','arriba'],hacer(){lista.value='0';lista.dispatchEvent(new Event('change',{bubbles:true}));}};
 }

  
  
  
 const abrirDemo=()=>{if(W.getState().project!=='demo')document.querySelector('#workspace-menu [data-project=demo]').click();};
 const alMapa=nodo=>()=>{abrirDemo();W.navigate('map');enfocar(nodo);};
 const PASOS=[
  {titulo:'Open a complete project',texto:o=>o?.fase?'This is its summary: the steps it went through and what was recorded. Open it to see the map.':'Each label is a cultivation. The one with the green dot, PO-W-2024, goes all the way from the Petri dish to the harvest.',
   lugar(){W.navigate('projects');marco()?.contentWindow.EsporaLibrary?.showGarden();},objetivo:enBiblioteca,listo:()=>W.getState().project==='demo'&&W.getState().screen!=='projects',hecho:()=>'Project open'},
  {titulo:'Go back in time',texto:()=>'Every node is one step of the same cultivation, and they all share this timeline. Drag the handle back to Day 12 and watch the dish. You can also click the track or use the arrow keys.',
   lugar(){alMapa('petri')();if(enRango(dia(10),dia(15)))W.setTime(cosecha);},objetivo:()=>enTiempo(dia(10),dia(15),dia(12.5),'Day 12'),listo:()=>enRango(dia(10),dia(15)),calma:450,hecho:()=>'The dish went back in time'},
  {titulo:'Change a value',texto:o=>o?.fuera?'Nutrients 1 is what the fungus feeds on, and it is off screen. The green arrow shows where it is: click it to go there, or drag the map until you see it.':'Nutrients 1 is what the fungus feeds on. Add Dextrose with the + button and watch the C:N ratio and the percentages.',
   lugar:alMapa('nutrients'),inicio:()=>({valor:dextrosa(),cn:relacionCN()}),objetivo:()=>enNodo('nutrients','[data-number-source="nutrients-composition-1"] button:last-of-type',{rotulo:'Click +',orden:['abajo','arriba']}),
   listo:b=>!!b.valor&&dextrosa()!==b.valor,firma:dextrosa,calma:1100,hecho:b=>{const cn=relacionCN();return cn&&cn!==b.cn?`C:N ratio went from ${b.cn} to ${cn}`:'Value changed';}},
  {titulo:'Look inside the dish',texto:o=>o?.fuera?'The mycelium grows in the Petri dish. Follow the green arrow to find it.':'The mycelium grows in the Petri dish. Click its viewer to open it full size.',
   lugar:alMapa('petri'),objetivo:()=>enNodo('petri','.mycelium-preview',{rotulo:'Click to open'}),listo:()=>W.getState().screen==='micelio',hecho:()=>'You are inside the dish'},
  {titulo:'Read how it grew',texto:o=>o?.fase?'Each ring is where the edge of the mycelium was that day. Now click the eye next to Growth direction.':'Layers draw readings over the dish. Click the eye next to Isochrones to see how far the mycelium got each day.',
   lugar(){abrirDemo();W.navigate('micelio');apagar('/espora-prototype/micelio/',DE_PLACA);},objetivo:()=>W.getState().screen==='micelio'?capas('/espora-prototype/micelio/',w=>w.mycelium,DE_PLACA):null,
   listo:()=>estanLas('/espora-prototype/micelio/',DE_PLACA),firma:()=>DE_PLACA.map(([id])=>prendido('/espora-prototype/micelio/',id)).join(),calma:1800,hecho:()=>'Rings show how far, arrows show where to'},
  {titulo:'Follow it to the mushrooms',texto:o=>!o?.nodo?'Take your time here: drag to orbit, scroll to zoom and try other layers. When you are ready, go back to the map.':o.fuera?'The mushrooms grow in Substrate 3, near the right end of the map. Follow the green arrow.':'This bag of straw is where the mushrooms grow. Click its viewer to open it.',
   lugar(){abrirDemo();W.navigate('map');},objetivo:()=>enMapa()?enNodo('substrate3','.substrate-simulation',{rotulo:'Click to open'}):W.getState().screen==='micelio'?volverAlMapa():null,listo:()=>W.getState().screen==='setas',hecho:()=>'You are looking at Substrate 3'},
  {titulo:'Grow the mushrooms',texto:()=>'There is nothing on the bag yet. Drag the handle forward to Day 56, the harvest, and watch them appear.',
    
   async alEmpezar(){for(let i=0;i<60&&PASOS[paso]===this;i++){const f=ventana('/espora-prototype/sustrato/');if(f?.contentWindow.substrateViewer?.ready){await espera(300);if(PASOS[paso]===this)f.contentDocument.getElementById('whole-focus').click();return;}await espera(250);}},
   lugar(){abrirDemo();W.navigate('setas');if(W.getState().time>=dia(55))W.setTime(dia(12.5));},objetivo:()=>W.getState().screen==='setas'?aLaCosecha():null,listo:()=>enRango(dia(55),1),calma:450,hecho:()=>'Ready to harvest'},
  {titulo:'Take a closer look',texto:o=>o?.tiempo?'The mushrooms are only there at the end of the cultivation. Drag the handle back to Day 56.':o?.fase?'You picked one. Analyze it to open that mushroom on its own.':'Each mushroom can be studied separately. Click any of them on the bag.',
   lugar(){abrirDemo();W.navigate('setas');if(!hayCosecha())W.setTime(cosecha);},objetivo:enSetas,listo:()=>W.getState().screen==='seta',hecho:()=>'One mushroom, on its own'},
  {titulo:'See inside the mushroom',texto:o=>o?.tiempo?'The mushroom is only there at the end of the cultivation. Drag the handle back to Day 56.':o?.fase?'That is the cap and stem, cut in half. Now click the eye next to Spore dispersal to see where the spores fall.':'Here too, layers show what you cannot see from outside. Click the eye next to Section to cut it open.',
   lugar(){abrirDemo();W.navigate('seta');if(!hayCosecha())W.setTime(cosecha);apagar('/espora-prototype/mushroom.html',DE_SETA);},objetivo:()=>W.getState().screen!=='seta'?null:hayCosecha()?capas('/espora-prototype/mushroom.html',w=>w.espora,DE_SETA):aLaCosecha(),
   listo:()=>estanLas('/espora-prototype/mushroom.html',DE_SETA),firma:()=>DE_SETA.map(([id])=>prendido('/espora-prototype/mushroom.html',id)).join(),calma:2200,hecho:()=>'From the dish to the spores'},
 ];
 const SALUDO={titulo:'Welcome to Espora',texto:'A tool to plan and simulate mushroom cultivation. This short guide points to where things are, and you do each step yourself.'};
 const CIERRE={titulo:'That is the whole cycle',texto:'The rest is yours to explore. Drag to orbit, try the other layers, or go back to the map and change anything.'+(hayVelo?' There is a second project, Bridal veil, in the project menu at the top.':'')};
 const ULTIMO=PASOS.length;

  
 const CLAVE='espora-demo-guide-3',leer=()=>{try{return localStorage.getItem(CLAVE);}catch{return null;}},guardar=()=>{try{localStorage.setItem(CLAVE,'done');}catch{}};
 let paso=-1,activa=leer()!=='done'&&/^(|#opening|#projects)$/.test(location.hash),bienvenida=activa,vista='garden';
 let base={},hecho='',cambio=0,firma=null,pasando=false,sombra=true,ayuda=0,pulsado=false,retomar=1;

  
 const capa=document.createElement('div');capa.id='guia-capa';capa.setAttribute('aria-hidden','true');
 capa.innerHTML='<div class="guia-luz"></div><div class="guia-marco"></div><div class="guia-marco guia-mini"></div><div class="guia-camino"></div><div class="guia-zona"></div>';
 const [luz,esquinas,mini,camino,zona]=capa.children;
 const tarjeta=document.createElement('section');tarjeta.id='demo-guide';tarjeta.hidden=true;tarjeta.tabIndex=-1;tarjeta.setAttribute('aria-label','Guide');
 tarjeta.innerHTML='<header><p class="demo-step"></p><button type="button" data-guide="exit" aria-label="Exit guide" title="Exit guide">×</button></header><div aria-live="polite"><p class="demo-hecho"></p><h2></h2><p class="demo-text"></p></div><div class="demo-actions"><button type="button" data-guide="back">Back</button><button type="button" data-guide="look">Look around</button><span></span><button type="button" data-guide="show" title="Do this step for me">Show me</button><button type="button" data-guide="next" class="primary"></button></div>';
 const senal=document.createElement('button');senal.type='button';senal.id='guia-senal';senal.hidden=true;
 senal.innerHTML='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path/></svg><span></span>';
 const TRAZOS={clic:'M4 2l9 5.2-4 1.1 2.4 4.1-1.8 1-2.4-4.1L4 12z',flecha:'M9 3l5 5-5 5-1.2-1.2L10.7 8.9H2V7.1h8.7L7.8 4.2z'};
 document.body.append(capa,tarjeta,senal);
 const q=s=>tarjeta.querySelector(s),poner=(el,t)=>{if(el.textContent!==t)el.textContent=t;};
 const reabrir=document.createElement('button');reabrir.type='button';reabrir.id='demo-guide-open';reabrir.textContent='Guide';
 document.querySelector('.app-header .close').before(reabrir);

  
 let objetivo=null,ultimo=null,lejosDelPaso=false;
 function pintar(){
  const {screen,project}=W.getState(),biblioteca=screen==='projects';
  reabrir.hidden=biblioteca||project!=='demo'||activa;
   
  if(activa&&paso<0&&!biblioteca&&project==='demo'){bienvenida=false;entrar(1);return;}
  const saludo=paso<0;
  tarjeta.hidden=!activa||document.body.classList.contains('is-opening')||(saludo&&!(biblioteca&&bienvenida&&vista==='garden'));
  if(tarjeta.hidden){soltar();return;}
  const fin=paso===ULTIMO,p=saludo?SALUDO:fin?CIERRE:PASOS[paso],conFoco=tarjeta.contains(document.activeElement)||document.activeElement===senal;
   
  const logrado=!saludo&&!fin&&!objetivo&&p.listo(base);if(objetivo)ultimo={paso,objetivo};
  lejosDelPaso=!saludo&&!fin&&!objetivo&&!logrado&&!pasando&&!cargando();
  tarjeta.toggleAttribute('data-espera',lejosDelPaso);
  poner(q('.demo-step'),saludo?'Interactive prototype':fin?'Guide complete':`Step ${paso+1} of ${ULTIMO}`+(lejosDelPaso?' · waiting':''));
  poner(q('h2'),p.titulo);
  poner(q('.demo-text'),lejosDelPaso?'Look around as long as you want. The guide continues from here when you come back.':typeof p.texto==='function'?p.texto(objetivo||(ultimo?.paso===paso&&(logrado||pasando)?ultimo.objetivo:null)):p.texto);
  poner(q('.demo-hecho'),lejosDelPaso?'':hecho);q('.demo-hecho').hidden=lejosDelPaso||!hecho;
  q('[data-guide=exit]').hidden=saludo||fin;q('[data-guide=look]').hidden=!saludo;
  q('[data-guide=back]').hidden=saludo||paso===0||lejosDelPaso;
  q('[data-guide=show]').hidden=saludo||fin||lejosDelPaso;
  const sigue=q('[data-guide=next]');sigue.hidden=!(saludo||fin||lejosDelPaso);poner(sigue,saludo?'Start guide':fin?'Done':'Back to step');
  if(conFoco&&!sePuedeVer(document.activeElement))tarjeta.focus({preventScroll:true});
 }
  
 function cargando(){const f=marco();return !!f&&(f.contentDocument?.readyState!=='complete'||f.style.visibility==='hidden'||(W.getState().screen==='micelio'&&!f.contentWindow.mycelium)||(W.getState().screen==='seta'&&!f.contentWindow.espora)||(W.getState().screen==='setas'&&!f.contentWindow.substrateViewer?.ready)||(paso===0&&f.src.includes('/espora-prototype/jardin/')&&sePuedeVer(f.contentDocument.getElementById('loading'))));}

  
 const rectDe=(el,f)=>{const r=el.getBoundingClientRect(),o=f?f.getBoundingClientRect():{left:0,top:0};return {x:r.left+o.left,y:r.top+o.top,w:r.width,h:r.height};};
 const ubicar=(el,r)=>{el.hidden=!r;if(r){el.style.transform=`translate(${r.x}px,${r.y}px)`;el.style.width=r.w+'px';el.style.height=r.h+'px';}};
 const inflar=(r,n)=>({x:r.x-n,y:r.y-n,w:r.w+2*n,h:r.h+2*n});
 const pisa=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 const tope=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b));
 const altoTiempo=()=>sePuedeVer($('timeline-panel'))?$('timeline-panel').getBoundingClientRect().top:innerHeight;
  
 let devolver=false;
 function soltar(){if(document.activeElement===senal){devolver=true;tarjeta.focus({preventScroll:true});}senal.hidden=true;for(const x of capa.children)x.hidden=true;}
  
 let vistoEn=0,visto=true,vistoEl=null;
 function aLaVista(o,r){
  const ahora=performance.now();if(o.el===vistoEl&&ahora-vistoEn<120)return visto;vistoEn=ahora;vistoEl=o.el;
  const m=rectDe(o.f),cx=r.x+r.w/2,cy=r.y+r.h/2;
  visto=cx>m.x+8&&cx<m.x+m.w-8&&cy>m.y+8&&cy<m.y+m.h-8;
  if(visto&&(o.nodo||o.panel)){const d=o.f.contentDocument,t=d.elementFromPoint(cx-m.x,cy-m.y);visto=!!t&&(o.el.contains(t)||t.contains(o.el)||!!t.closest(`article.node[data-id="${o.nodo}"]`));}
  return visto;
 }
 function acomodarSenal(r,evitar,orden){
  const w=senal.offsetWidth,h=senal.offsetHeight,g=14,cx=r.x+r.w/2-w/2,cy=r.y+r.h/2-h/2;
  const lugares={arriba:{x:cx,y:r.y-h-g},abajo:{x:cx,y:r.y+r.h+g},derecha:{x:r.x+r.w+g,y:cy},izquierda:{x:r.x-w-g,y:cy}};
  let mejor=null;
  for(const lado of orden){const l=lugares[lado],x=tope(l.x,8,innerWidth-w-8),y=tope(l.y,8,innerHeight-h-8),caja={x,y,w,h},costo=pisa(caja,r)*10+pisa(caja,evitar)*10+Math.abs(x-l.x)+Math.abs(y-l.y);if(!mejor||costo<mejor.costo-1)mejor={...caja,costo,lado};}
  senal.dataset.lado=mejor.lado;senal.style.left=mejor.x+'px';senal.style.top=mejor.y+'px';
  senal.style.setProperty('--punta',tope(mejor.lado==='arriba'||mejor.lado==='abajo'?r.x+r.w/2-mejor.x:r.y+r.h/2-mejor.y,14,(mejor.lado==='arriba'||mejor.lado==='abajo'?w:h)-14)+'px');
  return mejor;
 }
 function rotular(texto,trazo,giro=0){poner(senal.querySelector('span'),texto);senal.querySelector('path').setAttribute('d',TRAZOS[trazo]);senal.querySelector('svg').style.transform=giro?`rotate(${giro}rad)`:'';}
  
 const deslizable=el=>{let e=el.parentElement;while(e&&!(e.scrollHeight>e.clientHeight+1&&/auto|scroll|hidden/.test(getComputedStyle(e).overflowY)))e=e.parentElement;return e||el.ownerDocument.documentElement;};
 function traer(o){vistoEl=null;if(o.nodo){enfocar(o.nodo);return;}if(!o.panel){o.f.contentDocument.getElementById('whole-focus')?.click();return;}
  const e=deslizable(o.el),c=e.getBoundingClientRect(),r=(o.caja||o.el).getBoundingClientRect();e.scrollTo({top:e.scrollTop+r.top+r.height/2-c.top-c.height/2,behavior:quieto()?'auto':'smooth'});}
 const hacer=o=>o.hacer?o.hacer():o.el.click();
 const cajaTarjeta=()=>rectDe(tarjeta);
 const rectObjetivo=o=>o.rect?o.rect():rectDe(o.caja||o.el,o.f);
 function senalar(o){
  senal.hidden=false;if(devolver){devolver=false;if(document.activeElement===tarjeta||document.activeElement===document.body)senal.focus({preventScroll:true});}
  const r0=o.tiempo?manija():rectObjetivo(o);let zonaSenal;
  o.fuera=!o.tiempo&&!aLaVista(o,r0);
  senal.toggleAttribute('data-fuera',!!o.fuera);
  for(const x of [zona,camino])x.hidden=!o.tiempo;mini.hidden=true;
  if(o.tiempo){
   const {desde,hasta,nombre}=o.tiempo,a=enPista(desde),b=enPista(hasta),x0=r0.x+r0.w/2,medio=(a+b)/2,derecha=medio>x0,enZona=x0>=a&&x0<=b,pista=rectDe(document.querySelector('.time-track'));
   ubicar(zona,{x:a,y:pista.y-12,w:Math.max(8,b-a),h:28});
   const ini=derecha?x0+10:b+4,largo=derecha?a-4-ini:x0-10-ini;
   ubicar(camino,enZona||largo<12?null:{x:ini,y:pista.y-16,w:largo,h:8});camino.toggleAttribute('data-derecha',derecha);
   rotular(enZona?(pulsado?'Release here':nombre):o.rotulo,'flecha',derecha?0:Math.PI);senal.setAttribute('aria-label',`${o.rotulo}: focus the timeline, then use the arrow keys`);
   ubicar(esquinas,inflar(r0,5));zonaSenal=acomodarSenal({...r0,y:pista.y-18,h:30},cajaTarjeta(),['arriba']);
   return {r:{x:pista.x,y:pista.y-26,w:pista.w,h:62},senal:zonaSenal};
  }
  if(o.fuera&&!o.nodo){
    
   ubicar(esquinas,null);const caja0=o.panel?rectDe(deslizable(o.el),o.f):rectDe(o.f),w=senal.offsetWidth,h=senal.offsetHeight,baja=r0.y+r0.h/2>caja0.y+caja0.h/2;
   const caja={x:tope(r0.x+r0.w/2-w/2,caja0.x+16,caja0.x+caja0.w-w-16),y:baja?caja0.y+caja0.h-h-16:caja0.y+16,w,h};
   rotular(o.rotulo,'flecha',baja?Math.PI/2:-Math.PI/2);senal.setAttribute('aria-label',o.rotulo+': bring it into view');delete senal.dataset.lado;senal.style.left=caja.x+'px';senal.style.top=caja.y+'px';
   return {r:caja,senal:caja};
  }
  if(o.fuera){
    
   ubicar(esquinas,null);const m=rectDe(o.f),w=senal.offsetWidth,h=senal.offsetHeight,c={x:m.x+m.w/2,y:m.y+m.h/2},t={x:r0.x+r0.w/2,y:r0.y+r0.h/2},dx=t.x-c.x,dy=t.y-c.y;
   const k=Math.min((m.w/2-24-w/2)/Math.max(1,Math.abs(dx)),(m.h/2-88-h/2)/Math.max(1,Math.abs(dy)),1);
   const caja={x:c.x+dx*k-w/2,y:c.y+dy*k-h/2,w,h},mapa=o.f.contentDocument.getElementById('minimap');
   for(const e of [mapa&&sePuedeVer(mapa)?rectDe(mapa,o.f):null,cajaTarjeta()])if(e&&pisa(inflar(caja,8),e))caja.y=tope(e.y-h-16,m.y+80,m.y+m.h);
   rotular(o.nombre,'flecha',Math.atan2(dy,dx));senal.setAttribute('aria-label',`Go to ${o.nombre}`);
   delete senal.dataset.lado;senal.style.left=caja.x+'px';senal.style.top=caja.y+'px';
   const chip=o.f.contentDocument.querySelector(`[data-mini="${o.nodo}"] .mini-chip`);if(sePuedeVer(chip))ubicar(mini,inflar(rectDe(chip,o.f),4));
   return {r:caja,senal:caja};
  }
  rotular(o.lejos?'Scroll here to zoom in':o.rotulo,'clic');senal.setAttribute('aria-label',o.lejos?`Zoom in on ${o.nombre}`:o.rotulo+(o.nombre?': '+o.nombre:''));
  const rm=o.marca?rectDe(o.marca,o.f):r0;ubicar(esquinas,inflar(rm,5));
  return {r:r0,senal:acomodarSenal(inflar(rm,5),cajaTarjeta(),o.orden||(r0.h>120?['arriba','derecha','izquierda','abajo']:['abajo','arriba','derecha','izquierda']))};
 }
  
 const enPista=t=>{const e=$('time'),p=rectDe(document.querySelector('.time-track')),a=+e.min,b=+e.max;return p.x+tope((t-a)/(b-a),0,1)*p.w;};
 const manija=()=>rectDe(document.querySelector('.time-track .cursor'));

  
 let tarjetaEn=null,revisada=0;
 function acomodarTarjeta(s,ya){
  const ahora=performance.now();if(!ya&&ahora-revisada<200)return;revisada=ahora;
  const w=tarjeta.offsetWidth,h=tarjeta.offsetHeight,f=marco(),d=f?.contentDocument,biblioteca=W.getState().screen==='projects',abajo=(biblioteca?innerHeight-56:altoTiempo()-24)-h,arriba=biblioteca?136:80;
  const blandos=[];
  if(d)for(const sel of ['#inspector','.inspector','#minimap','.espora-camara','.map-tools','.toolbar','.unified-context','.view-controls','.viewer-inputs'])for(const e of d.querySelectorAll(sel))if(sePuedeVer(e))blandos.push(rectDe(e,f));
  const nodo=objetivo?.nodo&&!objetivo.fuera?rectDe(d.querySelector(`article.node[data-id="${objetivo.nodo}"]`),f):null;
   
  const placa=objetivo?.tiempo&&d?.querySelector('[data-id="petri"] .mycelium-preview'),m=rectDe(f||document.body),libre=m.w-424,
    
   mirar=sePuedeVer(placa)?rectDe(placa,f):f?.src.includes('/espora-prototype/sustrato/')?{x:libre*.45,y:m.y+m.h*.42,w:libre*.23,h:m.h*.2}:
    f?.src.includes('/espora-prototype/micelio/')?{x:libre*.5-m.h*.24,y:m.y+m.h*.3,w:m.h*.48,h:m.h*.5}:f?.src.includes('/espora-prototype/mushroom.html')?{x:libre*.28,y:m.y+m.h*.35,w:libre*.44,h:m.h*.32}:null;
  const opciones=[];for(const y of [abajo,arriba,arriba+128,abajo-64])for(const x of [innerWidth-24-w,24,innerWidth-448-w])if(x>=8&&y>=8)opciones.push({x,y,w,h});
   
  const nunca=a=>a?a*100+1e7:0,costo=c=>(s?nunca(pisa(c,inflar(s.r,6)))+nunca(pisa(inflar(c,8),s.senal)):0)+(mirar?pisa(c,mirar)*20:0)+(nodo?pisa(c,nodo)*3:0)+blandos.reduce((n,b)=>n+pisa(c,b)*2,0);
  const actual=tarjetaEn&&{x:tarjetaEn.x,y:tarjetaEn.abajo?abajo-tarjetaEn.sube:tarjetaEn.y,w,h};
  let mejor=opciones[0];for(const o of opciones)if(costo(o)<costo(mejor)-400)mejor=o;
  if(actual&&!ya&&costo(actual)<=costo(mejor)+4000)mejor=actual;
  const pegadaAbajo=mejor.y>=abajo-64;tarjetaEn={x:mejor.x,y:mejor.y,abajo:pegadaAbajo,sube:abajo-mejor.y};
  tarjeta.style.left=mejor.x+'px';tarjeta.style.top=mejor.y+'px';
 }

  
  
 const gesto=e=>{if(!e.isTrusted||tarjeta.contains(e.target)||senal.contains(e.target))return;sombra=false;ayuda++;};
 const pulsa=e=>{pulsado=e.type==='pointerdown';if(e.type!=='pointerdown')cambio=performance.now();};
 const escuchar=d=>{if(d.__guia)return;d.__guia=true;for(const t of ['pointerdown','wheel','keydown'])d.addEventListener(t,e=>{if(e.key!=='Tab')gesto(e);},{capture:true,passive:true});for(const t of ['pointerdown','pointerup','pointercancel'])d.addEventListener(t,pulsa,true);};
 escuchar(document);
 let clave='',cuadro=0,faseVista=null; 
 function ciclo(){
  cuadro=0;if(!activa||tarjeta.hidden){soltar();return;}cuadro=requestAnimationFrame(ciclo);
  const d=marco()?.contentDocument;if(d?.body&&d.URL!=='about:blank')escuchar(d);
  const conPaso=paso>=0&&paso<ULTIMO,p=PASOS[paso];
  if(conPaso&&!pasando){
   const ahora=performance.now(),f=p.firma?p.firma():W.getState().time;if(f!==firma){firma=f;cambio=ahora;}
   if(p.listo(base)&&!pulsado&&ahora-cambio>=(p.calma||0)){avanzar();return;}
  }
  objetivo=conPaso&&!pasando?p.objetivo():null;
  const ventanaAbierta=document.querySelector('dialog[open]')||d?.querySelector?.('dialog[open]');
  let s=null;if(objetivo&&!ventanaAbierta)s=senalar(objetivo);else soltar();
  const nueva=[paso,W.getState().screen,!!objetivo,objetivo?.fuera,objetivo?.fase,!!objetivo?.nodo,pasando,cargando()].join();
  if(nueva!==clave){if(objetivo?.fuera&&objetivo.panel&&objetivo.fase!==faseVista){faseVista=objetivo.fase;traer(objetivo);}const salto=nueva.split(',').slice(0,2).join()!==clave.split(',').slice(0,2).join();clave=nueva;pintar();acomodarTarjeta(s,salto);}else acomodarTarjeta(s);
  const conLuz=s&&sombra&&!objetivo.sinSombra&&!objetivo.fuera;luz.toggleAttribute('data-apagada',!conLuz);
  if(s)ubicar(luz,inflar(s.r,8));else luz.hidden=true;
 }
 const arrancar=()=>{if(!cuadro&&activa&&!tarjeta.hidden)cuadro=requestAnimationFrame(ciclo);};
 function repintar(){pintar();clave='';arrancar();}
 function entrar(n,{dicho='',lugar=false}={}){
  ayuda++;if(lugar)PASOS[n]?.lugar();
   
  const b=PASOS[n]?.inicio?.()||{};while(!lugar&&n>0&&n<ULTIMO&&!PASOS[n].inicio&&PASOS[n].listo({}))n++;
  paso=n;activa=true;retomar=Math.max(1,n);hecho=dicho;base=PASOS[n]?.inicio?.()||b;firma=null;faseVista=null;cambio=performance.now();pasando=false;sombra=true;objetivo=PASOS[n]?.objetivo()||null;
  senal.classList.remove('guia-late');void senal.offsetWidth;senal.classList.add('guia-late');repintar();PASOS[n]?.alEmpezar?.();
 }
 async function avanzar(){
  const n=paso,p=PASOS[n],dicho=p.hecho(base);pasando=true;hecho=dicho;soltar();clave='';pintar();
  if(p.calma)await espera(500);
  if(activa&&paso===n&&pasando)entrar(n+1,{dicho});else arrancar();
 }
 function terminar(completa){ayuda++;activa=false;pasando=false;retomar=completa?1:Math.max(1,paso);paso=-1;bienvenida=false;guardar();pintar();if(sePuedeVer(reabrir))reabrir.focus({preventScroll:true});}

  
 async function mover(hasta,vez){const de=W.getState().time,t0=performance.now(),dura=quieto()?0:1400;for(;;){if(vez!==ayuda)return;const k=dura?Math.min(1,(performance.now()-t0)/dura):1;W.setTime(de+(hasta-de)*(k<.5?2*k*k:1-2*(1-k)**2));if(k===1)return;await new Promise(requestAnimationFrame);}}
 let ayudando=0;
 async function mostrar(){
  if(ayudando&&ayudando===ayuda)return; 
  const vez=++ayuda;ayudando=vez;try{await hacerPaso(vez,paso);}finally{if(ayudando===vez)ayudando=0;}
 }
 async function hacerPaso(vez,n){
  sombra=false;
  for(let i=0;i<24&&vez===ayuda&&paso===n&&!pasando;i++){
   const o=PASOS[n].objetivo();if(!o){await espera(300);continue;}
   if(o.tiempo){await mover(o.tiempo.meta,vez);return;}
   if(o.lejos||!aLaVista(o,rectObjetivo(o))){traer(o);await espera(1100);continue;}
   await espera(450);if(vez!==ayuda||paso!==n)return;hacer(o);await espera(1500);
   if(PASOS[n].listo(base))return;
  }
 }
  
 senal.addEventListener('click',()=>{const o=objetivo;if(!o)return;ayuda++;sombra=false;if(o.tiempo)$('time').focus({preventScroll:true});else if(o.fuera||o.lejos)traer(o);else hacer(o);});
 tarjeta.addEventListener('click',e=>{
  const accion=e.target.closest('[data-guide]')?.dataset.guide;if(!accion)return;
  if(accion==='exit')terminar(false);
  else if(accion==='look'){bienvenida=false;pintar();}
  else if(accion==='show')mostrar();
  else if(accion==='back')entrar(paso-1,{lugar:true});
  else if(paso<0){bienvenida=false;entrar(0);}
  else if(paso===ULTIMO)terminar(true);
  else{PASOS[paso].lugar();sombra=true;vistoEl=null;repintar();}
 });
 reabrir.onclick=()=>{entrar(retomar,{lugar:true});tarjeta.focus({preventScroll:true});};
 new MutationObserver(repintar).observe(document.body,{attributes:true,attributeFilter:['data-screen','data-project','class']});
 document.addEventListener('demo:vista',e=>{vista=e.detail;repintar();});
 pintar();arrancar();
}};
