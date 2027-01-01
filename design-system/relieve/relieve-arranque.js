 
 
 
 
import {instalarRelieveMapa,instalarVistasPrevias} from './relieve-dom.js';

const doc=document,raiz=doc.documentElement;
const hayNodos=()=>doc.querySelector('#nodes .node');
const hayMapa=()=>doc.getElementById('nodes')&&doc.getElementById('connections')&&doc.getElementById('world');

async function arrancar(){
   
   
  const vacio=()=>raiz.dataset.projectState==='new';
  for(let i=0;i<120&&!(hayMapa()&&(hayNodos()||vacio()));i++)await new Promise(r=>setTimeout(r,50));
  if(!hayMapa())return;
  await doc.fonts.ready;
  window.__relieve=instalarRelieveMapa(doc);
  instalarVistasPrevias(doc);   
  raiz.dataset.relieveArranque='hecho';
  doc.dispatchEvent(new Event('relieve-listo'));
}
arrancar().catch(error=>{console.error('Relieve no pudo instalarse en el mapa',error);raiz.dataset.relieveArranque='error';});
