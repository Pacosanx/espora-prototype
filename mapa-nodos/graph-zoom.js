 
 
export function reprojectGraphPoint(point,rects,targetRect){
  let nearest=null,distance=Infinity;
  for(const rect of rects){
    const x=Math.max(rect.x,Math.min(rect.x+rect.width,point.x));
    const y=Math.max(rect.y,Math.min(rect.y+rect.height,point.y));
    const squared=(point.x-x)**2+(point.y-y)**2;
    if(squared<distance){nearest={rect,x,y};distance=squared;}
  }
  if(!nearest)return point;
  const {rect,x,y}=nearest,to=targetRect(rect.id);
  return {
    x:to.x+(x-rect.x)/rect.width*to.width+(point.x-x),
    y:to.y+(y-rect.y)/rect.height*to.height+(point.y-y)
  };
}
