const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const inoculationTools=[
 {name:'Pinza estéril',asset:'bdfd1.svg',fields:['Material','Puntos','Fragmentos','Técnica']},
 {name:'Guantes estériles',asset:'eff0c.svg',fields:['Material','Técnica','Spawn rate']}
];
export function renderInoculationProperties(nodeId,name,values={}){
 const tool=inoculationTools.find(tool=>tool.name===name);
 const fields=['Material','Técnica',...(tool?.fields||[]).filter(label=>!['Material','Técnica'].includes(label))];
 return `<div class="fields" data-inoculation-properties data-inoculation-tool="${escape(tool?.name||'')}">${fields.map(label=>{
  const common={Material:'material',Técnica:'technique'}[label];
  const specificIndex=label==='Spawn rate'?1:tool?.fields.indexOf(label);
  const id=common?`${nodeId}-inoculation-${common}`:`${nodeId}-inoculation-${tool===inoculationTools[0]?'forceps':'gloves'}-${specificIndex}`;
  return `<div class="row"><label for="${id}">${label}</label><input class="espora-map-field" id="${id}" data-field="${id}" data-designed-field data-design-title="Inoculación" data-manual${label==='Spawn rate'?' data-unit="%" data-control-default="0 %"':''} placeholder="—" value="${escape(values[id]||'')}"></div>`;
 }).join('')}</div>`;
}
