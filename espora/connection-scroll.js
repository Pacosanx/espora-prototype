 
export function installConnectionScrolling(doc){
 const selector='.unified-connections-scroll,.viewer-inputs-scroll,.context-bar .connections';
 for(const scroll of doc.querySelectorAll(selector)){
  scroll.classList.add('connection-drag-scroll');
  scroll.tabIndex=0;scroll.setAttribute('aria-label','Conexiones del visualizador · arrastrar para recorrer');
   
  if(!scroll.dataset.bordes){
   scroll.dataset.bordes='true';
   const marcar=()=>{const resto=scroll.scrollWidth-scroll.clientWidth;scroll.classList.toggle('hay-antes',resto>1&&scroll.scrollLeft>1);scroll.classList.toggle('hay-mas',resto>1&&scroll.scrollLeft<resto-1);scroll.title=resto>1?'Arrastrar para recorrer · Flechas para desplazar':'';};
   scroll.addEventListener('scroll',marcar,{passive:true});new (doc.defaultView.ResizeObserver)(marcar).observe(scroll);
   new (doc.defaultView.MutationObserver)(marcar).observe(scroll,{childList:true,subtree:true,characterData:true});marcar();
  }
 }
 if(doc.documentElement.dataset.connectionScrolling)return;
 doc.documentElement.dataset.connectionScrolling='true';
 const link=doc.createElement('link');link.rel='stylesheet';link.href='/espora-prototype/design-system/components/connection-scroll.css';link.dataset.connectionScrollStyles='true';doc.head.append(link);
 let drag=null,suppress=null;
 doc.addEventListener('pointerdown',event=>{
  suppress=null;
  const scroll=event.target.closest(selector);
  if(event.button!==0||!scroll||scroll.scrollWidth<=scroll.clientWidth+1)return;
  event.preventDefault();
  scroll.focus({preventScroll:true});
  drag={scroll,id:event.pointerId,x:event.clientX,y:event.clientY,left:scroll.scrollLeft,moved:false};
 },true);
 doc.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id)return;
  const dx=event.clientX-drag.x;
  if(!drag.moved){if(Math.abs(dx)<5||Math.abs(dx)<Math.abs(event.clientY-drag.y))return;drag.moved=true;drag.scroll.setPointerCapture(drag.id);drag.scroll.classList.add('is-dragging');}
  event.preventDefault();drag.scroll.scrollLeft=drag.left-dx;
 },{capture:true,passive:false});
 function finish(event){
  if(!drag||event.pointerId!==drag.id)return;
  const ended=drag;drag=null;ended.scroll.classList.remove('is-dragging');
  if(ended.scroll.hasPointerCapture(ended.id))ended.scroll.releasePointerCapture(ended.id);
  if(ended.moved&&event.type==='pointerup')suppress=ended.scroll;
 }
 doc.addEventListener('pointerup',finish,true);doc.addEventListener('pointercancel',finish,true);
 doc.addEventListener('click',event=>{if(suppress&&suppress.contains(event.target)){event.preventDefault();event.stopImmediatePropagation();}suppress=null;},true);
 doc.addEventListener('keydown',event=>{
  if(!event.target.matches(selector))return;
  const scroll=event.target,steps={ArrowLeft:-120,ArrowRight:120};
  if(event.key in steps){event.preventDefault();scroll.scrollLeft+=steps[event.key];}
  else if(event.key==='Home'||event.key==='End'){event.preventDefault();scroll.scrollLeft=event.key==='Home'?0:scroll.scrollWidth;}
 },true);
}
