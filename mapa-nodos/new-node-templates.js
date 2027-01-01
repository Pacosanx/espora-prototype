import {getCatalogNode} from './node-catalog.js';
import {renderCatalogModule,moduleDefinition,moduleCardHeight} from './catalog-module-content.js';
import {buildDesignedTemplate} from './designed-node-templates.js';

export function createNewNodeDefinition(name,category,id,x,y,designVariant){
  const entry=getCatalogNode(name);if(!entry)throw new Error(`Nodo desconocido: ${name}`);
  category=entry.category;
  const designed=buildDesignedTemplate(name,id,designVariant,{}, {fixedOnly:true});
  if(designed)return {id,title:name,catalogName:name,category,kind:'designed',x,y,
    width:designed.width,height:designed.height,type:designed.type,
    dot:designed.dot,input:designed.input,output:designed.output,
    body:designed.body,bodyClass:designed.bodyClass,newNode:true,
    designVariant:designed.profile.id||designed.profile.reference};
  const kind=name==='Cepa'?'strain':entry.group==='Recipientes y soportes'?'vessel':'other';
  const width=648;
  const baseModules=entry.baseModules;
  const height=Math.max(297,...baseModules.map(key=>moduleCardHeight(moduleDefinition(key,name))+66));
  const type=category==='Fungi'?'green':category==='Ambiente'?'pink':'cyan';
  return {id,title:name,catalogName:name,type,kind,x,y,width,height,
    dot:type==='green'?'92f57.svg':type==='pink'?'9b0b6.svg':'7c480.svg',
    input:type==='green'?'5cbab.svg':'2ee16.svg',output:type==='green'?'d9dcc.svg':'2ee16.svg',
    body:baseModules.map(key=>renderCatalogModule(key,{name,nodeId:id})).join(''),newNode:true};
}
