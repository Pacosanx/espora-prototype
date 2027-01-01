 
import {nodeChart} from './node-charts.js';
import {INOCULOS} from './base-de-datos/componentes.js';
 
 
const profile=type=>({viability:INOCULOS[type].valor.viability,growth:[...INOCULOS[type].valor.growth],origen:INOCULOS[type].origen,fuente:INOCULOS[type].fuente});
export const inoculumTypes=[
 {type:'Tejido de carpóforo',image:'./assets/inoculum-tissue.svg',status:'Activa',...profile('Tejido de carpóforo')},
 {type:'Micelio vegetativo',image:'./assets/inoculum-vegetative-mycelium.png',status:'Activa',...profile('Micelio vegetativo')},
 {type:'Esporas',image:'./assets/inoculum-spores.svg',status:'Por germinar',...profile('Esporas')}
];

export function updateInoculumReadings(root){
 if(root.classList.contains('new-node-designed'))return;
 const control=root.querySelector('.inoculum-preview')?.closest('.module').querySelector('select[data-field]');
 if(!control)return;
 const sample=inoculumTypes.find(item=>item.type===control.value);
 for(const card of root.querySelectorAll('.viability,[data-module="viability"]')){
  if(card.classList.contains('catalog-module'))continue;
  const value=sample?`${sample.viability} %`:'—',fill=sample?.viability||0;
  const metric=card.querySelector('.metric');if(metric){metric.textContent=value;metric.setAttribute('aria-live','polite');}
  const status=card.querySelector('.row output');if(status)status.textContent=sample?`${sample.status} · ilustrativa`:'Sin datos';
  const bar=card.querySelector('.meter');if(bar){
   bar.setAttribute('role','meter');bar.setAttribute('aria-label','Viabilidad ilustrativa del inóculo');
   bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');
   if(sample)bar.setAttribute('aria-valuenow',String(fill));else bar.removeAttribute('aria-valuenow');
   bar.setAttribute('aria-valuetext',sample?`${value} · ${sample.type}`:'Sin datos');
   bar.querySelector('i')?.style.setProperty('width',`${fill}%`);
  }
  card.style.setProperty('--meter-fill',`${fill}%`);
  card.title=sample?`Lectura ilustrativa para ${sample.type}`:'Seleccioná un tipo de inóculo';
 }
 for(const card of root.querySelectorAll('.growth-rate,[data-module="growth-rate"]')){
  if(card.classList.contains('catalog-module'))continue;
  const plotWidth=card.classList.contains('added-reading-module')&&card.clientWidth?Math.max(160,card.clientWidth-24):400;
  const chart=nodeChart('growth','',{rates:sample?.growth||null,plotWidth});
  const current=card.querySelector('.node-chart');
  if(current)current.outerHTML=chart;
  else{card.querySelector('.metric-body')?.remove();card.insertAdjacentHTML('beforeend',chart);}
  card.title=sample?`Tasa ilustrativa para ${sample.type}`:'Seleccioná un tipo de inóculo';
 }
}

export function inoculumPreview({pending=false,newNode=false}={}){
 return `<div class="inoculum-preview${newNode?' new-node-visual':''}">
  <button type="button" class="prev inoculum-arrow" data-inoculum-step="-1" aria-label="Tipo de inóculo anterior"><img src="./assets/figma/d6abc.svg" alt="" draggable="false"></button>
  <img class="tissue" src="${inoculumTypes[0].image}" alt="${inoculumTypes[0].type}" draggable="false"${pending?' data-autocomplete-image hidden':''}>
  <span class="inoculum-empty" data-relieve-vacio hidden>Elegí un tipo de inóculo</span>
  <button type="button" class="next inoculum-arrow" data-inoculum-step="1" aria-label="Tipo de inóculo siguiente"><img src="./assets/figma/2c373.svg" alt="" draggable="false"></button>
 </div>`;
}

export function installInoculumControls(root){
 for(const preview of root.querySelectorAll('.inoculum-preview')){
  const control=preview.closest('.module').querySelector('select[data-field]');
  const image=preview.querySelector('.tissue');if(!control||!image)continue;
  const update=()=>{
   const sample=inoculumTypes.find(item=>item.type===control.value);
   image.hidden=!sample;preview.dataset.inoculumType=sample?.type||'';
    
   const empty=preview.querySelector('.inoculum-empty');if(empty)empty.hidden=Boolean(sample);
   if(sample){image.src=sample.image;image.alt=sample.type;}
   updateInoculumReadings(root);
  };
  control.addEventListener('input',update);control.addEventListener('change',update);
  for(const button of preview.querySelectorAll('[data-inoculum-step]'))button.onclick=()=>{
   const step=Number(button.dataset.inoculumStep),current=inoculumTypes.findIndex(item=>item.type===control.value);
   const next=current<0?(step>0?0:inoculumTypes.length-1):(current+step+inoculumTypes.length)%inoculumTypes.length;
   control.value=inoculumTypes[next].type;
   const Event=control.ownerDocument.defaultView.Event;
   control.dispatchEvent(new Event('input',{bubbles:true}));control.dispatchEvent(new Event('change',{bubbles:true}));
  };
  update();
 }
}
