const escapeHTML=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const subject=label=>String(label).replace(/^(?:(?:Mostrar|Ocultar)\s+)+/i,'');
const eyeImage=on=>`<img src="/espora-prototype/assets/figma/${on?'eye':'eyeOff'}.svg" width="20" height="20" alt="">`;

export function renderVisibilityButton(id,label,on=false,disabled=false){
 const visibleLabel=`${on?'Ocultar':'Mostrar'} ${subject(label)}`;
 return `<button class="eye" id="${escapeHTML(id)}" aria-label="${escapeHTML(visibleLabel)}" aria-pressed="${on}" ${disabled?'disabled':''}>${eyeImage(on)}</button>`;
}

export function setVisibility(button,on){
 if(!button)return;
 const visible=Boolean(on),label=subject(button.getAttribute('aria-label')||'');
 button.setAttribute('aria-pressed',String(visible));
 button.innerHTML=eyeImage(visible);
 button.setAttribute('aria-label',`${visible?'Ocultar':'Mostrar'} ${label}`);
}
