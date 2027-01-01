 
export function installViewerExport({name, capture}) {
 const section=document.createElement('details');
 section.className='section viewer-export';section.open=true;
 section.innerHTML=`<summary>EXPORTAR</summary><div class="section-body"><p class="export-description">Guardá la vista actual de la simulación, sin la interfaz.</p><button type="button" class="export-jpg" disabled>Exportar JPG</button><p class="export-status" role="status" aria-live="polite"></p></div>`;
 document.querySelector('.inspector-scroll').appendChild(section);
 const button=section.querySelector('button'),status=section.querySelector('[role=status]');
 button.addEventListener('click',async()=>{
  button.disabled=true;status.textContent='Preparando imagen…';
  try {
    
   const source=capture(),image=document.createElement('canvas');
   if(!source.width||!source.height)throw new Error('La vista no tiene dimensiones.');
   image.width=source.width;image.height=source.height;
   const context=image.getContext('2d');
   context.fillStyle='#040506';context.fillRect(0,0,image.width,image.height);
   context.drawImage(source,0,0);
   const blob=await new Promise((resolve,reject)=>image.toBlob(value=>value?resolve(value):reject(new Error('No se pudo generar el JPG.')),'image/jpeg',.95));
   const url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download=`espora-${name}-${new Date().toISOString().replace(/[:.]/g,'-')}.jpg`;
   document.body.appendChild(link);
   try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
   status.textContent=`JPG preparado · ${image.width} × ${image.height} px`;
  }catch(error){console.error('Exportación JPG:',error);status.textContent='No se pudo exportar la imagen. Volvé a intentarlo.';}
  finally{button.disabled=false;}
 });
 return {enable(){button.disabled=false;}};
}
