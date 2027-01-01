import {inoculationTools,renderInoculationProperties} from './inoculation-tools.js';
import {initialNodes} from './designed-original-nodes.js';
import {additionalNodes,geometry} from './graph-nodes.js';
import {getDesignedProfile} from './designed-node-profiles.js';
import {extractionTools,renderExtractionTool,renderExtractionCharacteristic,extractionCharacteristicKey} from './extraction-tools.js';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset=file=>`./assets/figma/${file}`;
const emptyMetric=(label='Estado')=>`<div class="metric-body"><p class="metric">—</p><div class="meter"><i style="width:0%"></i></div><div class="row"><span>${escape(label)}</span><output>—</output></div></div>`;
const emptySurface=classes=>`<div class="${classes} designed-empty-surface"><span>Sin datos</span></div>`;
const TOOLS={
  'Extracción':extractionTools.map(t=>[t.name,t.asset]),
  'Inoculación':inoculationTools.map(t=>[t.name,t.asset]),
  'Esterilización':[['Autoclave','70a94.svg']],
  'Humidificación':[['Control de humedad exterior','b7b11.svg'],['Atomizador','b7b11.svg']]
};

export function buildDesignedTemplate(name,nodeId,variant,values={}, {fixedOnly=false}={}){
  const profile=getDesignedProfile(name,variant);if(!profile)return null;
  const designTitle={substrate1:'Sustrato 1',substrate3:'Sustrato 3'}[profile.reference]||name;
  const modules=[];
   
   
  let index=0;
  const helpers={
    img:(file,alt='',classes='')=>`<img src="${asset(file)}" alt="${escape(alt)}" class="${classes}" draggable="false">`,
    field:(label,sample,key,width)=>{
      if(profile.reference==='extraction'&&key==='extraction-1'){
        const tool=values[`${nodeId}-tool-selection`]||'';
        return renderExtractionCharacteristic(nodeId,tool,values[extractionCharacteristicKey(nodeId,tool)]||'');
      }
      const id=`${nodeId}-${key}`;
      const numeric=String(sample).match(/^(-?\d+(?:[.,]\d+)?)(\s*(?:°C|min|h|atm|cm²|ml|g|g\/L|µS\/cm|%|:1)?)$/);
      const baseline=numeric?`${/[.,]/.test(numeric[1])?'0,0':'0'}${numeric[2]}`:'';
      return `<div class="row"><label for="${id}">${escape(label)}</label><input class="espora-map-field" id="${id}" data-field="${id}" data-designed-field data-design-title="${escape(designTitle)}" data-manual${baseline?` data-control-default="${escape(baseline)}"`:''} value="${escape(values[id]||'')}" placeholder="—"${width?` style="width:${width}px"`:''}></div>`;
    },
    reading:label=>`<div class="row"><span>${escape(label)}</span><output>—</output></div>`,
    metric:(_value,label)=>emptyMetric(label),
    mycelium:()=>emptySurface('mycelium-crop'),
    module:(title,content,classes='',key='')=>{
       
      if(title==='Probabilidad de éxito'||title==='Retención de agua')content=content.replace(/(<p class="metric">)[\s\S]*?(<\/p>)/,'$1—$2').replace(/<i[^>]*><\/i>/g,'<i style="width:0%"></i>');
      if(title==='Porcentajes de composición')content='<div class="composition-bar"></div><div class="composition-labels"><span>—</span><span>—</span><span>—</span><span>—</span></div>';
      if(title==='Tasa esperada'||title==='Tasa de crecimiento')content=emptySurface('designed-chart');
      if(title==='Uso')content=content.replace(/<figure\b[\s\S]*?<\/figure>/g,emptySurface('designed-chart'));
      if(title==='Inóculo')content=content.replace('class="tissue"','class="tissue" hidden');
      if(title==='Visualizador')content=emptySurface(classes.includes('extraction-visual')?'extraction-photo':classes.includes('contamination')?'contamination-image':'graph-photo');
      if(title==='Visualizador 2')content=emptySurface('mycelium-preview');
      if(title==='Abertura de fructificación')content=content.replace(/id="substrate3-opening-/g,`id="${nodeId}-opening-`).replace(/for="substrate3-opening-/g,`for="${nodeId}-opening-`).replace(/data-field="substrate3-opening-/g,`data-field="${nodeId}-opening-`).replace(/<input[^>]*>/g,tag=>tag.replace(/ checked/g,'').replace(/value="[^"]*"/g,'value=""')).replace(/Racimo actual · 7 setas/g,'Sin configurar').replace(/ data-preview="substrate" data-opening-focus/g,' data-preview="empty"');
      if(title==='Propiedades'&&name==='Inoculación'&&['inoculation1','inoculation2'].includes(profile.reference))content=renderInoculationProperties(nodeId,values[`${nodeId}-tool-selection`]||'',values);
      if(title==='Herramienta'){
        const options=TOOLS[name]||[];
        const fieldId=`${nodeId}-tool-selection`,value=values[fieldId]||'';
        const selectedTool=options.find(t=>t[0]===value);
        if(name==='Extracción'){
          content=renderExtractionTool(nodeId,value);
        }else{
          content=`<div class="tool-preview" data-tool-preview data-tool-options="${escape(JSON.stringify(options))}"><button type="button" data-tool-step="-1" aria-label="Herramienta anterior"><img src="${asset('d6abc.svg')}" alt=""></button><span data-tool-empty${selectedTool?' hidden':''}>Elegí una herramienta</span><img${selectedTool?` src="${asset(selectedTool[1])}"`:''} alt="${escape(selectedTool?.[0]||'')}" class="tool-art"${selectedTool?'':' hidden'}><button type="button" data-tool-step="1" aria-label="Herramienta siguiente"><img src="${asset('2c373.svg')}" alt=""></button></div><small data-tool-name>${escape(selectedTool?.[0]||'—')}</small><input type="hidden" id="${fieldId}" data-field="${fieldId}" data-manual value="${escape(value)}">`;
        }
      }
      return `<section class="module designed-module ${classes}"${key?` data-source-module="${key}"`:''}><h3>${escape(title)}</h3>${content}</section>`;
    }
  };
  const original=[...initialNodes(helpers),...additionalNodes(helpers)].find(n=>n.id===profile.reference);
  if(!original)throw new Error(`Falta el diseño original: ${profile.reference}`);
   
   
  let body=original.body.replace(/<section class="module designed-module ([^"]*)"([^>]*)>([\s\S]*?)<\/section>/g,(html,classes,attrs,content)=>{
    const id=profile.moduleIds[index++];if(!id)throw new Error(`Módulo sin perfil: ${name}`);
    const kind=profile.overrides[id]?.kind||((content.includes('data-field=')||id==='marker')?'editable':'reading');
    const card=`<section class="module designed-module ${classes}"${attrs} data-module="${id}" data-module-option="${id}" data-module-kind="${kind}"${profile.fixedModuleIds?.includes(id)?' data-module-fixed="true"':''}>${content}</section>`;
    modules.push({id,html:card});return card;
  });
  if(index!==profile.moduleIds.length)throw new Error(`Perfil incompleto: ${name}`);
  let [,,width,height,type]=geometry[profile.reference];
  if(fixedOnly){
    const sizes={strain:[648,332],petri:[416,218],sterilization:[482,264],extraction:[709,264],nutrients:[740,280],spawn:[349,276],contamination:[396,252],primordia:[462,216],mushrooms:[324,250],substrate1:[324,322],substrate2:[335,182],substrate3:[324,250],inoculation1:[482,264],inoculation2:[296,386],humidificationSmall:[482,264],humidification:[518,308]};
    [width,height]=sizes[profile.reference];
     
    body=`<div class="graph-row designed-base-row" style="min-height:${height-68}px">${modules.filter(m=>profile.fixedModuleIds.includes(m.id)).map(m=>m.html).join('')}</div>`;
  }
  return {profile,body,modules,width,height,type,bodyClass:profile.reference+'-body',dot:original.dot,input:original.input,output:original.output};
}
export function renderDesignedModule(id,{name,nodeId,variant,values={}}){
  return buildDesignedTemplate(name,nodeId,variant,values)?.modules.find(m=>m.id===id)?.html;
}
export function installDesignedToolControls(root,{prepareControls=()=>{}}={}){
  const characteristicValues=new Map();
  const inoculationValues=new Map();
  const updateInoculation=name=>{
    const fields=root.querySelector('[data-inoculation-properties]');if(!fields||fields.dataset.inoculationTool===name)return;
    inoculationValues.set(fields.dataset.inoculationTool,Object.fromEntries([...fields.querySelectorAll('[data-field]')].map(input=>[input.dataset.field,input.value])));
    const commonValues=Object.fromEntries([...fields.querySelectorAll('[data-field]')].filter(input=>['material','technique'].some(key=>input.dataset.field===`${root.dataset.id}-inoculation-${key}`)).map(input=>[input.dataset.field,input.value]));
    const wrapper=document.createElement('div');wrapper.innerHTML=renderInoculationProperties(root.dataset.id,name,{...inoculationValues.get(name),...commonValues});
    const next=wrapper.firstElementChild;fields.replaceWith(next);prepareControls(next);
    for(const input of next.querySelectorAll('[data-field]'))input.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const toolControl=root.querySelector('[data-tool-select]');
  const initialRow=toolControl&&(root.querySelector('[data-extraction-characteristic]')||root.querySelector('.extraction-body .graph-properties .row:nth-child(2)'));
  if(initialRow){initialRow.dataset.extractionCharacteristic='';initialRow.dataset.characteristicTool=toolControl.value;}
  const updateCharacteristic=name=>{
    const row=root.querySelector('[data-extraction-characteristic]');if(!row||row.dataset.characteristicTool===name)return;
    characteristicValues.set(row.dataset.characteristicTool,row.querySelector('[data-field]').value);
    const wrapper=document.createElement('div');wrapper.innerHTML=renderExtractionCharacteristic(root.dataset.id,name,characteristicValues.get(name)||'');
    const next=wrapper.firstElementChild;row.replaceWith(next);prepareControls(next);
  };
   
  const flechas=(surface,value)=>{const opciones=JSON.parse(surface.dataset.toolOptions),sinOtra=opciones.length<2&&opciones[0]?.[0]===value;for(const b of surface.querySelectorAll('[data-tool-step]'))b.disabled=sinOtra;};
  for(const surface of root.querySelectorAll('[data-tool-preview]'))flechas(surface,surface.closest('.module')?.querySelector('[data-field]')?.value);
  const showSelection=card=>{
    const surface=card.querySelector('[data-tool-preview]'),control=card.querySelector('[data-field]');
    const selected=JSON.parse(surface.dataset.toolOptions).find(t=>t[0]===control.value);
    const img=surface.querySelector('.tool-art');img.hidden=!selected;
    if(selected){img.src=asset(selected[1]);img.alt=selected[0];}
    else {img.removeAttribute('src');img.alt='';}
    const empty=surface.querySelector('[data-tool-empty]');if(empty)empty.hidden=Boolean(selected);
    const label=card.querySelector('[data-tool-name]');if(label)label.textContent=selected?.[0]||'—';
    flechas(surface,control.value);
    img.toggleAttribute('data-tool-illustration',Boolean(selected?.[1].startsWith('../tools/')));
    if(control.hasAttribute('data-tool-select'))updateCharacteristic(control.value);
    updateInoculation(control.value);
  };
  root.addEventListener('input',event=>{if(event.target.matches('[data-tool-select]'))showSelection(event.target.closest('.module'));});
  root.addEventListener('change',event=>{if(event.target.matches('[data-tool-select]'))showSelection(event.target.closest('.module'));});
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-tool-step]');if(!button)return;
    const surface=button.closest('[data-tool-preview]'),card=button.closest('.module');
    const input=card.querySelector('[data-field]'),options=JSON.parse(surface.dataset.toolOptions);
    if(!options.length)return;
    const index=options.findIndex(t=>t[0]===input.value),delta=Number(button.dataset.toolStep);
    const selected=options[index<0?(delta>0?0:options.length-1):(index+delta+options.length)%options.length];
    input.value=selected[0];showSelection(card);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
}
