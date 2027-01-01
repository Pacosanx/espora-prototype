 
export function inspectorVisible(element){
 for(let node=element;node;node=node.parentElement){
  if(node.hidden||(node.tagName==='DETAILS'&&!node.open))return false;
 }
 return true;
}
