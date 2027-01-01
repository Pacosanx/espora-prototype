 
 
const GAP=20,ROW=54;

 
function columnsOf(items,tolerance){
  const columns=[];
  for(const item of [...items].sort((a,b)=>a.x-b.x)){
    const last=columns.at(-1);
    if(last&&item.x-last.x<=tolerance)last.items.push(item);else columns.push({x:item.x,items:[item]});
  }
  for(const column of columns)column.width=Math.max(...column.items.map(i=>i.x-column.x+i.width));
  return columns;
}

 
export function compactColumns(items,{available,free=false}){
  if(!items.length)return [];
  if(free){
    const columns=columnsOf(items,240);
     
    const rows=[];
    for(const item of [...items].sort((a,b)=>a.y-b.y)){const last=rows.at(-1);if(last&&item.y-last.y<=120)last.items.push(item);else rows.push({y:item.y,items:[item]});}
    const rowOf=new Map(rows.flatMap((row,index)=>row.items.map(item=>[item.id,index])));
     
    const rowY=[0];rows.forEach((row,i)=>{if(i)rowY[i]=rowY[i-1]+Math.min(ROW*3,Math.max(ROW,(row.y-rows[i-1].y)/6));});
    const yOf=row=>rowY[row]??rowY.at(-1)+(row-rowY.length+1)*ROW;
    let x=0;const out=[];
    const widths=columns.map(c=>Math.max(...c.items.map(i=>i.width))),total=widths.reduce((a,b)=>a+b,0);
    const gap=columns.length>1?Math.min(56,Math.max(GAP,(available-total)/(columns.length-1))):0;
    columns.forEach((column,index)=>{
      const used=new Set();
      for(const item of [...column.items].sort((a,b)=>a.y-b.y||a.x-b.x)){
        let row=rowOf.get(item.id);while(used.has(row))row++;used.add(row);
        out.push({id:item.id,x,y:yOf(row),width:item.width});
      }
      x+=widths[index]+gap;
    });
    return out;
  }
  const columns=columnsOf(items,60);
  const left=columns[0].x,right=Math.max(...columns.map(c=>c.x+c.width)),span=right-left;
  if(span<=available||columns.length<2)return items.map(item=>({...item}));
   
  const gaps=columns.slice(1).map((c,i)=>c.x-columns[i].x-columns[i].width),spare=gaps.reduce((sum,gap)=>sum+Math.max(0,gap-GAP),0);
  const ratio=spare?Math.min(1,(span-available)/spare):0;
  let shift=0;const out=[];
  columns.forEach((column,index)=>{
    if(index)shift+=Math.max(0,gaps[index-1]-GAP)*ratio;
    for(const item of column.items)out.push({...item,x:item.x-shift});
  });
  return out;
}
