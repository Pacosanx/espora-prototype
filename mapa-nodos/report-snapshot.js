 
 
export function snapshotFromDocument(doc){
  return [...doc.querySelectorAll('.node[data-id]')].map(node=>({
    id:node.dataset.id,
    title:node.querySelector('.node-title')?.textContent.trim()||node.dataset.id,
    modules:[...node.querySelectorAll('.module')].filter(m=>!m.hidden&&m.querySelector('[data-field]')).map(m=>({
      title:m.querySelector('h3')?.textContent.trim()||'Módulo',
      fields:[...m.querySelectorAll('[data-field]')].map(input=>({
        label:(m.querySelector(`label[for="${CSS.escape(input.id)}"]`)||input.closest('.row')?.querySelector('label,span'))?.textContent.trim()||input.dataset.field,
        value:input.value
      }))
    }))
  }));
}
