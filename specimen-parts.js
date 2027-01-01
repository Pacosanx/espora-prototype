export const PARTS={cap:'Sombrero',gills:'Himenio',stem:'Pie'};
 
export const CARRIER={fleshStart:33792,neckStart:36864,rimStart:40960,rings:44,angular:256};
export function vertexPart(id){return id<CARRIER.fleshStart?'gills':id<CARRIER.neckStart?'stem':'cap';}
