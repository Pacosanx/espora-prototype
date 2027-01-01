import {dateLabel} from './calendar.js';

export function extractionPreviewStatus(preview,time){
 const zones=preview?.zones||[];
 const zone=zones.find(z=>z.id===preview.selected)||zones.find(z=>z.time<=time)||zones[0];
 if(!zone)return {zone:null,empty:'Sin zonas marcadas. Abrí la placa para marcar una.',caption:''};
 const caption=`Zona ${zone.id} · Sector ${zone.sector} · ${zone.date}`;
 return {zone,caption,empty:zone.time>time?`Zona ${zone.id} · disponible desde ${zone.date}`:preview.image?'':'Actualizando la vista de la placa…'};
}

export function renderExtractionPreview(host,preview,time){
 if(!host)return;
 const {zone,empty,caption}=extractionPreviewStatus(preview,time);
 const image=host.querySelector('img'),message=host.querySelector('[data-extraction-empty]'),label=host.querySelector('[data-extraction-caption]');
 const visible=!!zone&&!empty&&/^data:image\/png;base64,/.test(preview.image);
 if(visible&&image.getAttribute('src')!==preview.image)image.src=preview.image;
 if(!zone)image.removeAttribute('src');
 image.hidden=!visible;
 image.alt=zone?`Micelio · ${caption}`:'Micelio sin zonas marcadas';
 message.hidden=visible;message.textContent=empty;
 label.hidden=!zone;label.textContent=caption;
 host.dataset.zoneId=zone?String(zone.id):'';
 host.dataset.previewTime=String(preview?.time??time);
 host.title=zone?caption+' · Vista en '+dateLabel(preview?.time??time):'Marcar una zona en el visualizador de micelio';
}
