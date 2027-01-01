import {getCatalogNode} from './node-catalog.js';
import {createNewNodeDefinition} from './new-node-templates.js';
import {renderNodeShell} from './node-shell.js';
import {escape} from './catalog-module-content.js';

 
export function buildNodePreview(name,category,{variant,scale=.75}={}){
  const entry=getCatalogNode(name);if(!entry)return '';
  const node=createNewNodeDefinition(name,entry.category,`preview-${entry.id}`,0,0,variant);
  return `<div class="preview-node preview-shared" data-preview-name="${escape(name)}" data-category="${entry.category}" data-design-variant="${node.designVariant||''}" data-variant="${escape(variant||'')}" data-full-width="${node.width}" data-full-height="${node.height}" data-preview-scale="${scale}" aria-hidden="true" style="width:${node.width*scale}px;height:${node.height*scale}px"><div class="preview-full-node" style="width:${node.width}px;height:${node.height}px;transform:scale(${scale})">${renderNodeShell(node)}</div></div>`;
}
export function fitNodePreview(preview){
  const wrapper=preview.querySelector('.preview-shared');if(!wrapper)return;
  const width=Number(wrapper.dataset.fullWidth),height=Number(wrapper.dataset.fullHeight);
  const scale=Math.min(.75,Math.max(.1,(preview.clientWidth-32)/width),Math.max(.1,(preview.clientHeight-20)/height));
  wrapper.dataset.previewScale=String(scale);wrapper.style.width=`${width*scale}px`;wrapper.style.height=`${height*scale}px`;
  wrapper.querySelector('.preview-full-node').style.transform=`scale(${scale})`;
}
