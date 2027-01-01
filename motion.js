 
export function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*t*(t*(t*6-15)+10);}
export function interpolate(keys,frames,growth,out){
 let hi=1;while(hi<keys.length-1&&keys[hi]<growth)hi++;
 const lo=hi-1,t=Math.max(0,Math.min(1,(growth-keys[lo])/(keys[hi]-keys[lo]))),a=frames[lo],b=frames[hi];
 for(let j=0;j<out.length;j++)out[j]=a[j]+(b[j]-a[j])*t;
 return out;
}
export function centerAt(positions,bindings,weights,i,out){
 const s=i*3,a=bindings[s]*3,b=bindings[s+1]*3,c=bindings[s+2]*3;
 for(let k=0;k<3;k++)out[k]=positions[a+k]*weights[s]+positions[b+k]*weights[s+1]+positions[c+k]*weights[s+2];
 return out;
}
