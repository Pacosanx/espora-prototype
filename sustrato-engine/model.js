export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
export function interpolate(keys,frames,t,out){let hi=1;while(hi<keys.length-1&&keys[hi]<t)hi++;const lo=hi-1,f=clamp((t-keys[lo])/(keys[hi]-keys[lo]));for(let j=0;j<out.length;j++)out[j]=frames[lo][j]*(1-f)+frames[hi][j]*f;return out;}
export function sectionNormal(yaw,pitch){const y=yaw*Math.PI/180,p=pitch*Math.PI/180;return [Math.sin(y)*Math.cos(p),Math.cos(y)*Math.cos(p),Math.sin(p)];}
export function sectionDistance(p,normal,offset,size=1){return normal[0]*p[0]+normal[1]*p[1]+normal[2]*(p[2]+.65*size)-offset*size;}
export function stageAt(frame){return frame<50?'Paja inoculada · spawn colonizado':frame<150?'Colonización en desarrollo':frame<193?'Colonización avanzada':'Desarrollo del racimo';}
export function growthClock(time){return Math.pow(clamp(time/.75),2.2);}
export function tipFraction(birth,end,time){return clamp((growthClock(time)-birth)/Math.max(.00001,end-birth));}
export function coatFraction(arrival,time){return smooth(arrival,arrival+.16,growthClock(time));}
