const pad=n=>String(n).padStart(2,'0');
const iso=date=>`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
const parse=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(...value.split('-').map((n,i)=>Number(n)-(i===1?1:0))):null;

 
export function installDatePickers(doc){
 if(doc.documentElement.dataset.esporaDatePickers)return;
 doc.documentElement.dataset.esporaDatePickers='true';
 const stylesheet=doc.createElement('link');
 stylesheet.rel='stylesheet';
 stylesheet.href=new URL('./date-picker.css',import.meta.url).href;
 doc.head.append(stylesheet);
  
  
 let popup=null,control=null,month=null,view='days';
 function close(focus=false){const previous=control;popup?.remove();popup=null;control=null;if(previous){previous.setAttribute('aria-expanded','false');previous.removeAttribute('aria-controls');if(focus&&previous.isConnected)previous.focus();}}
 function commit(value){const previous=control,changed=previous.value!==value;previous.value=value;close(true);if(changed){previous.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));previous.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));}}
 function position(){
  const box=control.getBoundingClientRect(),bounds=popup.getBoundingClientRect(),win=doc.defaultView;
  popup.style.left=Math.max(8,Math.min(box.left,win.innerWidth-bounds.width-8))+'px';
  popup.style.top=Math.max(8,Math.min(box.bottom+4+bounds.height>win.innerHeight-8?box.top-bounds.height-4:box.bottom+4,win.innerHeight-bounds.height-8))+'px';
 }
 const yearStart=year=>year-((year%12)+12)%12;
 const selectedParts=()=>{const d=parse(control.value);return d?{year:d.getFullYear(),month:d.getMonth()}:null;};
 function renderPicker(focus){
   
  popup.replaceChildren();
  const header=doc.createElement('div');header.className='espora-calendar-header';
  const year=month.getFullYear(),first=yearStart(year),selected=selectedParts(),now=new Date();
  const heading=doc.createElement('h2');heading.id='espora-calendar-title';
  const title=doc.createElement('button');title.type='button';title.className='espora-calendar-title';
  title.textContent=view==='months'?String(year):`${first} – ${first+11}`;
  title.setAttribute('aria-label',view==='months'?`Año ${year}: elegir otro año`:`Años ${first} a ${first+11}`);
  title.disabled=view==='years';title.onclick=()=>{view='years';renderPicker('title');};
  heading.append(title);header.append(heading);
  const step=view==='months'?1:12,unit=view==='months'?'Año':'Años';
  for(const [delta,label,glyph] of [[-step,unit+' anteriores','‹'],[step,unit+' siguientes','›']]){
   const button=doc.createElement('button');button.type='button';button.textContent=glyph;button.setAttribute('aria-label',view==='months'?(delta<0?'Año anterior':'Año siguiente'):label);
   button.onclick=()=>{month=new Date(year+delta,month.getMonth(),1);renderPicker(button.getAttribute('aria-label'));};header.append(button);
  }
  popup.append(header);
  const grid=doc.createElement('div');grid.className='espora-calendar-picker';grid.setAttribute('role','grid');grid.setAttribute('aria-label',view==='months'?'Meses':'Años');
  for(let i=0;i<12;i++){
   const button=doc.createElement('button');button.type='button';button.setAttribute('role','gridcell');
   if(view==='months'){
    const label=new Date(year,i,1).toLocaleDateString('es-AR',{month:'short'}).replace('.','');
    button.textContent=label;button.setAttribute('aria-label',new Date(year,i,1).toLocaleDateString('es-AR',{month:'long',year:'numeric'}));
    button.setAttribute('aria-selected',String(selected?.year===year&&selected?.month===i));button.classList.toggle('today',now.getFullYear()===year&&now.getMonth()===i);
    button.dataset.pick=String(i);button.onclick=()=>{month=new Date(year,i,1);view='days';render(iso(month));};
   }else{
    const value=first+i;button.textContent=String(value);button.setAttribute('aria-selected',String(selected?.year===value));button.classList.toggle('today',now.getFullYear()===value);
    button.dataset.pick=String(value);button.onclick=()=>{month=new Date(value,month.getMonth(),1);view='months';renderPicker(String(month.getMonth()));};
   }
   grid.append(button);
  }
  popup.append(grid);position();
  const target=focus==='title'?null:focus&&popup.querySelector(`[aria-label="${focus}"]`);
  (target||popup.querySelector(`[data-pick="${view==='months'?month.getMonth():year}"]`))?.focus({preventScroll:true});
 }
 function render(focusDate){
  if(view!=='days'){renderPicker();return;}
  popup.replaceChildren();
  const header=doc.createElement('div');header.className='espora-calendar-header';
  const heading=doc.createElement('h2');heading.id='espora-calendar-title';
  const title=doc.createElement('button');title.type='button';title.className='espora-calendar-title';title.textContent=month.toLocaleDateString('es-AR',{month:'long',year:'numeric'});
  title.setAttribute('aria-label',title.textContent+': elegir mes y año');title.onclick=()=>{view='months';renderPicker();};
  heading.append(title);header.append(heading);
  for(const [delta,label,glyph] of [[-1,'Mes anterior','‹'],[1,'Mes siguiente','›']]){
   const button=doc.createElement('button');button.type='button';button.textContent=glyph;button.setAttribute('aria-label',label);
   button.onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+delta,1);render();popup.querySelector(`[aria-label="${label}"]`).focus();};header.append(button);
  }
  popup.append(header);
  const week=doc.createElement('div');week.className='espora-calendar-week';week.setAttribute('aria-hidden','true');
  for(const day of ['LU','MA','MI','JU','VI','SA','DO']){const text=doc.createElement('span');text.textContent=day;week.append(text);}popup.append(week);
  const grid=doc.createElement('div');grid.className='espora-calendar-days';grid.setAttribute('role','grid');grid.setAttribute('aria-label','Días del mes');
  const start=new Date(month.getFullYear(),month.getMonth(),1-((month.getDay()+6)%7)),today=iso(new Date());
  for(let i=0;i<42;i++){
   const date=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),value=iso(date),button=doc.createElement('button');
   button.type='button';button.textContent=date.getDate();button.dataset.date=value;button.setAttribute('role','gridcell');button.setAttribute('aria-label',date.toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'}));button.setAttribute('aria-selected',String(value===control.value));
   button.classList.toggle('outside-month',date.getMonth()!==month.getMonth());button.classList.toggle('today',value===today);
   button.disabled=Boolean(control.min&&value<control.min||control.max&&value>control.max);button.tabIndex=-1;button.onclick=()=>commit(value);grid.append(button);
  }
  popup.append(grid);
  const footer=doc.createElement('div');footer.className='espora-calendar-footer';
  for(const [label,value] of [['Borrar',''],['Hoy',today]]){const button=doc.createElement('button');button.type='button';button.textContent=label;button.disabled=value?Boolean(control.min&&value<control.min||control.max&&value>control.max):control.required;button.onclick=()=>commit(value);footer.append(button);}popup.append(footer);
  position();
  if(focusDate)popup.querySelector(`[data-date="${focusDate}"]:not(:disabled)`)?.focus({preventScroll:true});
 }
 function open(input){
  if(control===input){close(true);return;}close();
  doc.dispatchEvent(new doc.defaultView.CustomEvent('espora:date-picker-open'));
  control=input;view='days';const selected=parse(input.value)||parse(input.dataset.default)||new Date();month=new Date(selected.getFullYear(),selected.getMonth(),1);
  popup=doc.createElement('div');popup.className='espora-calendar';popup.id='espora-calendar';popup.setAttribute('role','dialog');popup.setAttribute('aria-labelledby','espora-calendar-title');
  input.setAttribute('aria-expanded','true');input.setAttribute('aria-controls',popup.id);doc.body.append(popup);render(iso(selected));
 }
 doc.addEventListener('pointerdown',event=>{const input=event.target.closest('input[type=date]');if(input&&!input.disabled&&!input.readOnly){event.preventDefault();open(input);}else if(popup&&!popup.contains(event.target))close();},true);
 doc.addEventListener('click',event=>{if(event.target.matches('input[type=date]'))event.preventDefault();},true);
 doc.addEventListener('keydown',event=>{
  const input=event.target.closest('input[type=date]');
  if(input&&!input.disabled&&!input.readOnly&&['Enter',' ','ArrowDown'].includes(event.key)){event.preventDefault();open(input);return;}
  if(!popup)return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
  if(event.key==='Tab'){close(true);return;}
  const current=event.target.closest('[data-date]');if(!current)return;
  let next=parse(current.dataset.date);
  const steps={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
  if(event.key in steps)next.setDate(next.getDate()+steps[event.key]);
  else if(['PageUp','PageDown'].includes(event.key)){const day=next.getDate();next.setDate(1);next.setMonth(next.getMonth()+(event.key==='PageUp'?-1:1)*(event.shiftKey?12:1));next.setDate(Math.min(day,new Date(next.getFullYear(),next.getMonth()+1,0).getDate()));}
  else if(event.key==='Home')next.setDate(1);
  else if(event.key==='End')next=new Date(next.getFullYear(),next.getMonth()+1,0);
  else return;
  event.preventDefault();event.stopPropagation();const value=iso(next);if(control.min&&value<control.min||control.max&&value>control.max)return;
  month=new Date(next.getFullYear(),next.getMonth(),1);render(value);
 },true);
 doc.addEventListener('scroll',event=>{if(popup&&!popup.contains(event.target))close();},true);
 doc.addEventListener('wheel',event=>{if(popup&&!popup.contains(event.target))close();},true);
 doc.defaultView.addEventListener('resize',()=>close());doc.defaultView.addEventListener('blur',()=>close());
}
