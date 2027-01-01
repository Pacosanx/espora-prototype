 
 
 
 
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 
const STIPE_FRACTION=.55;
 
export const SHOWN_ORDER=[0,3,5,1,4,6,2];

 
export function deformSpecimens(positions,owners,ratios,visible=null){
  if(!ratios)return positions;
  const count=owners?owners.reduce((max,o)=>Math.max(max,o),0)+1:1;
  const owner=i=>owners?owners[i]:0,total=positions.length/3;
  const base=Array.from({length:count},()=>({zMin:Infinity,zMax:-Infinity,x:0,y:0,n:0}));
  for(let i=0;i<total;i++){const b=base[owner(i)],z=positions[i*3+2];if(z<b.zMin)b.zMin=z;if(z>b.zMax)b.zMax=z;}
   
  for(let i=0;i<total;i++){const b=base[owner(i)];if(positions[i*3+2]<=b.zMin+(b.zMax-b.zMin)*.04){b.x+=positions[i*3];b.y+=positions[i*3+1];b.n++;}}
  const shown=new Set(visible===null||visible===undefined?SHOWN_ORDER.slice(0,count):SHOWN_ORDER.slice(0,Math.max(0,Math.min(count,Math.round(visible)))));
  const {stipeLength:sL,stipeWidth:sW,capDiameter:sC}=ratios;
  for(let i=0;i<total;i++){
    const b=base[owner(i)],height=b.zMax-b.zMin;if(!(height>1e-9)||!b.n)continue;
    const cx=b.x/b.n,cy=b.y/b.n,k=i*3,z=positions[k+2],t=(z-b.zMin)/height;
    if(!shown.has(owner(i))){
       
      positions[k]=cx+(positions[k]-cx)*1e-4;positions[k+1]=cy+(positions[k+1]-cy)*1e-4;positions[k+2]=b.zMin+(z-b.zMin)*1e-4;continue;
    }
    const radial=sW+(sC-sW)*smooth(.4,.65,t);
    positions[k]=cx+(positions[k]-cx)*radial;
    positions[k+1]=cy+(positions[k+1]-cy)*radial;
    positions[k+2]=z+(sL-1)*Math.min(t,STIPE_FRACTION)*height;
  }
  return positions;
}
