 
 
 
 
import {findField} from '/espora-prototype/mapa-nodos/project-store.js';
export const linked=(key,text='—',always=false)=>`<span data-link="${key}"${always?' data-link-always':''}>${text}</span>`;
const FORMATS={'petri-shape':v=>`Placa ${v.toLowerCase()}`};
export function applyLinkedFields(){
  const fields=window.esporaFields||{};
  for(const el of document.querySelectorAll('[data-link]')){
    el.dataset.original??=el.textContent;
    const entry=findField(fields,el.dataset.link),value=entry&&String(entry.value).trim()?entry.value:null;
     
    const nuevo=window.esporaProject==='new';
    const show=value!==null&&(nuevo||el.hasAttribute('data-link-always')||value!==entry.default);
    el.textContent=show?(FORMATS[el.dataset.link]?.(value)||value):nuevo?(el.dataset.vacio||'—'):el.dataset.original;
  }
   
  for(const el of document.querySelectorAll('[data-demo-only]'))el.hidden=window.esporaProject==='new';
   
  for(const el of document.querySelectorAll('[data-origin-row]'))el.hidden=window.esporaProject==='new'&&!el.dataset.nodeId;
}
window.addEventListener('espora-fields',applyLinkedFields);
