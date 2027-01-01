import {links,compactLayout} from './graph-nodes.js';
import {reprojectGraphPoint} from './graph-zoom.js';
import {compactColumns} from './compact-layout.js';
import {MINI,miniAlto,miniDisposicion,miniEscala,miniForma,miniInversa,miniLejos,miniPuente,miniTrazo} from './minimapa.js';

const svgNS='http://www.w3.org/2000/svg';
const svg=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);set(el,attrs);return el;};
const set=(el,attrs)=>Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,String(value)));

export function createGraphCamera({nodes,state,selectNode,emit,closePopover,graphLinks=links,layout=compactLayout,emptyProject=false,onLinkPick=null,onZoom=null}) {
  const map=document.getElementById('map'),world=document.getElementById('world');
  const mini=document.getElementById('minimap'),miniSVG=document.getElementById('mini-graph');
  const connectionSVG=document.getElementById('connections');
  const byId=new Map(nodes.map(n=>[n.id,n]));
  const compactPositions=new Map(nodes.map(n=>[n.id,[...(layout[n.id]||[n.x,n.y,Math.min(n.width,220)])]]));
   
  let chipLayout=new Map(compactPositions);
  let baseScale=1,drag=null,outputDrag=null,miniDrag=null,suppressClick=false,pendingOutput=null;
  const simplifiedTypeIcons={green:'13317.svg',pink:'99ef4.svg',cyan:'d601a.svg'};
  const linkedInputs=new Set(graphLinks.map(([,to])=>to)),linkedOutputs=new Set(graphLinks.map(([from])=>from));
   
  let mini0={alto:160,lugares:new Map(),escala:{x:.027,y:.027},puente:p=>p};
   
  const miniPie=document.createElement('p');miniPie.className='mini-pie';miniPie.setAttribute('aria-hidden','true');mini.append(miniPie);
  let miniSenalado=null;
   
   
  const hasViewport=()=>map.clientWidth>0&&map.clientHeight>0;
  const paths=[];
  const INSET={top:88,right:24,bottom:24,left:24};
   
   
  function addPath(from,to,kind='connection'){
    const hit=kind==='reading'?null:svg('path',{'data-link':`${from} ${to}`,class:'graph-link-hit'});
    const path=svg('path',{'data-link':`${from} ${to}`,class:kind==='reading'?'graph-link reading-link':'graph-link'});
    if(hit){connectionSVG.append(hit);hit.addEventListener('pointerenter',()=>path.classList.add('link-hover'));hit.addEventListener('pointerleave',()=>path.classList.remove('link-hover'));}
    connectionSVG.append(path);
    const thumbnail=svg('path',{'data-link':`${from} ${to}`,class:kind==='reading'?'mini-link mini-reading':'mini-link'});miniSVG.append(thumbnail);
    const link={from,to,kind,path,thumbnail,hit};paths.push(link);return link;
  }
   
  function dropPath(link){
    link.hit?.remove();link.thumbnail.remove();
    const reducido=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reducido)link.path.remove();
    else{link.path.classList.remove('link-hover');link.path.classList.add('link-retira');const fuera=()=>link.path.remove();link.path.addEventListener('animationend',fuera,{once:true});setTimeout(fuera,400);}
  }
  function relink(){linkedInputs.clear();linkedOutputs.clear();paths.forEach(({from,to})=>{linkedOutputs.add(from);linkedInputs.add(to);});setNodeAppearance(state.simplified);renderCamera();}
  graphLinks.forEach(([from,to,kind])=>addPath(from,to,kind));
  const chips=[];
  function addChip(n){
    const group=svg('g',{'data-mini':n.id,role:'button',tabindex:-1,'aria-label':`Localizar ${n.title}`,'aria-pressed':false});
    const hit=svg('rect',{class:'mini-hit'}),chip=svg('rect',{class:'mini-chip',rx:2,'data-tipo':n.type});
    group.append(hit,chip);miniSVG.append(group);
    group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focusNode(n.id);}});
     
    group.addEventListener('click',e=>{if(!e.detail)focusNode(n.id);});
    const senalar=quien=>{miniSenalado=quien;renderPie();};
    group.addEventListener('pointerenter',()=>senalar(n.id));group.addEventListener('focus',()=>senalar(n.id));
    for(const fin of ['pointerleave','blur'])group.addEventListener(fin,()=>{if(miniSenalado===n.id)senalar(null);});
    chips.push({n,group,chip,hit});
  }
  function renderPie(){
    const n=byId.get(miniSenalado)||byId.get(state.selected);
    miniPie.textContent=n?n.title:nodes.length?`${nodes.length} ${nodes.length===1?'nodo':'nodos'}`:'Sin nodos';
    if(n)miniPie.dataset.tipo=n.type;else delete miniPie.dataset.tipo;
  }
  const defs=svg('defs'),mask=svg('mask',{id:'viewport-mask',maskUnits:'userSpaceOnUse',x:0,y:0,width:MINI.ancho,height:MINI.ancho});
  const hole=svg('rect',{fill:'black'});mask.append(svg('rect',{width:MINI.ancho,height:MINI.ancho,fill:'white'}),hole);defs.append(mask);
  const shade=svg('rect',{width:MINI.ancho,height:MINI.ancho,fill:'var(--espora-color-canvas)','fill-opacity':'.65',mask:'url(#viewport-mask)',class:'mini-shade'});
  const viewport=svg('rect',{id:'mini-viewport',fill:'none',stroke:'var(--espora-color-text-muted)','stroke-width':1,rx:1});
   
  miniSVG.prepend(defs,shade,viewport);
  nodes.forEach(addChip);

   
   
  function umbralChip(){return 0.6;}
  function compactScale(){return Math.min(map.clientWidth/1920,map.clientHeight/408);}
  function activeBaseScale(){return state.simplified?compactScale():baseScale;}
  function camera(){const scale=activeBaseScale();return {scale:scale*state.zoom,x:(map.clientWidth-1920*scale)/2+state.offset.x,y:(map.clientHeight-944*scale)/2+state.offset.y};}
  function graphRect(n,simplified=world.classList.contains('simplified')){
    if(!simplified)return {...n,portY:n.y+22};
    const [x,y,width]=chipLayout.get(n.id)||compactPositions.get(n.id);
    return {x,y,width,height:30,portY:y+15};
  }
  function boundsFor(simplified=world.classList.contains('simplified')){const rects=nodes.map(n=>graphRect(n,simplified));if(!rects.length)return {left:0,top:0,right:1920,bottom:944};return {left:Math.min(...rects.map(r=>r.x))-24,top:Math.min(...rects.map(r=>r.y))-24,right:Math.max(...rects.map(r=>r.x+r.width))+24,bottom:Math.max(...rects.map(r=>r.y+r.height))+24};}
  function bounds(){return boundsFor();}
   
  function miniTransform(){
    const alto=miniAlto(miniForma()),lejos=emptyProject?miniLejos(nodes):nodes.map(n=>{const [x,y]=compactPositions.get(n.id);return {id:n.id,x,y};});
    const lugares=miniDisposicion(lejos,alto),pares=nodes.map(n=>({a:centro(graphRect(n)),b:centro(lugares.get(n.id))})),escala=miniEscala(pares,world.classList.contains('simplified')?.14:.027);
    const vacio=p=>({x:MINI.ancho/2+(p.x-960)*escala.x,y:(alto-MINI.pie)/2+(p.y-472)*escala.y});
    mini0={alto,lugares,escala,puente:pares.length?miniPuente(pares,escala):vacio};
    if(miniSVG.dataset.alto!==String(alto)){miniSVG.dataset.alto=alto;set(miniSVG,{viewBox:`0 0 ${MINI.ancho} ${alto}`});miniSVG.style.height=alto+'px';}
  }
  const miniNodo=n=>mini0.lugares.get(n.id);
  const centro=r=>({x:r.x+r.width/2,y:r.y+r.height/2});
  const centroVista=()=>{const c=camera();return {x:(map.clientWidth/2-c.x)/c.scale,y:(map.clientHeight/2-c.y)/c.scale};};
  function displayRect(n){
    const element=n.element,output=element.querySelector('.port.output');
    return {x:element.offsetLeft,y:element.offsetTop,width:element.offsetWidth,height:element.offsetHeight,portY:element.offsetTop+output.offsetTop+output.offsetHeight/2};
  }
   
   
  function layoutChips(){
    if(!hasViewport())return;
    const items=nodes.map(n=>{const [x,y,width]=compactPositions.get(n.id);return emptyProject?{id:n.id,x:n.x,y:n.y,width:chipWidth(n)}:{id:n.id,x,y,width};});
    chipLayout=new Map(compactColumns(items,{available:map.clientWidth-INSET.left-INSET.right-48,free:Boolean(emptyProject)}).map(item=>[item.id,[item.x,item.y,item.width]]));
  }
  const chipWidth=n=>Math.round(Math.max(96,56+n.title.length*6.2));
  function setNodeAppearance(simplified){
    if(simplified)layoutChips();
    world.classList.toggle('simplified',simplified);
    for(const n of nodes){
      const element=n.element,indicator=element.querySelector('.node-header>img');
      const input=element.querySelector('.port.input img'),output=element.querySelector('.port.output img');
      element.style.setProperty('--compact-width',(chipLayout.get(n.id)||compactPositions.get(n.id))[2]+'px');
      indicator.src=`./assets/figma/${simplified?simplifiedTypeIcons[n.type]:n.dot}`;
      input.src=`./assets/figma/${simplified?(linkedInputs.has(n.id)?'981e2.svg':'ae2c0.svg'):n.input}`;
      output.src=`./assets/figma/${simplified?(linkedOutputs.has(n.id)?'981e2.svg':'ae2c0.svg'):n.output}`;
    }
  }
  const extremos=(a,b)=>({x1:a.x+a.width,x2:b.x,y1:a.portY??a.y+22,y2:b.portY??b.y+22});
  function curve(a,b){const {x1,x2,y1,y2}=extremos(a,b),bend=Math.min(80,Math.abs(x2-x1)*.5);return `M${x1},${y1} C${x1+bend},${y1} ${x2-bend},${y2} ${x2},${y2}`;}
  function line(a,b){const {x1,x2,y1,y2}=extremos(a,b);return `M${x1},${y1} L${x2},${y2}`;}
  function renderGraph(){
    miniTransform();for(const n of nodes){const r=graphRect(n);n.element.style.left=r.x+'px';n.element.style.top=r.y+'px';}
    const rendered=new Map(nodes.map(n=>[n.id,displayRect(n)]));
    for(const {from,to,kind,path,thumbnail,hit} of paths){const a=rendered.get(from),b=rendered.get(to),draw=kind==='reading'?line:curve;set(path,{d:draw(a,b)});if(hit)set(hit,{d:path.getAttribute('d')});set(thumbnail,{d:miniTrazo(miniNodo(byId.get(from)),miniNodo(byId.get(to)),kind)});}
    for(const {n,chip,hit} of chips){const {x,y,width,height}=miniNodo(n);set(chip,{x,y,width,height});set(hit,{x:x-2,y:y-2,width:width+4,height:height+4});}
    renderMini();
  }
  function updateOutputPreview(sourceId,clientX,clientY,fixed=false){
    const source=byId.get(sourceId);if(!source)return;
    if(!pendingOutput){pendingOutput={sourceId,path:svg('path',{class:'graph-link pending-output-link'}),point:svg('circle',{class:'pending-output-point',r:5})};connectionSVG.append(pendingOutput.path,pendingOutput.point);}
    pendingOutput.sourceId=sourceId;
    const start=displayRect(source),port=source.element.querySelector('.port.output');
    const sx=start.x+port.offsetLeft+port.offsetWidth/2,sy=start.portY,end=cameraWorld(clientX,clientY),bend=Math.min(80,Math.abs(end.x-sx)*.5);
    set(pendingOutput.path,{d:`M${sx},${sy} C${sx+bend},${sy} ${end.x-bend},${end.y} ${end.x},${end.y}`,class:`graph-link pending-output-link${fixed?' fixed':''}`,'stroke-width':2/camera().scale});
    set(pendingOutput.point,{cx:end.x,cy:end.y,class:`pending-output-point${fixed?' fixed':''}`});
  }
  function cameraWorld(clientX,clientY){const rect=map.getBoundingClientRect(),c=camera();return {x:(clientX-rect.left-c.x)/c.scale,y:(clientY-rect.top-c.y)/c.scale};}
  function clearOutputPreview(){pendingOutput?.path.remove();pendingOutput?.point.remove();pendingOutput=null;}
  function renderMini(){
    if(!hasViewport())return;
    const c=camera(),medio=mini0.puente(centroVista()),width=map.clientWidth/c.scale*mini0.escala.x,height=width*map.clientHeight/map.clientWidth,
       
      entero=nodes.length&&nodes.every(n=>{const r=graphRect(n),x=r.x*c.scale+c.x,y=r.y*c.scale+c.y;return x>=0&&y>=0&&x+r.width*c.scale<=map.clientWidth&&y+r.height*c.scale<=map.clientHeight;}),
      rect=entero?{x:0,y:0,width:MINI.ancho,height:mini0.alto}:{x:medio.x-width/2,y:medio.y-height/2,width,height};
    set(hole,rect);set(viewport,rect);
    for(const {n,group,chip} of chips){const active=n.id===state.selected;set(group,{'aria-pressed':active});chip.classList.toggle('elegido',active);}
    renderPie();
  }
  function renderCamera(){if(!hasViewport())return;const c=camera(),simplified=state.simplified,modeChanged=world.classList.contains('simplified')!==simplified;world.style.transform=`translate(${c.x}px,${c.y}px) scale(${c.scale})`;world.style.setProperty('--espora-camara-zoom',String(simplified?0:state.zoom));world.style.setProperty('--espora-camara-real',String(c.scale));for(const {path} of paths)path.style.strokeWidth=String(2/c.scale);if(pendingOutput)pendingOutput.path.style.strokeWidth=String(2/c.scale);if(modeChanged)setNodeAppearance(simplified);renderGraph();const grid=map.querySelector('.grid');grid.style.backgroundSize=`${160*state.zoom}px ${160*state.zoom}px`;grid.style.backgroundPosition=`${c.x+60*state.zoom}px ${c.y}px`;onZoom?.(simplified?null:c.scale);}
   
  function frameBounds(b,maxScale){
    const width=Math.max(1,map.clientWidth-INSET.left-INSET.right),height=Math.max(1,map.clientHeight-INSET.top-INSET.bottom),base=activeBaseScale();
    state.zoom=Math.min(maxScale,width/(b.right-b.left),height/(b.bottom-b.top))/base;
    const c=camera();
    state.offset={x:state.offset.x+INSET.left+width/2-(b.left+b.right)/2*c.scale-c.x,y:state.offset.y+INSET.top+height/2-(b.top+b.bottom)/2*c.scale-c.y};
    renderCamera();
  }
   
   
  function readableScale(){const n=byId.get('petri')||byId.get(state.selected);return emptyProject||!n?1:Math.min(1,Math.max(.6,Math.min((map.clientWidth-INSET.left-INSET.right)/n.width,(map.clientHeight-INSET.bottom-24)/n.height)));}
  function fit(){if(!hasViewport())return;baseScale=readableScale();state.zoom=1;state.simplified=false;state.offset=emptyProject?{x:(1920-map.clientWidth)/2,y:(944-map.clientHeight)/2}:{x:0,y:0};
     
    if(emptyProject&&nodes.length){const b=boundsFor(false),scale=Math.min((map.clientWidth-INSET.left-INSET.right)/(b.right-b.left),(map.clientHeight-INSET.top-INSET.bottom)/(b.bottom-b.top));if(scale<umbralChip()){fitAll();return;}frameBounds(b,1);return;}
    renderCamera();}
  function center(x,y){const scale=activeBaseScale(),c=camera();state.offset={x:960*scale-x*c.scale,y:472*scale-y*c.scale};renderCamera();}
   
   
  let travelTimer=0;
  function travel(move){world.classList.add('camara-viaja');clearTimeout(travelTimer);move();travelTimer=setTimeout(()=>world.classList.remove('camara-viaja'),400);}
   
   
  function reveal(element,margin=24){
    if(!element||state.simplified||!hasViewport())return;
    const m=map.getBoundingClientRect(),r=element.getBoundingClientRect();
    const shift=Math.min(r.bottom-(m.top+map.clientHeight-margin),r.top-(m.top+margin));
    if(shift>0)travel(()=>{state.offset={x:state.offset.x,y:state.offset.y-shift};renderCamera();});
  }
   
   
   
  function sobreMinimapa(x,y,h){
    const caja=document.getElementById('minimap')?.getBoundingClientRect(),m=map.getBoundingClientRect();
    if(!caja?.width||x>caja.right-m.left||y+h<=caja.top-m.top-8)return y;
    return Math.min(y,Math.max(INSET.top,caja.top-m.top-8-h));
  }
   
  let centrado=null;
  function centerNode(n){
    center(n.x+n.width/2,n.y+n.height/2);
    const c=camera(),w=n.width*c.scale,h=n.height*c.scale,free={w:map.clientWidth-INSET.left-INSET.right,h:map.clientHeight-INSET.top-INSET.bottom};
    const caja=document.getElementById('minimap')?.getBoundingClientRect(),y0=h>free.h?INSET.top:Math.max(INSET.top,(map.clientHeight-h)/2);
    let x=INSET.left+Math.max(0,(free.w-w)/2);
     
    if(caja?.width){const m=map.getBoundingClientRect(),borde=caja.right-m.left+8;if(x<borde&&sobreMinimapa(x,y0,h)+h>caja.top-m.top&&borde+w<=map.clientWidth-INSET.right+8)x=borde;}
    const y=sobreMinimapa(x,y0,h);
    state.offset={x:state.offset.x+x-(n.x*c.scale+c.x),y:state.offset.y+y-(n.y*c.scale+c.y)};centrado={id:n.id,x:state.offset.x,y:state.offset.y,zoom:state.zoom};renderCamera();
  }
  function focusNode(id){const n=byId.get(id);if(!n)return;selectNode(id);travel(()=>{state.zoom=1;state.simplified=false;centerNode(n);});}
   
  function setPanel(width){
    INSET.right=24+(width&&map.clientWidth-width>=560?width:0);
    const n=byId.get(state.selected);if(!width||!n||state.simplified||!hasViewport())return;
    const c=camera(),left=n.x*c.scale+c.x,over=left+n.width*c.scale-(map.clientWidth-INSET.right);
    const dx=over>0&&left+n.width*c.scale>0&&left<map.clientWidth?-Math.min(over,Math.max(0,left-INSET.left)):0;
    const y=n.y*c.scale+c.y,h=n.height*c.scale,dy=dx&&y>=0?sobreMinimapa(left+dx,y,h)-y:0;
    if(dx)travel(()=>{state.offset={x:state.offset.x+dx,y:state.offset.y+dy};renderCamera();});
  }
   
  function fitAll(){if(!hasViewport())return;state.simplified=true;state.offset={x:0,y:0};if(!nodes.length){state.zoom=1;renderCamera();return;}layoutChips();frameBounds(boundsFor(true),1);
     
    const caja=document.getElementById('minimap')?.getBoundingClientRect();if(!caja?.width)return;
    const m=map.getBoundingClientRect(),c=camera(),borde=caja.right-m.left+8,techo=caja.top-m.top-8,rects=nodes.map(n=>graphRect(n,true));
    const pie=Math.max(...rects.filter(r=>r.x*c.scale+c.x<borde).map(r=>(r.y+r.height)*c.scale+c.y),0),cima=Math.min(...rects.map(r=>r.y))*c.scale+c.y;
    const sube=Math.min(pie-techo,cima-INSET.top);if(sube>0){state.offset.y-=sube;renderCamera();}
  }
   
   
  const compactStart=n=>({chip:chipLayout.get(n.id).slice(),base:compactPositions.get(n.id).slice()});
   
   
  function paresLejos(sin){return nodes.filter(n=>n.id!==sin&&compactPositions.has(n.id)).map(n=>{const [x,y]=compactPositions.get(n.id);return {a:{x:n.x,y:n.y},b:{x,y}};});}
  function aLejos(id,x,y){if(emptyProject)return {x,y};const pares=paresLejos(id);return miniPuente(pares,miniEscala(pares,.18))({x,y});}
  function moveNode(n,x,y,dx,dy,start,base=null){
    let kx=1,ky=1;
    if(start){
      if(emptyProject){const full=boundsFor(false),chips=boundsFor(true);kx=Math.max(1,(full.right-full.left)/(chips.right-chips.left));ky=Math.max(1,(full.bottom-full.top)/(chips.bottom-chips.top));}
      const chip=chipLayout.get(n.id),base=compactPositions.get(n.id);
      chip[0]=start.chip[0]+dx;chip[1]=start.chip[1]+dy;base[0]=start.base[0]+dx;base[1]=start.base[1]+dy;
    }
    else if(base&&!emptyProject){const e=miniEscala(paresLejos(),.18);compactPositions.set(n.id,[base[0]+dx*e.x,base[1]+dy*e.y,base[2]]);chipLayout.delete(n.id);}
    n.x=x+dx*kx;n.y=y+dy*ky;
  }
  map.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==1)return;
    const el=e.target.closest('.node'),n=el&&byId.get(el.dataset.id);
    if(e.button===0&&n&&e.target.closest('.port.output')){
      e.preventDefault();selectNode(n.id);closePopover();map.focus({preventScroll:true});outputDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,node:n};map.setPointerCapture(e.pointerId);return;
    }
    if(e.button===0&&n){if(e.target.closest('input,select,textarea,.more,.port,[data-preview]'))return;if(e.target.closest('button')&&!e.target.closest('.node-title'))return;if(state.selected!==n.id)selectNode(n.id);}
    e.preventDefault();(n?.element.querySelector('.node-title')||map).focus({preventScroll:true});
    closePopover();drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:state.offset.x,oy:state.offset.y,n:e.button===0?n:null,link:e.button===0&&!n?e.target.closest?.('.graph-link-hit'):null,nx:n?.x,ny:n?.y,compact:world.classList.contains('simplified')&&n?compactStart(n):null,base:n?compactPositions.get(n.id).slice():null,moved:false};map.setPointerCapture(e.pointerId);
  });
  map.addEventListener('pointermove',e=>{
    if(!outputDrag||e.pointerId!==outputDrag.id)return;
    outputDrag.moved ||=Math.hypot(e.clientX-outputDrag.x,e.clientY-outputDrag.y)>4;
    if(outputDrag.moved){updateOutputPreview(outputDrag.node.id,e.clientX,e.clientY);markDropTarget(outputDrag.node.id,e.clientX,e.clientY);}
  });
   
   
  let dropPort=null;
  function markDropTarget(sourceId,clientX,clientY){
    const port=document.elementFromPoint(clientX,clientY)?.closest?.('.port.input'),to=port?.closest('.node')?.dataset.id;
    const valid=port&&to&&to!==sourceId&&!paths.some(link=>link.from===sourceId&&link.to===to)?port:null;
    if(valid!==dropPort){dropPort?.classList.remove('port-destino');valid?.classList.add('port-destino');dropPort=valid;}
    pendingOutput?.path.classList.toggle('conecta',Boolean(valid));
  }
  function clearDropTarget(){dropPort?.classList.remove('port-destino');dropPort=null;}
  map.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved ||=Math.hypot(dx,dy)>4;if(!drag.moved)return;
    if(drag.n){const c=camera(),moveX=dx/c.scale,moveY=dy/c.scale;moveNode(drag.n,drag.nx,drag.ny,moveX,moveY,drag.compact,drag.base);drag.n.element.classList.add('dragging');renderGraph();}
    else{map.classList.add('panning');state.offset={x:drag.ox+dx,y:drag.oy+dy};renderCamera();}
  });
  function finishDrag(e){
    if(outputDrag&&outputDrag.id===e.pointerId){
      const ended=outputDrag;outputDrag=null;clearDropTarget();if(map.hasPointerCapture(e.pointerId))map.releasePointerCapture(e.pointerId);
      const distance=Math.hypot(e.clientX-ended.x,e.clientY-ended.y),target=document.elementFromPoint(e.clientX,e.clientY),onMap=target&&(target===map||map.contains(target));
      const targetNode=target?.closest('.node'),targetInput=target?.closest('.port.input');
      if(e.type==='pointerup'&&ended.moved&&targetInput&&targetNode?.dataset.id!==ended.node.id){
        const to=targetNode.dataset.id;
        if(connectNodes(ended.node.id,to))emit('connection-add',{from:ended.node.id,to,kind:'connection'});
        clearOutputPreview();suppressClick=true;setTimeout(()=>suppressClick=false,0);
      }
      else if(e.type==='pointerup'&&((distance>=80&&onMap)||!ended.moved)){
        if(ended.moved)updateOutputPreview(ended.node.id,e.clientX,e.clientY,true);
        suppressClick=true;setTimeout(()=>suppressClick=false,0);emit('output-expand',{nodeId:ended.node.id});
      }
      else if(ended.moved){clearOutputPreview();suppressClick=true;setTimeout(()=>suppressClick=false,0);}
      return;
    }
    if(!drag||drag.id!==e.pointerId)return;
    const ended=drag;drag=null;map.classList.remove('panning');ended.n?.element.classList.remove('dragging');if(map.hasPointerCapture(e.pointerId))map.releasePointerCapture(e.pointerId);
    if(ended.moved){suppressClick=true;setTimeout(()=>suppressClick=false,0);if(ended.n)emit('node-move',{nodeId:ended.n.id,x:ended.n.x,y:ended.n.y});}
    else if(!ended.n&&e.type==='pointerup'){
      const link=ended.link&&paths.find(item=>item.hit===ended.link);
      if(link&&onLinkPick)onLinkPick({from:link.from,to:link.to,kind:link.kind},e.clientX,e.clientY);else selectNode(null);
    }
  }
   
  map.addEventListener('contextmenu',e=>{const hit=e.target.closest?.('.graph-link-hit'),link=hit&&paths.find(item=>item.hit===hit);if(!link||!onLinkPick)return;e.preventDefault();onLinkPick({from:link.from,to:link.to,kind:link.kind},e.clientX,e.clientY);});
  map.addEventListener('pointerup',finishDrag);map.addEventListener('pointercancel',finishDrag);map.addEventListener('lostpointercapture',finishDrag);
  map.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();}},true);
  map.addEventListener('wheel',e=>{
    if(e.target.closest('input,select'))return;e.preventDefault();closePopover();zoomAt(Math.exp(-e.deltaY*.001),e.clientX,e.clientY);
  },{passive:false});
   
  function zoomAt(ratio,clientX,clientY){
    if(state.simplified&&ratio<1)return;
    const next=Math.min(2.5,Math.max(.12,state.zoom*ratio)),r=map.getBoundingClientRect(),scale=activeBaseScale(),cx=(r.width-1920*scale)/2,cy=(r.height-944*scale)/2,factor=next/state.zoom;
    const nextSimplified=next<umbralChip();
     
    if(nextSimplified&&!state.simplified){travel(fitAll);return;}
    if(nextSimplified!==state.simplified){
      const point=reprojectGraphPoint(cameraWorld(clientX,clientY),
        nodes.map(n=>({...graphRect(n,state.simplified),id:n.id})),
        id=>graphRect(byId.get(id),nextSimplified));
       
      state.simplified=nextSimplified;state.zoom=umbralChip();
      const targetScale=activeBaseScale();
      state.offset={
        x:clientX-r.left-(r.width-1920*targetScale)/2-point.x*targetScale*state.zoom,
        y:clientY-r.top-(r.height-944*targetScale)/2-point.y*targetScale*state.zoom
      };
      renderCamera();return;
    }
    state.offset.x=(clientX-r.left-cx)*(1-factor)+state.offset.x*factor;state.offset.y=(clientY-r.top-cy)*(1-factor)+state.offset.y*factor;state.zoom=next;state.simplified=next<umbralChip();renderCamera();
  }
  function zoomStep(direction){const r=map.getBoundingClientRect(),steps=[.45,.6,.8,1,1.25,1.6,2,2.5],now=state.simplified?0:state.zoom;closePopover();
     
    if(state.simplified){if(direction<0)return;const n=byId.get(state.selected);travel(()=>{state.simplified=false;state.zoom=Math.max(umbralChip(),.6);if(n)center(n.x+n.width/2,n.y+n.height/2);else{const b=boundsFor(false);center((b.left+b.right)/2,(b.top+b.bottom)/2);}});return;}
    const target=direction>0?steps.find(s=>s>now+.01):steps.findLast(s=>s<now-.01);
    if(target)travel(()=>zoomAt(target/now,r.left+r.width/2,r.top+r.height/2));else if(direction<0)travel(fitAll);}
  map.addEventListener('keydown',e=>{
    if(e.target!==map&&!e.target.closest('.node-title'))return;
    const movement={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(movement){e.preventDefault();const selected=e.target.closest('.node-title')&&byId.get(state.selected);if(selected){const dx=movement[0]*(e.shiftKey?40:8),dy=movement[1]*(e.shiftKey?40:8);moveNode(selected,selected.x,selected.y,dx,dy,world.classList.contains('simplified')?compactStart(selected):null,compactPositions.get(selected.id).slice());renderGraph();emit('node-move',{nodeId:selected.id,x:selected.x,y:selected.y});}else{state.offset.x-=movement[0]*48;state.offset.y-=movement[1]*48;renderCamera();}}
    else if((e.key==='+'||e.key==='=')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();zoomStep(1);}
    else if(e.key==='-'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();zoomStep(-1);}
    else if(e.key==='0'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();travel(fitAll);}
    else if(e.key==='Home'){e.preventDefault();travel(fit);selectNode(emptyProject?null:'petri');}
  });
   
   
  const ordered=()=>[...nodes].sort((a,b)=>Math.abs(a.x-b.x)>40?a.x-b.x:a.y-b.y);
  const titleOf=n=>n.element.querySelector('.node-title');
  const controlsOf=n=>[...n.element.querySelectorAll('.node-body :is(button,input,select,textarea,[tabindex])'),...n.element.querySelectorAll('.more,.port')].filter(el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length);
  function showFocus(el){
    const m=map.getBoundingClientRect(),r=el.getBoundingClientRect(),dx=Math.max(0,m.left+INSET.left-r.left)||Math.min(0,m.left+map.clientWidth-INSET.right-r.right),dy=Math.max(0,m.top+INSET.top-r.top)||Math.min(0,m.top+map.clientHeight-INSET.bottom-r.bottom);
    if(dx||dy)travel(()=>{state.offset={x:state.offset.x+dx,y:state.offset.y+dy};renderCamera();});
  }
  function visitNode(n){
    if(state.selected!==n.id)selectNode(n.id);titleOf(n).focus({preventScroll:true});
    if(state.simplified){showFocus(n.element);return;}
    const m=map.getBoundingClientRect(),r=n.element.getBoundingClientRect(),fits=r.width<=map.clientWidth-INSET.left-INSET.right&&r.height<=map.clientHeight-INSET.top-INSET.bottom;
    if(!fits)travel(()=>{const c=camera();state.offset={x:state.offset.x+m.left+INSET.left+Math.max(0,(map.clientWidth-INSET.left-INSET.right-r.width)/2)-r.left,y:state.offset.y+m.top+INSET.top-r.top};renderCamera();});
    else showFocus(n.element);
  }
  map.addEventListener('keydown',e=>{
    const el=e.target.closest?.('.node'),n=el&&byId.get(el.dataset.id),title=n&&e.target===titleOf(n);
    if(e.key==='Tab'){
      const list=ordered();if(!list.length)return;
      if(e.target===map){if(!e.shiftKey){e.preventDefault();visitNode(byId.get(state.selected)||list[0]);}return;}
      if(!n)return;
      if(title){const next=list[list.indexOf(n)+(e.shiftKey?-1:1)];if(next){e.preventDefault();visitNode(next);}else if(e.shiftKey){e.preventDefault();map.focus({preventScroll:true});}else{e.preventDefault();leaveMap();}return;}
      const controls=controlsOf(n),at=controls.indexOf(e.target);
      if(at===-1)return;const next=controls[at+(e.shiftKey?-1:1)];e.preventDefault();
      if(next){next.focus({preventScroll:true});showFocus(next);}else visitNode(e.shiftKey?n:list[list.indexOf(n)+1]||n);
    }else if(e.key==='Enter'&&title&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault();if(state.selected!==n.id)selectNode(n.id);if(state.simplified)focusNode(n.id);
      const first=controlsOf(n)[0];if(first){first.focus({preventScroll:true});if(!state.simplified)showFocus(first);}
    }else if(e.key==='Escape'&&n&&!title&&document.getElementById('popover').hidden){e.preventDefault();titleOf(n).focus({preventScroll:true});}
  });
   
  function leaveMap(){document.querySelector('#map-zoom button:not(:disabled)')?.focus();}
  const miniPoint=e=>{const r=miniSVG.getBoundingClientRect();return {x:(e.clientX-r.left)*MINI.ancho/r.width,y:(e.clientY-r.top)*mini0.alto/r.height};};
   
  function miniIr(punto){const p={x:Math.min(MINI.ancho,Math.max(0,punto.x)),y:Math.min(mini0.alto,Math.max(0,punto.y))},w=miniInversa(mini0.puente,mini0.escala,p,centroVista());center(w.x,w.y);}
  mini.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target===miniPie)return;e.preventDefault();closePopover();const p=miniPoint(e),v=k=>Number(viewport.getAttribute(k)),inside=p.x>=v('x')&&p.x<=v('x')+v('width')&&p.y>=v('y')&&p.y<=v('y')+v('height');
    miniDrag={id:e.pointerId,start:p,medio:mini0.puente(centroVista()),sx:e.clientX,sy:e.clientY,moved:false,node:e.target.closest('[data-mini]')?.dataset.mini};mini.setPointerCapture(e.pointerId);
    if(!inside&&!miniDrag.node){miniIr(p);miniDrag.medio=p;}
  });
  mini.addEventListener('pointermove',e=>{if(!miniDrag||miniDrag.id!==e.pointerId)return;miniDrag.moved ||=Math.hypot(e.clientX-miniDrag.sx,e.clientY-miniDrag.sy)>3;if(!miniDrag.moved)return;const p=miniPoint(e);miniIr({x:miniDrag.medio.x+p.x-miniDrag.start.x,y:miniDrag.medio.y+p.y-miniDrag.start.y});});
  function finishMini(e){if(!miniDrag||miniDrag.id!==e.pointerId)return;const d=miniDrag;miniDrag=null;if(mini.hasPointerCapture(e.pointerId))mini.releasePointerCapture(e.pointerId);if(!d.moved&&d.node&&e.type==='pointerup')focusNode(d.node);}
  mini.addEventListener('pointerup',finishMini);mini.addEventListener('pointercancel',finishMini);
  mini.addEventListener('dblclick',e=>{if(!e.target.closest('[data-mini]'))travel(fitAll);});
  renderGraph();fit();
  function connectNodes(from,to,kind='connection'){
    if(from===to||!byId.has(from)||!byId.has(to)||paths.some(link=>link.from===from&&link.to===to))return false;
    addPath(from,to,kind);linkedOutputs.add(from);linkedInputs.add(to);setNodeAppearance(state.simplified);renderCamera();return true;
  }
  return {zoomStep,visitNode,setPanel,
    getPlace(id){const n=byId.get(id);return {x:n.x,y:n.y,base:compactPositions.get(id).slice()};},
    setPlace(id,place){const n=byId.get(id);if(!n)return;n.x=place.x;n.y=place.y;compactPositions.set(id,place.base.slice());chipLayout.delete(id);if(state.simplified)layoutChips();renderCamera();},
    fit,fitAll:()=>travel(fitAll),travelFit:()=>travel(fit),reveal,focusNode,renderMini,renderGraph,renderCamera,
    screenToWorld(clientX,clientY){const rect=map.getBoundingClientRect(),c=camera();return {x:(clientX-rect.left-c.x)/c.scale,y:(clientY-rect.top-c.y)/c.scale};},
    placeNode(id,x,y){const n=byId.get(id);n.x=x;n.y=y;const base=compactPositions.get(id),lejos=aLejos(id,x,y);base[0]=lejos.x;base[1]=lejos.y;chipLayout.delete(id);renderCamera();},
    addNode(n){byId.set(n.id,n);const lejos=aLejos(n.id,n.x,n.y);compactPositions.set(n.id,[lejos.x,lejos.y,emptyProject?Math.min(n.width,220):chipWidth(n)]);chipLayout.delete(n.id);addChip(n);setNodeAppearance(state.simplified);renderCamera();},
    addLink:connectNodes,
    getLinks:()=>paths.map(({from,to,kind})=>({from,to,kind})),
    clearOutputPreview,
    removeNode(id){
      if(pendingOutput?.sourceId===id)clearOutputPreview();
      byId.delete(id);compactPositions.delete(id);chipLayout.delete(id);
      const chipIndex=chips.findIndex(item=>item.n.id===id);
      if(chipIndex>=0){chips[chipIndex].group.remove();chips.splice(chipIndex,1);}
      for(let i=paths.length-1;i>=0;i--){
        if(paths[i].from===id||paths[i].to===id){paths[i].path.remove();paths[i].hit?.remove();paths[i].thumbnail.remove();paths.splice(i,1);}
      }
      relink();
    },
    removeLink(from,to){
      const index=paths.findIndex(link=>link.from===from&&link.to===to&&link.kind!=='reading');if(index<0)return false;
      const [link]=paths.splice(index,1);dropPath(link);relink();return true;
    },
    resize(){if(!hasViewport())return;baseScale=readableScale();if(state.simplified){fitAll();return;}
      const n=centrado&&centrado.x===state.offset.x&&centrado.y===state.offset.y&&centrado.zoom===state.zoom&&byId.get(centrado.id);if(n){centerNode(n);return;}
      if(!emptyProject&&!state.offset.x&&!state.offset.y&&state.zoom===1&&map.clientWidth<1200&&byId.get('petri')){centerNode(byId.get('petri'));return;}
      renderCamera();}};
}
