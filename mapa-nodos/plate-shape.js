 
 
const DISHES={Circular:'empty-dish.png',Cuadrada:'empty-dish-cuadrada.svg',Rectangular:'empty-dish-rectangular.svg'};
export const dishImage=shape=>DISHES[String(shape||'').trim()]||DISHES.Circular;
export function syncDishShape(node){
 const field=node.querySelector('[data-field$="petri-shape"]');if(!field)return;
 const shape=field.value||'Circular',file=dishImage(shape);
 for(const image of node.querySelectorAll('img[src*="empty-dish"]')){
  if(!image.getAttribute('src').endsWith(file))image.setAttribute('src',image.getAttribute('src').replace(/empty-dish[^/]*$/,file));
  image.alt=`Placa de Petri vacía · ${shape.toLowerCase()}`;image.closest('.empty-dish,.new-node-dish')?.setAttribute('data-shape',shape);
 }
}
export function installDishShapes(root=document){
 const all=()=>root.querySelectorAll('.node').forEach(syncDishShape);
 root.addEventListener('change',event=>{if(event.target.matches?.('[data-field$="petri-shape"]'))syncDishShape(event.target.closest('.node'));},true);
 root.addEventListener('input',event=>{if(event.target.matches?.('[data-field$="petri-shape"]'))syncDishShape(event.target.closest('.node'));},true);
  
 let pending=0;new MutationObserver(()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(all);}).observe(root.body||root,{childList:true,subtree:true});
 all();
}
