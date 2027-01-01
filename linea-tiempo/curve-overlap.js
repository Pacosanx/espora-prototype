 
 
export function profileY(parts,x){
 for(const points of parts){
  if(x<points[0].x||x>points.at(-1).x)continue;
  let lo=0,hi=points.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(points[mid].x<x)lo=mid;else hi=mid;}
  const a=points[lo],b=points[hi],span=b.x-a.x;
  return span?a.y+(b.y-a.y)*(x-a.x)/span:b.y;
 }
 return null;
}
export function overlapRuns(profiles,{sx,sy,width=1379,tolerance=.25,minimum=24}){
 if(sx<=0||sy<=0||profiles.size<2)return [];
 const count=Math.max(1,Math.ceil(width*sx/2)),step=width/count,runs=[],active=new Map();
 for(let column=0;column<=count;column++){
  const x=column*step,values=[];
  for(const [index,parts] of profiles){const y=profileY(parts,x);if(y!==null)values.push({index,y:y*sy});}
  values.sort((a,b)=>a.y-b.y);
  const groups=[];
  for(let start=0;start<values.length;){
   let end=start+1;
   while(end<values.length&&values[end].y-values[start].y<=tolerance)end++;
   if(end-start>1)groups.push(values.slice(start,end).map(v=>v.index).sort((a,b)=>a-b));
   start=end;
  }
  const keys=new Set();
  for(const indices of groups){
   const key=indices.join(',');keys.add(key);
   if(!active.has(key))active.set(key,{indices,start:x,end:x});
   else active.get(key).end=x;
  }
  for(const [key,run] of active)if(!keys.has(key)){
   if((run.end-run.start)*sx>=minimum)runs.push(run);
   active.delete(key);
  }
 }
 for(const run of active.values())if((run.end-run.start)*sx>=minimum)runs.push(run);
 return runs;
}
