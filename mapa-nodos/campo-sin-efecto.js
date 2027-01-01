 
 
 
 
 
import {notaDeCampo,notaDePropiedad,CAMPOS_SIN_EFECTO} from './base-de-datos/dependencias.js';

const DURACION=4200;

function rotuloDe(input){
 const doc=input.ownerDocument;
 return ((input.id&&doc.querySelector(`label[for="${CSS.escape(input.id)}"]`))||input.closest('.row')?.querySelector('label'))?.textContent.trim()||input.getAttribute('aria-label')||'';
}
 
 
function notaPara(input,propiedades){
 const clave=input.dataset.field||'';
 const directa=notaDeCampo(clave);if(directa||!propiedades)return directa;
 const copia=Object.keys(CAMPOS_SIN_EFECTO).find(base=>clave.endsWith(`-${base}`));
 if(copia)return notaDeCampo(copia);
 return /-properties-\d+$/.test(clave)?notaDePropiedad(rotuloDe(input)):null;
}

export function installFieldEffectNotes(root,{propiedades=true}={}){
 const preparar=input=>{
  const nota=notaPara(input,propiedades);if(!nota)return null;
  input.dataset.sinEfecto=nota.clase;
  input.setAttribute('aria-description',`${nota.texto} ${nota.motivo}`);
  const label=input.id&&root.ownerDocument.querySelector(`label[for="${CSS.escape(input.id)}"]`);if(label)label.title=nota.motivo;
  return nota;
 };
 for(const input of root.querySelectorAll('[data-field]'))preparar(input);
 let timer=0;
 const avisar=event=>{
  const input=event.target.closest?.('[data-field]');if(!input)return;
   
  const nota=notaPara(input,propiedades),row=input.closest('.row');if(!nota||!row)return;
  if(!input.dataset.sinEfecto)preparar(input);
   
  let aviso=row.querySelector(':scope > .field-effect-note');
  if(!aviso){
   aviso=root.ownerDocument.createElement('p');
   aviso.className='module-note field-effect-note';aviso.setAttribute('role','status');aviso.hidden=true;
   row.classList.add('has-field-effect-note');row.append(aviso);
  }
  for(const other of root.querySelectorAll('.field-effect-note'))if(other!==aviso)other.hidden=true;
  aviso.textContent=nota.detalle?`${nota.texto} ${nota.detalle}`:nota.texto;aviso.title=nota.motivo;aviso.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>{aviso.hidden=true;},DURACION);
 };
 root.addEventListener('input',avisar);root.addEventListener('change',avisar);
}
