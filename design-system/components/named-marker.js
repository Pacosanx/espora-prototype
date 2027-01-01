 
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export {escape as escapeMarkerText};
export function namedMarker(id) {
  const safe = escape(id);
  return `<div class="named-marker-row"><label for="marker-name-${safe}">Marcar en la línea de tiempo</label><div class="named-marker-field"><input id="marker-name-${safe}" type="text" maxlength="64" placeholder="Nombre..." aria-label="Nombre del marcador"><button type="button" id="${safe}" aria-label="Colocar marcador en la línea de tiempo"><img src="/espora-prototype/assets/figma/named-marker-add.svg" width="16.1716" height="24" alt=""></button></div></div>`;
}
export function bindNamedMarker(root, id, onSubmit) {
  const input = root.querySelector(`[id="marker-name-${id}"]`);
  const button = root.querySelector(`[id="${id}"]`);
  if (!input || !button) throw new Error(`Falta el control de marcador ${id}`);
  const submit = () => {
    if (button.disabled || input.disabled) return;
    if (onSubmit(input.value.trim()) !== false) input.value = '';
  };
  button.onclick = submit;
  const keydown = event => {
    if (event.key !== 'Enter' || event.isComposing || event.repeat) return;
    event.preventDefault();
    submit();
  };
  input.addEventListener('keydown', keydown);
  return () => { if (button.onclick === submit) button.onclick = null; input.removeEventListener('keydown', keydown); };
}
