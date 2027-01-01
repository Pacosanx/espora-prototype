const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

 
export function renderReading(label, value = '—', { id, title, html = false } = {}) {
  const safeLabel = escapeHtml(label);
  const safeId = id ? `id="${escapeHtml(id)}"` : '';
  const safeTitle = title ? ` title="${escapeHtml(title)}"` : '';
  const safeValue = html ? String(value) : escapeHtml(value);
  return `<div class="module-datum"><span>${safeLabel}</span><output ${safeId}${safeTitle}>${safeValue}</output></div>`;
}

 
export function renderModuleSection(label, bodyHtml = '', { open = false, placeholder = true, id, bodyClass = '' } = {}) {
  if (!bodyHtml && placeholder) {
    return `<div class="section module-section module-unconfigured" title="Este módulo todavía no tiene campos definidos en el diseño"><div class="module-heading">${escapeHtml(label)}</div></div>`;
  }
  const identity = id ? ` id="${escapeHtml(id)}"` : '';
  const bodyClasses = bodyClass ? ` ${escapeHtml(bodyClass)}` : '';
  return `<details class="section module-section"${identity} ${open ? 'open' : ''}><summary>${escapeHtml(label)}</summary><div class="module-body${bodyClasses}">${bodyHtml}</div></details>`;
}
