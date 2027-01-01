import {buildNodePreview} from './node-previews.js';

const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));
const asset=file=>`./assets/figma/${file}`;

 
export function enableNodePlacement({catalog,map,mapPrototype,getOutputSource=()=>null,getInputTarget=()=>null,onOutputPlaced=()=>{},onInputPlaced=()=>{}}){
  let drag;
  function setSelectedLook(wrapper){
    const node=wrapper.querySelector('.preview-node');if(!node)return;
    const fungi=node.dataset.category==='Fungi';
    node.querySelector('.port.input img').src=asset(fungi?'73961.svg':'2ee16.svg');
    node.querySelector('.port.output img').src=asset(fungi?'d9dcc.svg':'2ee16.svg');
    node.querySelector('.node').classList.add('selected');
  }
  function isMapPoint(event){const target=document.elementFromPoint(event.clientX,event.clientY);return target&&(target===map||map.contains(target));}
  function updateDrag(event){
    if(!drag||event.pointerId!==drag.pointerId)return;
    if(!drag.ghost&&Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<5)return;
    if(!drag.ghost){
      const ghost=document.createElement('div');ghost.className='catalog-drag-ghost selected';
      ghost.style.width=`${drag.width}px`;ghost.style.height=`${drag.height}px`;
      ghost.innerHTML=buildNodePreview(drag.name,drag.category,{variant:drag.variant,scale:drag.scale});document.body.append(ghost);
      mapPrototype.montarVistaPrevia(ghost);
      setSelectedLook(ghost);drag.ghost=ghost;document.body.classList.add('dragging-catalog-node');
    }
    const catalogLeft=catalog.getBoundingClientRect().left;
    const travel=Math.max(160,drag.startX-catalogLeft+20);
    const progress=clamp((drag.startX-event.clientX)/travel,0,1),scale=1+progress*(1/drag.scale-1);
    drag.ghost.style.left=`${event.clientX-drag.grabX*scale}px`;
    drag.ghost.style.top=`${event.clientY-drag.grabY*scale}px`;
    drag.ghost.style.transform=`scale(${scale})`;
  }
  function finishDrag(event){
    if(!drag||event.pointerId!==drag.pointerId)return;
    window.removeEventListener('pointermove',updateDrag);window.removeEventListener('pointerup',finishDrag);window.removeEventListener('pointercancel',finishDrag);
    try{
      if(event.type==='pointerup'&&drag.ghost&&isMapPoint(event)){
        const fullScale=1/drag.scale;
        const world=mapPrototype.screenToWorld(event.clientX-drag.grabX*fullScale,event.clientY-drag.grabY*fullScale);
        const connectFrom=getOutputSource();
        const connectTo=getInputTarget();
        const node=mapPrototype.addNode({name:drag.name,category:drag.category,x:world.x,y:world.y,connectFrom,connectTo,designVariant:drag.variant});
        catalog.hidden=true;node.querySelector('.node-title').focus({preventScroll:true});
        onOutputPlaced(Boolean(connectFrom));
        onInputPlaced(Boolean(connectTo));
      }
    }finally{
      drag.ghost?.remove();document.body.classList.remove('dragging-catalog-node');drag=undefined;
    }
  }
  catalog.addEventListener('dragstart',event=>{const origen=event.target.closest?event.target:event.target.parentElement;if(origen?.closest('.catalog-preview,.group-items'))event.preventDefault();});
  catalog.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag)return;
    const previewSource=event.target.closest('.catalog-preview .preview-node');
    if(!previewSource)return;
    const rect=previewSource.getBoundingClientRect();
    drag={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,
      name:previewSource.dataset.previewName,category:previewSource.dataset.category,width:rect.width,height:rect.height,
      variant:previewSource.dataset.designVariant,scale:Number(previewSource.dataset.previewScale)||.75,
      grabX:clamp(event.clientX-rect.left,0,rect.width),
      grabY:clamp(event.clientY-rect.top,0,rect.height),ghost:null};
    event.preventDefault();catalog.setPointerCapture?.(event.pointerId);
    window.addEventListener('pointermove',updateDrag);window.addEventListener('pointerup',finishDrag);window.addEventListener('pointercancel',finishDrag);
  });
}
