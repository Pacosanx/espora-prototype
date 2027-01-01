 
export const DEFAULT_FRUITING_OPENING=Object.freeze({enabled:true,height:.65563545,angle:0,sizeMm:30});
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const finite=(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback;
export function normalizeFruitingOpening(value={},fallback=DEFAULT_FRUITING_OPENING){
  return {
    enabled:typeof value.enabled==='boolean'?value.enabled:fallback.enabled,
    height:clamp(finite(value.height,fallback.height),.15,.83),
    angle:((finite(value.angle,fallback.angle)%360)+360)%360,
    sizeMm:clamp(finite(value.sizeMm,fallback.sizeMm),10,100)
  };
}
export function installFruitingOpening(root,{emit=()=>{},onValues=()=>{},pending=false}){
  const card=root.querySelector('.fruiting-opening');
  if(!card)return null;
  if(card.openingController)return card.openingController;
  card.dataset.moduleKind='editable';
  const controls=Object.fromEntries([...card.querySelectorAll('[data-opening-control]')].map(control=>[control.dataset.openingControl,control]));
  let opening={...DEFAULT_FRUITING_OPENING,enabled:pending?false:true},configured=!pending;
  const diagram=card.querySelector('[data-opening-diagram]');
  const format=value=>Number(value.toFixed(1)).toLocaleString('es-AR',{maximumFractionDigits:1,useGrouping:false});
  function draw(){
    for(const range of card.querySelectorAll('[data-opening-range]'))range.value=range.dataset.openingRange==='height'?opening.height*100:opening[range.dataset.openingRange];
    const x=18+104*opening.angle/360,y=82-70*opening.height;
    for(const dot of card.querySelectorAll('[data-opening-dot],[data-opening-center]')){dot.setAttribute('cx',x);dot.setAttribute('cy',y);}
    for(const dot of card.querySelectorAll('[data-opening-dot],[data-opening-center]'))dot.style.display=configured?'':'none';
    const radius=opening.sizeMm/7;
    card.querySelector('[data-opening-dot]')?.setAttribute('r',radius);
    card.querySelector('[data-opening-center]')?.setAttribute('r',Math.min(2,radius*.3));
    diagram?.setAttribute('aria-label',`Abertura: altura ${format(opening.height*100)} %, alrededor ${format(opening.angle)} grados. Arrastrar o usar las flechas`);
  }
  function render(){
    if(!configured){draw();return;}
    if(controls.enabled)controls.enabled.checked=opening.enabled;
    controls.height.value=format(opening.height*100);
    controls.angle.value=format(opening.angle);
    controls.sizeMm.value=format(opening.sizeMm);
    card.dataset.openingEnabled=String(opening.enabled);
    card.dataset.openingHeight=String(opening.height);
    card.dataset.openingAngle=String(opening.angle);
    card.dataset.openingSizeMm=String(opening.sizeMm);
    draw();
    onValues(Object.fromEntries(Object.values(controls).filter(control=>control.dataset.field).map(control=>[control.dataset.field,control.value])));
  }
  function commit(control){
    const key=control.dataset.openingControl;
    let value=key==='enabled'?control.checked:Number(control.value.replace(',','.'));
    if(key!=='enabled'&&(!control.value.trim()||!Number.isFinite(value)))return;
    if(key==='height')value/=100;
    const next=normalizeFruitingOpening({...opening,...(!configured?{enabled:true}:{}),[key]:value},opening);
    if(configured&&Object.keys(next).every(key=>next[key]===opening[key]))return;
    configured=true;
    opening=next;
    card.dataset.openingEnabled=String(opening.enabled);
    card.dataset.openingHeight=String(opening.height);
    card.dataset.openingAngle=String(opening.angle);
    card.dataset.openingSizeMm=String(opening.sizeMm);
    draw();
    emit('fruiting-opening-change',{nodeId:root.dataset.id||'substrate3',opening:{...opening}});
  }
  card.addEventListener('input',event=>{
    const range=event.target.closest('[data-opening-range]');
    if(range){const control=controls[range.dataset.openingRange];control.value=range.value;commit(control);render();return;}
    const control=event.target.closest('[data-opening-control]');if(control)commit(control);
  });
  card.addEventListener('change',event=>{const control=event.target.closest('[data-opening-control]');if(control){commit(control);render();}});
  function locate(event){
    const box=diagram.getBoundingClientRect(),x=(event.clientX-box.left)*140/box.width,y=(event.clientY-box.top)*100/box.height;
    controls.height.value=String(clamp((82-y)/70,.15,.83)*100);
    controls.angle.value=String(clamp((x-18)/104,0,359/360)*360);
    commit(controls.height);commit(controls.angle);render();
  }
  diagram?.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();event.stopPropagation();diagram.setPointerCapture(event.pointerId);diagram.focus({preventScroll:true});locate(event);});
  diagram?.addEventListener('pointermove',event=>{if(diagram.hasPointerCapture(event.pointerId)){event.stopPropagation();locate(event);}});
  for(const type of ['pointerup','pointercancel'])diagram?.addEventListener(type,event=>{if(diagram.hasPointerCapture(event.pointerId))diagram.releasePointerCapture(event.pointerId);});
  diagram?.addEventListener('keydown',event=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    const height=event.key==='ArrowUp'||event.key==='ArrowDown',key=height?'height':'angle',delta=(event.key==='ArrowUp'||event.key==='ArrowRight'?1:-1)*(event.shiftKey?10:1);
    controls[key].value=String((height?opening.height*100:opening.angle)+delta);commit(controls[key]);render();
  });
  render();
  return card.openingController={getOpening:()=>({...opening}),setOpening(value){configured=true;opening=normalizeFruitingOpening(value,opening);render();},focus(options={preventScroll:true}){diagram?.focus(options);}};
}
