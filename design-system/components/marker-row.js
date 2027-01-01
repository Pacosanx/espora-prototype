 
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

 
export function markerParts(label){const at=String(label).indexOf(' · ');return at<0?{name:String(label),detail:''}:{name:label.slice(0,at),detail:label.slice(at+3)};}

 
export function markerRowContent(label,time){
 const {name,detail}=markerParts(label);
 return `<span class="marker-row-text"><span class="marker-row-name">${escapeHtml(name)}</span>${detail?`<span class="marker-row-detail">${escapeHtml(detail)}</span>`:''}</span><span class="marker-row-time">${String(time).split(' · ').map(part=>`<span>${escapeHtml(part)}</span>`).join('')}</span>`;
}

 
export function fillMarkerRow(button,label,time){button.classList.add('module-marker-link','marker-row');button.innerHTML=markerRowContent(label,time);button.setAttribute('aria-label',`${label} · ${time}`);return button;}
