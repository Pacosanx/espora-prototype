 
 
 
import {getCatalogNode} from './node-catalog.js';

 
const AGAR=[
 {key:'nutrients',name:'Nutrientes',x:0,y:0},
 {key:'agar',name:'Sustrato',variant:'substrate1',x:560,y:0,from:['nutrients'],fields:{Tipo:'Base gelificada','Composición':'Agar-agar'}},
 {key:'strain',name:'Cepa',x:560,y:360},
 {key:'plate',name:'Placa de Petri',x:1120,y:120,from:['agar','strain']}
];
const SPAWN=[...AGAR,
 {key:'extraction',name:'Extracción',x:1680,y:120,from:['plate']},
 {key:'inoculation1',name:'Inoculación',variant:'inoculation1',x:2240,y:120,from:['extraction']},
 {key:'spawn',name:'Spawn',x:2800,y:120,from:['inoculation1']}
];
const FULL=[...SPAWN,
 {key:'inoculation2',name:'Inoculación',variant:'inoculation2',x:3360,y:120,from:['spawn']},
 {key:'bulk',name:'Sustrato',variant:'substrate3',x:3920,y:120,from:['inoculation2']},
 {key:'fruiting',name:'Fructificación',x:4480,y:120,from:['bulk']},
 {key:'mushroom',name:'Seta',x:5040,y:120,from:['fruiting']}
];
export const PROJECT_TEMPLATES=[
 {id:'placa-agar',name:'Placa de agar',description:'Base de nutrientes, medio de agar-agar, cepa y placa de Petri conectados, para completar con tus datos.',nodes:AGAR},
 {id:'placa-a-spawn',name:'De placa a spawn',description:'La placa de agar más la extracción, la inoculación y el spawn: el recorrido hasta tener inóculo en grano.',nodes:SPAWN},
 {id:'cultivo-completo',name:'Cultivo completo',description:'Recorrido placa → extracción → spawn → sustrato → fructificación → seta, con todos los nodos vacíos.',nodes:FULL}
];
export const getTemplate=id=>PROJECT_TEMPLATES.find(t=>t.id===id);
const escape=value=>String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const TYPE={Fungi:'green',Ambiente:'pink',Herramienta:'cyan'};
 
export function templatePreview(template){
  
 const chips=template.nodes.map((n,i)=>{const joined=i&&n.from?.includes(template.nodes[i-1].key);const category=getCatalogNode(n.name)?.category;return `${i?`<li class="${joined?'template-link':'template-gap'}" aria-hidden="true"></li>`:''}<li style="--type:var(--${TYPE[category]||'cyan'})"><span class="template-dot" aria-hidden="true"></span>${escape(n.name)}${n.from?.length>1?`<small>← ${n.from.map(k=>escape(template.nodes.find(x=>x.key===k).name)).join(' + ')}</small>`:''}</li>`;}).join('');
 return `<div class="template-preview" data-template="${template.id}" aria-label="Vista previa de ${escape(template.name)}"><h3>${escape(template.name)} <small>${template.nodes.length} nodos</small></h3><ol>${chips}</ol></div>`;
}
function setField(element,label,value){
 const row=[...element.querySelectorAll('.row')].find(r=>r.querySelector('label')?.textContent.trim()===label);
 const field=row?.querySelector('[data-field]');if(!field)return;
 if(field.tagName==='SELECT'&&![...field.options].some(o=>o.value===value)){const option=document.createElement('option');option.value=value;option.textContent=value;field.append(option);}
 field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));
}
 
export function placeTemplate(map,template,origin={x:0,y:0}){
 const ids={};
 for(const n of template.nodes){
  const [first,...rest]=n.from||[];
  const element=map.addNode({name:n.name,category:getCatalogNode(n.name).category,x:origin.x+n.x,y:origin.y+n.y,designVariant:n.variant,connectFrom:first?ids[first]:null});
  ids[n.key]=element.closest('[data-id]')?.dataset.id||element.dataset.id;
   
  for(const key of rest)if(ids[key])map.connect(ids[key],ids[n.key]);
  for(const [label,value] of Object.entries(n.fields||{}))setField(element,label,value);
 }
  
 if(map.getNodeSize)for(const {key,x,y} of arrangeTemplate(template.nodes,key=>map.getNodeSize(ids[key])))map.placeNode(ids[key],origin.x+x,origin.y+y);
 return ids;
}
export function arrangeTemplate(nodes,sizeOf,{gapX=180,gapY=120}={}){
 const columns=[...new Set(nodes.map(n=>n.x))].sort((a,b)=>a-b),placed=[];let x=0;
 for(const start of columns){
  const items=nodes.filter(n=>n.x===start).sort((a,b)=>a.y-b.y);let bottom=-Infinity,width=0;
  for(const item of items){const size=sizeOf(item.key),y=Math.max(item.y,bottom);placed.push({key:item.key,x,y});bottom=y+size.height+gapY;width=Math.max(width,size.width);}
  x+=width+gapX;
 }
 return placed;
}
