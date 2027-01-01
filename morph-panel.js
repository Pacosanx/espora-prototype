 
 
 
export const MAX_MODELED=7;
const TRAIT={stipeLength:'largo del pie',stipeWidth:'grosor del pie',capDiameter:'sombrero',count:'cantidad'};
const CONDITION={co2:'CO₂',humidity:'humedad',light:'luz',temperature:'temperatura'};
const UNIT={co2:'ppm',humidity:'%',light:'lx',temperature:'°C'};
const fmt=(n,d=1)=>Number(n).toLocaleString('es-AR',{maximumFractionDigits:d});
const escape=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

 
export function morphNotes(m,{bag=false}={}){
  if(!m)return [];
  const notes=[];
  if(bag)notes.push('La bolsa 3D conserva el tamaño del modelo: la cantidad de sustrato del nodo se aplica a la cantidad y el tamaño de las setas, no a la bolsa.');
  if(m.count>MAX_MODELED)notes.push(`La cantidad es ${m.count} setas; el modelo 3D muestra hasta ${MAX_MODELED}.`);
  if(m.shape&&m.shape!=='Ostra')notes.push(`Forma ${m.shape.toLowerCase()}: se registra como dato; el modelo 3D conserva la forma de ostra y solo cambia el tamaño.`);
  notes.push('Son los rasgos esperados en la seta adulta. Las medidas morfológicas se toman del modelo 3D en el instante elegido y pueden diferir.');
  notes.push(...(m.notes||[]));
  return notes;
}
export function installMorphPanel(options={}){
  const root=document.getElementById('modules-panel');if(!root||root.querySelector('[data-morph-panel]'))return;
  const section=document.createElement('details');section.className='section module-section';section.open=true;section.dataset.morphPanel='true';section.hidden=true;
  section.innerHTML='<summary>MORFOLOGÍA · REGLAS SIMULADAS</summary><div class="module-body substrate-readings"><div id="morph-traits"></div><ul id="morph-drivers" class="module-note"></ul><p id="module-propagation" class="module-note"></p></div>';
  root.prepend(section);
  const datum=(label,id,value)=>`<div class="datum"><span>${label}</span><output id="${id}">${escape(value)}</output></div>`;
  const render=()=>{
    const m=window.esporaMorfologia;section.hidden=!m;if(!m)return;
    const shown=Math.min(MAX_MODELED,m.count);
    section.querySelector('#morph-traits').innerHTML=datum('Largo del pie','morph-stipe-length',fmt(m.stipeLength)+' mm')+datum('Grosor del pie','morph-stipe-width',fmt(m.stipeWidth)+' mm')+datum('Diámetro del sombrero','morph-cap',fmt(m.capDiameter)+' mm')+datum('Forma del sombrero','morph-shape',m.shape)+datum('Cantidad de setas','morph-count',String(m.count))+datum('Setas en el modelo 3D','morph-shown',String(shown))+datum('Sustrato','morph-substrate',`${m.substrate.type} · ${fmt(m.substrate.kg,2)} kg`);
    section.querySelector('#morph-drivers').innerHTML=m.drivers.length?m.drivers.map(d=>`<li>${escape(CONDITION[d.condition]||d.condition)}${d.value!==null&&UNIT[d.condition]?` ${fmt(d.value)} ${UNIT[d.condition]}`:''} → ${TRAIT[d.trait]||d.trait} ×${fmt(d.factor,2)}</li>`).join(''):'<li>Condiciones de referencia: rasgos base de la cepa.</li>';
    section.querySelector('#module-propagation').textContent=morphNotes(m,options).join(' ');
  };
  window.addEventListener('espora-morfologia',render);render();
}
