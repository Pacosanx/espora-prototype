 
 
import {record} from './cultivation-scenario.js';
const charts={
 expected:{width:412,height:240,label:'Colonización · %',summary:'+100 pp',summaryLabel:'Variación ilustrativa de colonización: 100 puntos porcentuales',high:100,low:0,source:[39,30.4545,361,201.0005],path:'M39 231.455C119.601 231.455 165.009 207.091 210.418 137.045C255.827 73.0909 329.616 42.6364 400 30.4545',points:[[39,231.455],[400,30.4545]],ticks:['Día 30','Día 38','Día 46'],color:'cyan'}
};
const format=value=>Number(value.toFixed(2)).toLocaleString('es-AR');

const measurement=value=>{
 if(typeof value==='number')return value;
 const match=String(value??'').match(/[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)/);
 return match?Number(match[0].replace(',','.')):NaN;
};

 
export function humidifierSchedule(frequency,volume){
 const hours=measurement(frequency),ml=measurement(volume);
 if(!Number.isFinite(hours)||hours<=0||!Number.isFinite(ml)||ml<0||Math.ceil(24/hours)>1440)return null;
 const uses=ml===0?[]:Array.from({length:Math.ceil(24/hours)},(_,i)=>({hour:i*hours,volume:ml}));
 return {hours,ml,uses,total:uses.length*ml};
}

function waterChart(classes,{frequency='Cada 8 h',volume='3,5 ml'}={}){
 const schedule=humidifierSchedule(frequency,volume);
 const width=764,height=172,left=42,right=width-12,top=12,bottom=height-28;
 const high=Math.max(10,Math.ceil((schedule?.ml||0)/5)*5);
 const x=hour=>left+(right-left)*hour/24,y=ml=>bottom-(bottom-top)*ml/high;
 const grids=[top,(top+bottom)/2,bottom].map((py,i)=>`<path class="node-chart-grid" d="M${left} ${py}H${right}"/><text x="0" y="${py+4}">${format(high*(1-i/2))}</text>`).join('');
 const dates=[0,12,24].map((hour,i)=>`<text x="${x(hour)}" y="${height-4}" text-anchor="${i===0?'start':i===2?'end':'middle'}">${String(hour).padStart(2,'0')} h</text>`).join('');
 const summary=schedule?`${format(schedule.total)} ml / 24 h`:'Completá los datos';
 const description=schedule?`${schedule.uses.length} usos en 24 horas, ${format(schedule.ml)} ml por ciclo, cada ${format(schedule.hours)} horas`:'Ingresá una frecuencia mayor que cero y un volumen válido';
  
 const curve=schedule?.uses.length?schedule.uses.map(({hour,volume})=>{
  const next=Math.min(hour+schedule.hours,24),end=Math.min(hour+schedule.hours*.75,24);
  return `M${x(hour)} ${y(volume)}L${x(end)} ${bottom}H${x(next)}`;
 }).join(' '):`M${left} ${bottom}H${right}`;
 const uses=(schedule?.uses||[]).map(({hour,volume})=>`<g class="node-chart-use" aria-label="Uso a las ${format(hour)} h: ${format(volume)} ml"><title>Uso a las ${format(hour)} h · ${format(volume)} ml</title><path class="node-chart-curve node-chart-jump" d="M${x(hour)} ${bottom}V${y(volume)}"/><circle class="node-chart-point" cx="${x(hour)}" cy="${y(volume)}" r="4"/></g>`).join('');
 return `<figure class="node-chart ${classes}" style="--chart-accent:var(--cyan)" aria-label="Uso programado del humidificador: ${description}">
  <figcaption><span>Volumen por ciclo · ml</span><output aria-live="polite">${summary}</output></figcaption>
  <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${description}" preserveAspectRatio="xMidYMid meet">
   <g class="node-chart-labels">${grids}${dates}</g>
   <path class="node-chart-curve" d="${curve}"/>
   ${uses}
  </svg>
 </figure>`;
}

