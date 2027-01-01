 
 
 
const coefficients=[
 [0.13572138,4.61539260,-42.66032258,132.13108234,-152.94239396,59.28637943],
 [0.09140261,2.19418839,4.84296658,-14.18503333,4.27729857,2.82956604],
 [0.10667330,12.64194608,-60.58204836,110.36276771,-89.90310912,27.34824973]
];
 
export function thermalColor(value){const x=.1+.9*Math.max(0,Math.min(1,value));return coefficients.map(c=>Math.max(0,Math.min(1,c.reduceRight((v,k)=>v*x+k,0))));}
export function thermalPixels(){const data=new Uint8Array(256*4);for(let i=0;i<256;i++){const c=thermalColor(i/255);for(let k=0;k<3;k++)data[i*4+k]=Math.round(c[k]*255);data[i*4+3]=255;}return data;}
export const thermalGradient='linear-gradient(90deg,'+Array.from({length:33},(_,i)=>'rgb('+thermalColor(i/32).map(c=>Math.round(c*255)).join(' ')+') '+i/32*100+'%').join(',')+')';
