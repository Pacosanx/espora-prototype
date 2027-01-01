 
 
import {COLOR_FAMILIES,PALETTE} from './palette.js';
import {bindNumberControl} from '/espora-prototype/design-system/components/number-control.js';
const $=id=>document.getElementById(id);
 
const COLORES={light:{label:'Claro',get bright(){return PALETTE.text;}},...Object.fromEntries(Object.keys(COLOR_FAMILIES).map(key=>[key,COLOR_FAMILIES[key]]))};
export function appearancePanel(id,name,{color,opacity,width,style}){
 const trazo=width===undefined?'':`<label class="slider-label" for="${id}-style">Estilo de trazo</label><div class="style-row"><div class="stepper"><button id="${id}-width-less" aria-label="Reducir grosor">−</button><div class="width-value"><input id="${id}-width" type="number" min="0.5" max="6" step="0.5" value="${width}" aria-label="Grosor de ${name}">px</div><button id="${id}-width-more" aria-label="Aumentar grosor">+</button></div><select id="${id}-style" aria-label="Estilo de trazo de ${name}">${[['solid','Sólido'],['dashed','Punteado'],['pulse','Animado (pulso)']].map(([v,t])=>`<option value="${v}"${v===style?' selected':''}>${t}</option>`).join('')}</select></div>`;
 return `<details class="subsection layer-appearance" open><summary>APARIENCIA</summary><div class="layer-appearance-body"><div class="slider-label">Color</div><div class="color-selector" role="group" aria-label="Color de ${name}">${Object.entries(COLORES).map(([key,{label}])=>`<button class="color-choice" data-layer-color="${id}:${key}" aria-label="${label} · ${name}" aria-pressed="${key===color}">${['Active','Inactive','Hover'].map(s=>`<img class="color-${s.toLowerCase()}" src="./assets/figma/${key}${s}.svg" alt="">`).join('')}</button>`).join('')}</div>
<label class="slider-label" for="${id}-opacity">Opacidad</label><div class="slider-row"><div class="stepper"><button id="${id}-opacity-less" aria-label="Reducir opacidad">−</button><output id="${id}-opacity-value">${opacity}%</output><button id="${id}-opacity-more" aria-label="Aumentar opacidad">+</button></div><input id="${id}-opacity" type="range" min="0" max="100" value="${opacity}" aria-label="Opacidad de ${name}"></div>${trazo}</div></details>`;
}
 
export function bindAppearance(id,name,defaults,onChange){
 const state={...defaults,color:COLORES[defaults.color].bright},choices=[...document.querySelectorAll(`[data-layer-color^="${id}:"]`)];
 for(const b of choices)b.onclick=()=>{state.color=COLORES[b.dataset.layerColor.split(':')[1]].bright;for(const c of choices)c.setAttribute('aria-pressed',String(c===b));onChange(state);};
 bindNumberControl(document,{sourceId:id+'-opacity',readoutId:id+'-opacity-value',minusId:id+'-opacity-less',plusId:id+'-opacity-more',increment:5,unit:'%',label:`Opacidad de ${name} (%)`});
 $(id+'-opacity').addEventListener('input',()=>{state.opacity=Number($(id+'-opacity').value);$(id+'-opacity-value').textContent=state.opacity+'%';onChange(state);});
 if(defaults.width!==undefined){
  bindNumberControl(document,{sourceId:id+'-width',minusId:id+'-width-less',plusId:id+'-width-more',increment:.5,unit:'px',label:`Grosor de ${name} (px)`});
  $(id+'-width').addEventListener('input',()=>{const v=$(id+'-width').valueAsNumber;if(!(v>=.5&&v<=6))return;state.width=v;onChange(state);});
  $(id+'-style').addEventListener('change',()=>{state.style=$(id+'-style').value;onChange(state);});
 }
 return state;
}
 
export function applyRibbon(material,state,time=0){const u=material.uniforms;u.color.value.set(state.color);u.width.value=state.width;u.dashed.value=state.style==='dashed';u.alpha.value=state.opacity/100*(state.style==='pulse'?.55+.45*(.5+.5*Math.sin(time*.003)):1);}
