 
 
import {plateGrowthAtDay} from '../cultivation-scenario.js';
export function createActiveEdgeCounter(edges,cells,size){
 const births=Array.from({length:size*size},()=>[]);
 for(let i=0;i<cells.length;i++)births[cells[i]].push(edges[i*12+8]);
 for(const values of births)values.sort((a,b)=>a-b);
 return (colony,field=null,blocked=null)=>{
  let active=0;
  for(let cell=0;cell<births.length;cell++){
   if(field&&field.retention[cell]<=.05)continue;
   const g=blocked?Math.min(colony,plateGrowthAtDay(blocked[cell])):colony,values=births[cell];
   let low=0,high=values.length;
   while(low<high){const middle=(low+high)>>>1;if(values[middle]<g)low=middle+1;else high=middle;}
   active+=low;
  }
  return active;
 };
}
