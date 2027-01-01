import {enhanceWrittenFields} from './field-choices.js';
export {enhanceWrittenFields};
import {bindNumberControl,formattedNumberAdapter} from '/espora-prototype/design-system/components/number-control.js';

const img=(file,alt='',className='')=>`<img src="./assets/figma/${file}" alt="${alt}" class="${className}" draggable="false">`;

export function enhanceNumericFields(root){
 for(const input of root.querySelectorAll('input[data-field]')){
  if(input.closest('.number-control')||input.hasAttribute('data-text-value'))continue;
  const label=input.parentElement.querySelector('label');
  let sample=input.value||input.dataset.default||input.dataset.controlDefault||(input.dataset.unit?`0 ${input.dataset.unit}`:'');
  const numericLabel=/^(Temperatura|Tiempo|Presión|Capacidad|Puntos|Fragmentos|Cantidad|Volumen por ciclo|Duración|Caudal|Fotoperíodo|Intensidad|Distancia|pH(?: inicial)?)$/;
  if(sample==='Por definir'&&numericLabel.test(label?.textContent||''))sample='0';
  const numeric=sample.match(/^(-?\d+(?:[.,]\d+)?)(\s*(?:°C|min|h|atm|cm²|mm|ml|g|g\/L|µS\/cm|%|:1)?)$/);
  if(!numeric||!label)continue;
  const isPH=/^pH/.test(label.textContent),step=Number(input.dataset.step)||(isPH||numeric[1].includes(',')||numeric[1].includes('.') ? .1 : 1),max=input.dataset.max!==undefined?Number(input.dataset.max):isPH?14:Infinity,min=input.dataset.min!==undefined?Number(input.dataset.min):sample.includes('°C')?-273.15:0;
  if(/(?:^|-)nutrients-composition/.test(input.id))label.textContent=(Number(input.id.slice(-1))+1)+' · '+label.textContent;
  const wrapper=document.createElement('span');wrapper.className='number-control';input.before(wrapper);wrapper.append(input);
  const buttons=[];
  for(const delta of [-1,1]){
    const button=document.createElement('button');button.type='button';button.innerHTML=img(delta<0?'0f6b5.svg':'0ea16.svg');
    if(delta<0)wrapper.prepend(button);else wrapper.append(button);buttons.push(button);
  }
  const control=bindNumberControl(document,{
    sourceId:input.id,sourceElement:input,container:wrapper,minusElement:buttons[0],plusElement:buttons[1],
    increment:step,unit:numeric[2].trim(),label:label.textContent,
    limits:{min,max,step,stepBase:0,snapToStep:false},
    sourceAdapter:formattedNumberAdapter({suffix:numeric[2],emptyStepValue:Number(numeric[1].replace(',','.'))})
  });
  label.htmlFor=control.editor.id;
 }
}

export function enhanceStrainCodes(root){
 for(const card of root.querySelectorAll('.strain-properties')){
  const control=card.querySelector('[data-field$="strain-name"]');if(!control)continue;
  const row=control.closest('.row'),output=document.createElement('output');
   
  const propio=control.value?.trim()||'—';
  output.id=control.id;output.dataset.codigo=control.dataset.field;output.dataset.default=control.dataset.default??control.defaultValue??'';row.querySelector('label').removeAttribute('for');control.replaceWith(output);row.parentElement.append(row);
  const inputs=['strain-species','strain-origin','strain-date'].map(key=>card.querySelector(`[data-field$="${key}"]`));
  const especie=inputs[0].value;
   
  const updateCode=()=>{
   if(inputs.some(input=>!input.value)||inputs[1].value==='Literatura'){output.value=output.dataset.propio||(inputs[0].value===especie?propio:'—');return;}
   const species=inputs[0].value.trim().split(/\s+/).map(word=>word[0]).join('').toUpperCase();
   const origin=inputs[1].value==='Silvestre'?'W':'C';
   const year=inputs[2].value.match(/\d{4}/)?.[0]||'—';
   output.value=`${species}-${origin}-${year}`;
  };
  inputs[0].addEventListener('input',()=>delete output.dataset.propio);output.addEventListener('codigo-propio',updateCode);
  inputs.forEach(input=>input.addEventListener('input',updateCode));updateCode();
 }
}
