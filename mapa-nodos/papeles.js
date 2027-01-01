 
 
 
const FRUTA=new Set(['Fructificación','Primordio','Seta','Racimo','Cosecha']);
 
export function papeles(nodes,links=[]){
 const nombre=new Map(nodes.map(n=>[n.id,n.name])),salidas=id=>links.filter(l=>l.from===id).map(l=>l.to),entradas=id=>links.filter(l=>l.to===id).map(l=>l.from);
 const llega=id=>{const vistos=new Set([id]);let frente=[id];while(frente.length){const sigue=[];for(const n of frente)for(const d of salidas(n)){if(FRUTA.has(nombre.get(d)))return true;if(!vistos.has(d)){vistos.add(d);sigue.push(d);}}frente=sigue;}return false;};
 const sustratos=nodes.filter(n=>n.name==='Sustrato');
 const esMedio=n=>/gelificad|l[ií]quid/i.test(n.tipo||'')||salidas(n.id).some(d=>nombre.get(d)==='Placa de Petri');
 const cultivo=sustratos.filter(n=>!esMedio(n)),bulk=(cultivo.find(n=>llega(n.id))||cultivo[0])?.id??null;
 const inoculaciones=nodes.filter(n=>n.name==='Inoculación').map(n=>n.id),spawn=nodes.find(n=>n.name==='Spawn')?.id??null;
 const hacia=id=>id&&entradas(id).find(e=>nombre.get(e)==='Inoculación')||null,alSustrato=hacia(bulk);
 const alGrano=hacia(spawn)||inoculaciones.find(id=>id!==alSustrato||!spawn)||null;
 return {bulk,medio:sustratos.find(esMedio)?.id??null,inoculation:alGrano,inoculationBulk:alSustrato&&alSustrato!==alGrano?alSustrato:inoculaciones.find(id=>id!==alGrano)&&spawn&&!alSustrato?inoculaciones.find(id=>id!==alGrano):null};
}