function growthChart(classes,{rates=[.2,1.2,2.8,4.7,6.2,7.9,9.2,10.3,11.2],plotWidth=400}={}){
 const valid=Array.isArray(rates)&&rates.length>=2&&rates.every(rate=>Number.isFinite(rate)&&rate>=0);
 const width=plotWidth,height=92,left=30,right=width-12,top=12,bottom=height-28;
 const maximum=valid?Math.max(...rates):0,high=Math.max(12,Math.ceil(maximum/2)*2);
 const points=valid?rates.map((rate,i)=>[left+(right-left)*i/(rates.length-1),bottom-(bottom-top)*rate/high]):[];
 const path=points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join('');
 const grids=[top,(top+bottom)/2,bottom].map((py,i)=>`<path class="node-chart-grid" d="M${left} ${py}H${right}"/><text x="0" y="${py+4}">${format(high*(1-i/2))}</text>`).join('');
 const dates=['Día 01','Día 07','Día 14'].map((label,i)=>`<text x="${left+(right-left)*i/2}" y="${height-4}" text-anchor="${i===0?'start':i===2?'end':'middle'}">${label}</text>`).join('');
 const summary=valid?`Máx. ${format(maximum)}`:'Sin datos';
 const description=valid?`Tasa ilustrativa de crecimiento: máximo ${format(maximum)} mm/día, Día 01 a Día 14`:'Tasa de crecimiento sin datos: seleccioná un tipo de inóculo';
 const ends=valid?[points[0],points.at(-1)].map(([x,y],i)=>`<circle class="node-chart-point${i===0?' comparison-point':''}" cx="${x}" cy="${y}" r="4"/>`).join(''):'';
 return `<figure class="node-chart ${classes}" style="--chart-accent:var(--green)" aria-label="${description}">
  <figcaption><span>Velocidad · mm/día</span><output aria-label="${description}" aria-live="polite">${summary}</output></figcaption>
  <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${description}" preserveAspectRatio="xMidYMid meet">
   <g class="node-chart-labels">${grids}${dates}</g>
   <path class="node-chart-guide" d="M${left} ${top-4}V${bottom+6} M${right} ${top-4}V${bottom+6}"/>
   ${valid?`<path class="node-chart-curve" d="${path}"/>`:''}${ends}
  </svg>
 </figure>`;
}

export function nodeChart(kind,classes='',options){
 if(kind==='growth')return growthChart(classes,options);
 if(kind==='water')return waterChart(classes,options);
 const c=charts[kind];if(!c)throw new Error('Unknown node chart: '+kind);
 const left=42,right=c.width-12,top=12,bottom=c.height-28;
 const [x,y,w,h]=c.source,sx=(right-left)/w,sy=(bottom-top)/h;
 const point=([px,py])=>[left+(px-x)*sx,top+(py-y)*sy];
 const [start,end]=c.points.map(point);
 const grids=[top,(top+bottom)/2,bottom].map((py,i)=>`<path class="node-chart-grid" d="M${left} ${py}H${right}"/><text x="0" y="${py+4}">${format(c.high-(c.high-c.low)*i/2)}</text>`).join('');
 const dates=c.ticks.map((label,i)=>`<text x="${left+(right-left)*i/2}" y="${c.height-4}" text-anchor="${i===0?'start':i===2?'end':'middle'}">${label}</text>`).join('');
 return `<figure class="node-chart ${classes}" style="--chart-accent:var(--${c.color})" aria-label="${c.label}: registro ilustrativo, ${c.ticks[0]} a ${c.ticks[2]}">
  <figcaption><span>${c.label}</span><output aria-label="${c.summaryLabel}">${c.summary}</output></figcaption>
  <svg viewBox="0 0 ${c.width} ${c.height}" role="img" aria-label="${c.summaryLabel}" preserveAspectRatio="xMidYMid meet">
   <g class="node-chart-labels">${grids}${dates}</g>
   <path class="node-chart-guide" d="M${left} ${top-4}V${bottom+6} M${right} ${top-4}V${bottom+6}"/>
   <g transform="translate(${left-x*sx} ${top-y*sy}) scale(${sx} ${sy})"><path class="node-chart-curve" d="${c.path}" vector-effect="non-scaling-stroke"/></g>
   <circle class="node-chart-point comparison-point" cx="${start[0]}" cy="${start[1]}" r="4"/>
   <circle class="node-chart-point" cx="${end[0]}" cy="${end[1]}" r="4"/>
  </svg>
 </figure>`;
}
