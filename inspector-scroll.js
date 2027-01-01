 
export function installInspectorScrolling(scroll){
 const frame=scroll.closest('.inspector-scroll-frame');
 const bar=document.createElement('div');bar.className='inspector-scrollbar';
 const arrows=[-1,1].map(direction=>{
  const button=document.createElement('button');button.type='button';
  button.className=`inspector-scroll-arrow ${direction<0?'scroll-up':'scroll-down'}`;
  button.setAttribute('aria-label',`Desplazar inspector hacia ${direction<0?'arriba':'abajo'}`);
  button.addEventListener('click',()=>scroll.scrollTop+=direction*40);
  frame.append(button);return button;
 });
 scroll.id=scroll.id||'inspector-content';
 bar.setAttribute('role','scrollbar');bar.setAttribute('aria-controls',scroll.id);
 bar.setAttribute('aria-label','Desplazamiento del inspector');bar.setAttribute('aria-orientation','vertical');
 bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');frame.append(bar);
 let pending=0;
 let maxScroll=0,travel=0,drag=null;
 const update=()=>{
  pending=0;
  const fits=scroll.clientHeight>0&&scroll.scrollHeight<=scroll.clientHeight+1;
  frame.classList.toggle('scroll-fits',fits);
  const height=scroll.clientHeight;maxScroll=Math.max(0,scroll.scrollHeight-height);
  const inset=arrows[0].offsetHeight,track=Math.max(0,height-inset-arrows[1].offsetHeight);
  const thumb=Math.min(track,Math.max(24,track*height/Math.max(1,height,scroll.scrollHeight)));
  travel=track-thumb;
  const ratio=maxScroll?Math.max(0,Math.min(maxScroll,scroll.scrollTop))/maxScroll:0,top=inset+ratio*travel;
  frame.style.setProperty('--inspector-scrollbar-height',`${thumb}px`);
  frame.style.setProperty('--inspector-scrollbar-top',`${top}px`);
  bar.setAttribute('aria-valuenow',String(Math.round(ratio*100)));
  bar.setAttribute('aria-disabled',String(fits));bar.tabIndex=fits?-1:0;
  arrows[0].disabled=fits||scroll.scrollTop<=0;
  arrows[1].disabled=fits||scroll.scrollTop>=maxScroll-1;
 };
 const schedule=()=>{if(!pending)pending=requestAnimationFrame(update);};
 bar.addEventListener('pointerdown',e=>{
  if(e.button!==0||!maxScroll||!travel)return;
  e.preventDefault();bar.focus({preventScroll:true});
  drag={y:e.clientY,top:scroll.scrollTop};bar.setPointerCapture(e.pointerId);
 });
 bar.addEventListener('pointermove',e=>{if(drag)scroll.scrollTop=drag.top+(e.clientY-drag.y)/travel*maxScroll;});
 bar.addEventListener('lostpointercapture',()=>drag=null);
 bar.addEventListener('pointerup',e=>{drag=null;if(bar.hasPointerCapture(e.pointerId))bar.releasePointerCapture(e.pointerId);});
 bar.addEventListener('wheel',e=>{if(maxScroll&&e.deltaY){e.preventDefault();scroll.scrollTop+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?scroll.clientHeight:1);}},{passive:false});
 bar.addEventListener('keydown',e=>{
  const moves={ArrowUp:-40,ArrowDown:40,PageUp:-scroll.clientHeight,PageDown:scroll.clientHeight,' ':e.shiftKey?-scroll.clientHeight:scroll.clientHeight,Home:-scroll.scrollHeight,End:scroll.scrollHeight};
  if(e.key in moves){e.preventDefault();scroll.scrollTop+=moves[e.key];}
 });
 const resize=new ResizeObserver(schedule);
 scroll.addEventListener('scroll',schedule,{passive:true});
 resize.observe(scroll);
 const observed=new Set();
 const observeContents=()=>{
  for(const child of observed)if(child.parentElement!==scroll){resize.unobserve(child);observed.delete(child);}
  for(const child of scroll.children)if(!observed.has(child)){resize.observe(child);observed.add(child);}
  schedule();
 };
 observeContents();
  
 const children=new MutationObserver(observeContents);
 children.observe(scroll,{childList:true});
}
