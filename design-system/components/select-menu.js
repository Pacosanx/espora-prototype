 
export function installSelectMenus(doc){
 if(doc.documentElement.dataset.esporaSelectMenus)return;
 doc.documentElement.dataset.esporaSelectMenus='true';
 const stylesheet=doc.createElement('link');
 stylesheet.rel='stylesheet';
 stylesheet.href=new URL('./select-menu.css',import.meta.url).href;
 doc.head.append(stylesheet);
 let popup=null,select=null,openedAt=0;
  
 function place(){
  if(!popup||!select)return;
  const box=select.getBoundingClientRect();popup.style.maxHeight='';
  const below=doc.defaultView.innerHeight-box.bottom-12,above=box.top-12;
  const upward=popup.scrollHeight>below&&above>below;
  popup.style.maxHeight=Math.max(48,Math.min(320,upward?above:below))+'px';
  const bounds=popup.getBoundingClientRect();
  popup.style.left=Math.max(8,Math.min(box.left,doc.defaultView.innerWidth-bounds.width-8))+'px';
  popup.style.top=(upward?box.top-bounds.height-4:box.bottom+4)+'px';
 }
 function close(focus=false){const previous=select;popup?.remove();popup=null;select=null;if(previous){previous.setAttribute('aria-expanded','false');previous.removeAttribute('aria-controls');if(focus&&previous.isConnected)previous.focus();}}
 function open(control){
  if(select===control){close(true);return;}
  close();select=control;
  popup=doc.createElement('div');popup.className='espora-select-menu';popup.id='espora-select-options';popup.setAttribute('role','listbox');popup.setAttribute('aria-label',control.getAttribute('aria-label')||control.labels?.[0]?.textContent||'Opciones');
  control.setAttribute('aria-expanded','true');control.setAttribute('aria-controls',popup.id);
  let group=null;
  const editable=control.tagName==='INPUT';
  const options=editable?[...(doc.getElementById(control.dataset.choiceList)?.options||[])]:[...control.options];
  options.forEach((option,index)=>{
   if(option.hidden)return;
   const parent=option.parentElement;
   if(parent.tagName==='OPTGROUP'&&parent!==group){group=parent;const heading=doc.createElement('div');heading.className='espora-option-group';heading.textContent=parent.label;popup.append(heading);}
   const item=doc.createElement('button');item.type='button';item.className='espora-option';item.setAttribute('role','option');item.setAttribute('aria-selected',String(editable?control.value===option.value:index===control.selectedIndex));item.textContent=option.label||option.value;item.disabled=option.disabled||parent.disabled;item.tabIndex=-1;
   item.onclick=()=>{const changed=control.value!==option.value;control.value=option.value;close(true);if(changed){control.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));control.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));}};
   if(!option.value)item.dataset.placeholder='true';
   popup.append(item);
  });
  if(editable){
   const edit=doc.createElement('button');edit.type='button';edit.className='espora-option';edit.textContent='Escribir otro valor…';edit.tabIndex=-1;
   edit.onclick=()=>{close(true);control.select();};popup.append(edit);
  }
  popup.style.minWidth=Math.max(156,control.getBoundingClientRect().width)+'px';
  doc.body.append(popup);
  place();openedAt=doc.defaultView.performance.now();
  (popup.querySelector('[aria-selected=true]:not(:disabled)')||popup.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
 }
 doc.addEventListener('pointerdown',event=>{
  const control=event.target.closest('select,input[data-choice-list]');
  if(control&&!control.disabled&&!control.multiple&&(control.tagName==='INPUT'||control.size<=1)){event.preventDefault();open(control);}
  else if(popup&&!popup.contains(event.target))close();
 },true);
 doc.addEventListener('keydown',event=>{
  const control=event.target.closest('select,input[data-choice-list]');
  const keys=control?.tagName==='INPUT'?['ArrowDown','ArrowUp']:['Enter',' ','ArrowDown','ArrowUp'];
  if(control&&!control.disabled&&!control.multiple&&(control.tagName==='INPUT'||control.size<=1)&&keys.includes(event.key)){event.preventDefault();open(control);return;}
  if(!popup)return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
  if(event.key==='Tab'){close(true);return;}
  const items=[...popup.querySelectorAll('button:not(:disabled)')],current=items.indexOf(doc.activeElement);
  let next=-1;
  if(event.key==='ArrowDown')next=(current+1)%items.length;
  if(event.key==='ArrowUp')next=(current-1+items.length)%items.length;
  if(event.key==='Home')next=0;
  if(event.key==='End')next=items.length-1;
  if(event.key.length===1&&event.key!==' ')next=items.findIndex((item,i)=>i>current&&item.textContent.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()));
  if(next>=0){event.preventDefault();items[next]?.focus();}
 },true);
  
  
 doc.addEventListener('scroll',event=>{if(!popup||popup.contains(event.target))return;if(doc.defaultView.performance.now()-openedAt<500){place();return;}close();},true);
 doc.addEventListener('wheel',event=>{if(popup&&!popup.contains(event.target))close();},true);
 doc.addEventListener('espora:date-picker-open',()=>close());
 doc.defaultView.addEventListener('resize',()=>close());
 doc.defaultView.addEventListener('blur',()=>close());
}
