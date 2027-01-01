 
export async function loadDatabase(base=new URL('./',import.meta.url)){
  const read=async path=>{const response=await fetch(new URL(path,base),{cache:'no-cache'});if(!response.ok)throw new Error(`No se pudo leer ${path} (${response.status}).`);return response.json();};
  const [schema,sources,index]=await Promise.all([read('esquema.json'),read('fuentes.json'),read('indice.json')]);
  const strains=await Promise.all(index.cepas.map(id=>read(`cepas/${id}.json`)));
  return {schema,sources,strains,defaultId:index.por_defecto};
}

