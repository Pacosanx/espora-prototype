 
 
 
 
const params=typeof location!=='undefined'?new URLSearchParams(location.search):new URLSearchParams();
const root=typeof document!=='undefined'?document.documentElement:null;
const requested=params.get('project');
export const PROJECT_ID=requested==='velo'?'velo':requested==='new'||root?.dataset.projectState==='new'?'new':'demo';
 
if(root&&PROJECT_ID==='new')root.dataset.projectState='new';
export const PROJECT={
  id:PROJECT_ID,
  empty:PROJECT_ID==='new',
  velo:PROJECT_ID==='velo',
   
  contaminationId:PROJECT_ID==='new'?'new':'PO-W-2024'
};
