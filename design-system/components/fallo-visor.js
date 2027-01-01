 
 
 
 
 
export function explicarFallo(error){
 const tecnico=String(error?.message||error||'').trim();
 if(/webgl|context/i.test(tecnico))return {texto:'Este navegador no pudo iniciar la vista 3D (WebGL). Activá la aceleración por hardware en su configuración o probá con otro navegador.',tecnico};
 if(/fetch|network|load|import/i.test(tecnico))return {texto:'No se pudieron cargar los archivos del visor. Revisá que el servidor de Espora siga abierto.',tecnico};
 return {texto:tecnico||'Error desconocido.',tecnico};
}

export function mostrarFallo(caja,error,que='el visor'){
 if(!caja)return;console.error(error);
 const {texto,tecnico}=explicarFallo(error),doc=caja.ownerDocument;
 caja.hidden=false;caja.classList.add('error');caja.setAttribute('role','alert');caja.replaceChildren();
 const titulo=doc.createElement('p');titulo.textContent=`No se pudo abrir ${que}.`;
 const detalle=doc.createElement('small');detalle.textContent=texto;if(tecnico&&tecnico!==texto)detalle.title=tecnico;
 const boton=doc.createElement('button');boton.type='button';boton.textContent='Volver a intentar';boton.onclick=()=>doc.defaultView.location.reload();
 caja.append(titulo,detalle,boton);
}

 
 
export function vigilarArranque(caja,que){
 const win=caja?.ownerDocument?.defaultView;if(!win)return ()=>{};
 const alFallar=evento=>{if(caja.hidden||caja.classList.contains('error'))return;mostrarFallo(caja,evento.error||evento.reason||evento.message,que);};
 win.addEventListener('error',alFallar);win.addEventListener('unhandledrejection',alFallar);
 return ()=>{win.removeEventListener('error',alFallar);win.removeEventListener('unhandledrejection',alFallar);};
}
