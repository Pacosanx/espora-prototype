 
 
 
import {grams} from './substrate-moisture.js';
const show=g=>g>=1000?{cantidad:(g/1000).toLocaleString('es-AR',{maximumFractionDigits:2,useGrouping:false}),unidad:'kg'}:{cantidad:g.toLocaleString('es-AR',{maximumFractionDigits:1,useGrouping:false}),unidad:'g'};

export function doseReading({masaSpawn,inicio,origen}={}){
 const g=grams(/\d/.test(String(masaSpawn??''))&&!/[a-z]/i.test(String(masaSpawn))?`${masaSpawn} g`:masaSpawn);
 if(g===null||!(g>0))return {estado:'sin-masa',texto:'Se completa con la «Masa de spawn» de la Proporción de spawn.',lecturas:null};
 const {cantidad,unidad}=show(g);
 return {estado:'calculada',texto:'Dosis tomada de la masa de spawn cargada en este nodo.',
  lecturas:{cantidad,unidad,instante:String(inicio??'').trim()||'—',origen:String(origen??'').trim()||'—'}};
}
