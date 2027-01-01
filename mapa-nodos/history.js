 
export function createHistory({limit=60,onChange=()=>{}}={}){
  const done=[],undone=[];let applying=false,open=null;
  const run=(entry,way)=>{applying=true;try{const list=way==='undo'?[...entry.steps].reverse():entry.steps;for(const step of list)step[way]();}finally{applying=false;onChange();}return entry;};
  return {
    get applying(){return applying;},
    record(label,step,{merge}={}){
      if(applying)return;
      const entry={label,merge,at:Date.now(),steps:[step]};
      if(open){open.steps.push(step);return;}
      const last=done.at(-1);undone.length=0;
       
      if(merge&&last?.merge===merge&&entry.at-last.at<1000){last.steps.push(step);last.at=entry.at;}
      else{done.push(entry);if(done.length>limit)done.shift();}
      onChange();
    },
    group(label,action){if(open)return action();open={label,at:Date.now(),steps:[]};const group=open;try{return action();}finally{open=null;if(group.steps.length){undone.length=0;done.push(group);}onChange();}},
    undo(){const entry=done.pop();if(!entry)return null;undone.push(entry);return run(entry,'undo');},
    redo(){const entry=undone.pop();if(!entry)return null;done.push(entry);return run(entry,'redo');},
    canUndo:()=>done.length>0,canRedo:()=>undone.length>0,clear(){done.length=undone.length=0;onChange();}
  };
}
