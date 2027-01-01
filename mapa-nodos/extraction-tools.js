const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset=file=>`./assets/figma/${file}`;

export const extractionTools=[
  {name:'Asa de siembra',asset:'e1959.svg',characteristic:'Tamaño',key:'1'},
  {name:'Pinza estéril',asset:'bdfd1.svg',characteristic:'Tamaño',key:'pinza-size'},
  {name:'Bisturí',asset:'../tools/scalpel.svg',characteristic:'Hoja',key:'scalpel-blade'},
  {name:'Sacabocados',asset:'../tools/cork-borer.svg',characteristic:'Diámetro (mm)',key:'cork-borer-diameter',unit:'mm'}
];
export function extractionCharacteristicKey(nodeId,name){
  const tool=extractionTools.find(t=>t.name===name)||extractionTools[0];
  return nodeId==='extraction'&&tool.key==='1'?'extraction-1':`${nodeId}-extraction-${tool.key}`;
}
export function renderExtractionCharacteristic(nodeId,name,value=''){
  const tool=extractionTools.find(t=>t.name===name)||extractionTools[0];
  const id=nodeId==='extraction'?'extraction-1':`${nodeId}-extraction-1`,key=extractionCharacteristicKey(nodeId,name);
  return `<div class="row" data-extraction-characteristic data-characteristic-tool="${escape(name)}"><label for="${id}">${tool.characteristic}</label><input class="espora-map-field" id="${id}" data-field="${key}" data-designed-field data-design-title="Extracción" data-manual${tool.characteristic==='Hoja'?' data-text-value':''}${tool.unit?' data-unit="mm" data-control-default="0 mm"':''} placeholder="${tool.characteristic==='Hoja'?'N.º de hoja':'—'}" value="${escape(value)}"></div>`;
}
export function renderExtractionTool(nodeId,value=''){
  const selected=extractionTools.find(t=>t.name===value),options=extractionTools.map(t=>[t.name,t.asset]);
  const fieldId=`${nodeId}-tool-selection`;
  return `<div class="tool-preview" data-tool-preview data-tool-options="${escape(JSON.stringify(options))}"><button type="button" data-tool-step="-1" aria-label="Herramienta anterior"><img src="${asset('d6abc.svg')}" alt=""></button><span data-tool-empty${selected?' hidden':''}>Elegí una herramienta</span><img${selected?` src="${asset(selected.asset)}"`:''} alt="${escape(selected?.name||'')}" class="tool-art"${selected?.asset.startsWith('../tools/')?' data-tool-illustration':''}${selected?'':' hidden'}><button type="button" data-tool-step="1" aria-label="Herramienta siguiente"><img src="${asset('2c373.svg')}" alt=""></button></div><small data-tool-name aria-live="polite">${escape(selected?.name||'—')}</small><input type="hidden" id="${fieldId}" data-field="${fieldId}" data-tool-select data-manual value="${escape(selected?.name||'')}">`;
}
