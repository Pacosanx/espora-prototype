 
export function installCultivationPreviewBridge({readState,onPreview}){
 const frame=document.createElement('iframe');frame.hidden=true;frame.title='Capturas de la simulación del cultivo';frame.src='/espora-prototype/sustrato/';
 let timer=null,attempts=0;
 function refresh(){
  if(timer)return;
  timer=setTimeout(()=>{
   timer=null;frame.contentWindow.esporaActive=false;
   const api=frame.contentWindow.substrateViewer;
   if(!api?.ready){if(++attempts<240)refresh();return;}
   const {time,opening}=readState();api.setOpening(opening);api.setTime(time);
   const preview=api.captureNodePreviews();if(preview)onPreview(preview);else if(++attempts<240)refresh();
  },120);
 }
 frame.addEventListener('load',()=>{frame.contentWindow.esporaActive=false;refresh();});document.body.append(frame);
 return {refresh};
}
