 
 
export const MM_PER_UNIT=38.05597882074443;
export const BAG_SCALE=2.0959556451526242;
export const TARGET_BAG_WIDTH_MM=200;

export function scaleRecords(data,stride,positions=[0],scales=[],scalars=[]){
 for(let i=0;i<data.length;i+=stride){
  for(const start of [...positions,...scales])for(let axis=0;axis<3;axis++)data[i+start+axis]*=BAG_SCALE;
  for(const index of scalars)data[i+index]*=BAG_SCALE;
 }
 return data;
}
export function scaleMesh(doc){for(const p of doc.vertices)for(let axis=0;axis<3;axis++)p[axis]*=BAG_SCALE;return doc;}
export function scaleRoots(roots){return roots.map(p=>p.map(v=>v*BAG_SCALE));}

 
 
export function relocateFungus(frames,owners,originalRoots){
 if(owners.length*3!==frames[0].length)throw new Error('Identidades de setas incompatibles');
 const moves=originalRoots.map(p=>p.map(v=>v*(BAG_SCALE-1)));
 for(const positions of frames)for(let i=0;i<owners.length;i++){
  const move=moves[owners[i]];
  if(!move)throw new Error('Origen de seta desconocido');
  for(let axis=0;axis<3;axis++)positions[i*3+axis]+=move[axis];
 }
}
