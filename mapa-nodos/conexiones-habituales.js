 
 
const PASOS=[
 ['Nutrientes','Sustrato'],['Hidratación','Sustrato'],['Mezcla de sustrato','Sustrato'],['Sustrato','Esterilización'],['Sustrato','Pasteurización'],
 ['Cepa','Placa de Petri'],['Sustrato','Placa de Petri'],['Esterilización','Placa de Petri'],['Esterilización','Spawn'],['Pasteurización','Inoculación'],['Cepa','Cultivo líquido'],['Cepa','Fructificación'],
 ['Placa de Petri','Extracción'],['Placa de Petri','Contaminación'],['Cultivo líquido','Inoculación'],['Extracción','Inoculación'],
 ['Inoculación','Spawn'],['Inoculación','Sustrato'],['Spawn','Inoculación'],['Sustrato','Fructificación'],['Fructificación','Primordio'],['Fructificación','Seta'],['Primordio','Seta'],
 ['Seta','Cosecha'],['Seta','Esporada'],['Seta','Indusio'],['Primordio','Volva'],['Cosecha','Secado'],['Cosecha','Almacenamiento de cosecha'],
 ['Humidificación','Humedad relativa'],['Ventilación','CO₂'],['Iluminación','Luz'],['Control térmico','Temperatura'],['Humidificación','Sustrato'],
 ...['Temperatura','Humedad relativa','CO₂','Luz'].map(name=>[name,'Fructificación']),
 ...['Temperatura','Humedad relativa'].flatMap(name=>['Placa de Petri','Spawn','Sustrato'].map(to=>[name,to]))
];
export function habituales(name,direction,limit=5){
 const [propio,otro]=direction==='input'?[1,0]:[0,1];
 return [...new Set(PASOS.filter(paso=>paso[propio]===name).map(paso=>paso[otro]))].slice(0,limit);
}
export const NOMBRES=[...new Set(PASOS.flat())];
