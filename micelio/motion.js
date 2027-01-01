export const clamp=v=>Math.max(0,Math.min(1,v));
export function unchangedEdge(data,index,previous,growth){
 const s=index*12;
 return previous>=0&&growth>=previous&&(growth<=data[s+8]||previous>=Math.max(data[s+9],data[s+10]+.14,data[s+11]+.14));
}
 
export function edgeState(data,index,growth,out){
 const s=index*12,start=data[s+8],end=data[s+9];
 const f=clamp((growth-start)/Math.max(1e-7,end-start));
 const ma=.26+.74*clamp((growth-data[s+10])/.14),mb=.26+.74*clamp((growth-data[s+11])/.14);
 out[0]=data[s];out[1]=data[s+1];out[2]=data[s+2];
 for(let k=0;k<3;k++)out[3+k]=data[s+k]+(data[s+3+k]-data[s+k])*f;
 out[6]=data[s+6]*ma;out[7]=data[s+7]*f*mb;
 out[8]=growth<=start?0:clamp(f/.08);
 return out;
}
