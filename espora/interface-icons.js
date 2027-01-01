 
export function installInterfaceIcons(doc){
 if(doc.documentElement.dataset.interfaceIcons)return;
 const root=doc.body;
 if(!root){doc.addEventListener('DOMContentLoaded',()=>installInterfaceIcons(doc),{once:true});return;}
 const paths={
  '←':'M19 12H5m6-6-6 6 6 6','→':'M5 12h14m-6-6 6 6-6 6',
  '↗':'M6 18 18 6M7 6h11v11','↘':'M6 6l12 12M7 18h11V7',
  '↑':'M12 19V5m-6 6 6-6 6 6','↓':'M12 5v14m-6-6 6 6 6-6',
  '▾':'m6 9 6 6 6-6','▴':'m6 15 6-6 6 6','▸':'m9 6 6 6-6 6','◂':'m15 6-6 6 6 6'
 };
 const pattern=/[←→↗↘↑↓▾▴▸◂]/;
 function replace(root){
  const walker=doc.createTreeWalker(root,4),texts=[];
  if(root.nodeType===3)texts.push(root);
  else while(walker.nextNode())texts.push(walker.currentNode);
  for(const text of texts){
   if(!pattern.test(text.data)||text.parentElement?.closest('script,style,textarea,option,svg,[contenteditable]'))continue;
   const fragment=doc.createDocumentFragment();
   for(const piece of text.data.split(/([←→↗↘↑↓▾▴▸◂])/)){
    if(!paths[piece]){fragment.append(doc.createTextNode(piece));continue;}
    const icon=doc.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('class','espora-direction-icon');icon.setAttribute('aria-hidden','true');
    const path=doc.createElementNS(icon.namespaceURI,'path');path.setAttribute('d',paths[piece]);icon.append(path);fragment.append(icon);
   }
   text.replaceWith(fragment);
  }
 }
 replace(root);
 const observer=new doc.defaultView.MutationObserver(records=>{
  for(const record of records)if(record.type==='characterData')replace(record.target);else for(const node of record.addedNodes)replace(node);
 });
 observer.observe(root,{subtree:true,childList:true,characterData:true});
 doc.documentElement.dataset.interfaceIcons='true';
}
