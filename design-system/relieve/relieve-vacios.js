 
 
 
 
 
export const VACIO=/^Sin (punto|medición|medicion|marcador|marcadores|datos|lectura|lecturas|selección|zonas)\b/i;
export const esVacio=texto=>VACIO.test(String(texto??'').trim());

const SELECTOR='output,span,p,div,dd,td,small,strong';

function marcar(el){
 if(!el||el.nodeType!==1||!el.matches(SELECTOR))return;
  
 if(!el.children.length&&esVacio(el.textContent))el.dataset.relieveVacio='';
 else if('relieveVacio' in el.dataset)delete el.dataset.relieveVacio;
}

export function instalarVacios(doc){
 const raiz=doc?.body;if(!raiz)return ()=>{};
 for(const el of raiz.querySelectorAll(SELECTOR))marcar(el);
 const Observer=doc.defaultView.MutationObserver;
 const mo=new Observer(cambios=>{
  for(const cambio of cambios){
   const destino=cambio.target.nodeType===1?cambio.target:cambio.target.parentElement;
   marcar(destino);
   for(const nodo of cambio.addedNodes)if(nodo.nodeType===1){marcar(nodo);for(const el of nodo.querySelectorAll(SELECTOR))marcar(el);}
  }
 });
 mo.observe(raiz,{subtree:true,childList:true,characterData:true});
 return ()=>mo.disconnect();
}
