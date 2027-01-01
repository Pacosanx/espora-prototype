const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=file=>`<img src="./assets/figma/${file}" alt="" draggable="false">`;
export function renderNodeShell(n,{selected=false}={}){
  return `<article class="node${selected?' selected':''}${n.newNode?` new-node new-node-${n.kind}`:''}" data-id="${n.id}"${n.figma?` data-figma-node="${n.figma}"`:''} aria-label="Nodo ${escape(n.title)}" style="left:${n.x}px;top:${n.y}px;width:${n.width}px;height:${n.height}px;--type:var(--${n.type});--type-dark:var(--${n.type}-dark)${n.newNode?`;--new-node-body-height:${n.height-66}px`:''}">
    <header class="node-header">${img(n.dot)}<button class="node-title" aria-pressed="${selected}">${escape(n.title)}</button><button class="more" aria-label="Opciones de ${escape(n.title)}">•••</button></header>
    <button class="port input" aria-label="Input de ${escape(n.title)}">${img(n.input)}</button><button class="port output" aria-label="Output de ${escape(n.title)}">${img(n.output)}</button>
    <div class="node-body ${n.bodyClass||n.id+'-body'}">${n.body}</div></article>`;
}
