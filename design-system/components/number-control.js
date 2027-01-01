 
 
const controls = new WeakMap();

 
 
export function prepareNumberSnapshots(root) {
  let count=0;
  for(const container of root.querySelectorAll('.number-control:not(.espora-number-control)')) {
    container.classList.add('espora-number-control','espora-number-snapshot');
    for(const input of container.querySelectorAll('input')){input.readOnly=true;input.tabIndex=-1;}
    for(const button of container.querySelectorAll('button')){button.disabled=true;button.tabIndex=-1;}
    count++;
  }
  return count;
}

export function normalizeNumber(value, {min = -Infinity, max = Infinity, step = 1, stepBase, snapToStep = true} = {}) {
  if (value == null || String(value).trim() === '' || !Number.isFinite(Number(value))) return null;
  const base = Number.isFinite(stepBase) ? stepBase : Number.isFinite(min) ? min : 0;
  let number = Math.min(max, Math.max(min, Number(value)));
  if (snapToStep && Number.isFinite(step) && step > 0) {
    number = base + Math.round((number - base) / step) * step;
    if (number > max) number = base + Math.floor((max - base) / step) * step;
  }
  return Number(Math.min(max, Math.max(min, number)).toFixed(10));
}

 
export function formattedNumberAdapter({suffix = '', emptyStepValue} = {}) {
  return {
    allowEmpty: true, emptyStepValue,
    parse(value) {
      const text = String(value ?? '').trim();
      if (!text || text === 'Por definir') return null;
      const match = text.match(/^(-?\d+(?:[.,]\d+)?)(.*)$/);
      if (!match || (match[2].trim() && match[2].trim() !== suffix.trim())) return null;
      return Number(match[1].replace(',', '.'));
    },
    format(value) { return String(value).replace('.', ',') + suffix; },
  };
}

export function bindNumberControl(doc, {sourceId, sourceElement, readoutId, minusId, plusId, increment, unit, label, container: givenContainer, minusElement, plusElement, limits: givenLimits, sourceAdapter}) {
  const source = sourceElement || doc.getElementById(sourceId);
  if (!source) throw new Error(`Falta el origen del control: ${sourceId}`);
  if (controls.has(source)) return controls.get(source);
  const readout = readoutId ? doc.getElementById(readoutId) : null;
  const minus = minusElement || (minusId ? doc.getElementById(minusId) : doc.querySelector(`[data-step="${sourceId}:-${increment}"]`));
  const plus = plusElement || (plusId ? doc.getElementById(plusId) : doc.querySelector(`[data-step="${sourceId}:${increment}"]`));
  const container = givenContainer || (readout || source).closest('.stepper,.temperature-stepper');
  if (!container || !minus || !plus) throw new Error(`Estructura incompleta: ${sourceId}`);
  const limits = givenLimits || {
    min: source.hasAttribute('min') ? Number(source.min) : -Infinity,
    max: source.hasAttribute('max') ? Number(source.max) : Infinity,
    step: source.step === 'any' ? NaN : Number(source.step || 1),
  };
  const separateEditor = Boolean(readout || sourceAdapter);
  const parseSource = sourceAdapter?.parse || (value => value);
  const formatSource = sourceAdapter?.format || (value => String(value));
  const editor = separateEditor ? doc.createElement('input') : source;
  const valueBox = doc.createElement('span');
  valueBox.className = 'espora-number-value';
  container.classList.add('espora-number-control');
  container.dataset.numberSource = sourceId;
  minus.setAttribute('aria-label', `Reducir ${label}`);
  plus.setAttribute('aria-label', `Aumentar ${label}`);
  if (separateEditor) {
    editor.type = 'number';
    editor.id = `${sourceId}-editor`;
    (readout || source).before(valueBox);
    (readout || source).hidden = true;
    for (const attr of ['min', 'max', 'step']) {
      const value = givenLimits?.[attr] ?? source.getAttribute(attr);
      if (value != null && Number.isFinite(Number(value))) editor.setAttribute(attr, value);
    }
     
     
    if (sourceAdapter && Number.isFinite(limits.stepBase)) {
      editor.step = 'any';
      editor.dataset.step = String(limits.step);
    }
  } else {
    const previous = editor.parentElement;
    editor.before(valueBox);
     
    if (previous !== container) {
      container.insertBefore(valueBox, previous);
      previous.remove();
    }
  }
  if (sourceAdapter) editor.placeholder = source.placeholder || '';
  const fitEditor = () => {
    if (sourceAdapter) container.style.setProperty('--espora-control-number-width', `${Math.max(1,editor.value.length || editor.placeholder.length)}ch`);
  };
  editor.classList.add('espora-number-input');
  editor.setAttribute('aria-label', label);
  editor.inputMode = 'decimal';
  valueBox.append(editor);
  if (unit) {
    const suffix = doc.createElement('span');
    suffix.className = 'espora-number-unit';
    suffix.textContent = unit;
    suffix.setAttribute('aria-hidden', 'true');
    valueBox.append(suffix);
  }
  let committed = normalizeNumber(parseSource(source.value), limits), dirty = false;
  const emit = type => source.dispatchEvent(new doc.defaultView.Event(type, {bubbles: true}));
  const invalid = () => {
    const bad = editor.value.trim() === '' || !Number.isFinite(editor.valueAsNumber) || !editor.validity.valid || (sourceAdapter && normalizeNumber(editor.value, limits) !== editor.valueAsNumber);
    if (bad) editor.setAttribute('aria-invalid', 'true');
    else editor.removeAttribute('aria-invalid');
    return bad;
  };
  function sync(resetDraft = false) {
    const value = normalizeNumber(parseSource(source.value), limits);
    if (value == null && !sourceAdapter?.allowEmpty) return;
    const externalChange = value !== committed;
    committed = value;
    if (doc.activeElement !== editor || externalChange || resetDraft === true) {
      editor.value = value == null ? '' : String(value);
      editor.removeAttribute('aria-invalid');
      dirty = false;
    }
    fitEditor();
    editor.disabled = source.disabled;
    minus.disabled = source.disabled;
    plus.disabled = source.disabled;
    limitButtons();
  }
   
   
  function limitButtons() {
    const atMin = committed != null && Number.isFinite(limits.min) && committed <= limits.min;
    const atMax = committed != null && Number.isFinite(limits.max) && committed >= limits.max;
    if (atMin) minus.setAttribute('aria-disabled', 'true'); else minus.removeAttribute('aria-disabled');
    if (atMax) plus.setAttribute('aria-disabled', 'true'); else plus.removeAttribute('aria-disabled');
  }
  function write(value) {
    const next = normalizeNumber(value, limits);
    if (next == null) return;
    const changed = next !== committed;
    source.value = formatSource(next);
    editor.value = String(next);
    fitEditor();
    committed = next;
    editor.removeAttribute('aria-invalid');
    limitButtons();
    if (changed) emit('input');
  }
  function commit() {
    const next = normalizeNumber(editor.value, limits);
    if (next == null && committed == null) {editor.value = '';editor.removeAttribute('aria-invalid');}
    else write(next == null ? committed : next);
    if (dirty && source !== editor) emit('change');
    dirty = false;
  }
  editor.addEventListener('input', event => {
    dirty = true;
    fitEditor();
    if (invalid()) {
       
      if (source === editor) event.stopImmediatePropagation();
      return;
    }
    committed = editor.valueAsNumber;
    if (source !== editor) {
      source.value = formatSource(editor.valueAsNumber);
      emit('input');
    }
  }, true);
  editor.addEventListener('change', commit);
  editor.addEventListener('blur', commit);
  editor.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); commit(); }
    if (event.key === 'Escape') { event.preventDefault(); editor.value = committed == null ? '' : String(committed); editor.removeAttribute('aria-invalid'); fitEditor(); dirty = false; }
  });
  source.addEventListener('input', sync);
  const stepFrom = () => committed ?? sourceAdapter?.emptyStepValue ?? 0;
  minus.onclick = () => { if (minus.getAttribute('aria-disabled') === 'true') return; sync(); write(stepFrom() - increment); emit('change'); };
  plus.onclick = () => { if (plus.getAttribute('aria-disabled') === 'true') return; sync(); write(stepFrom() + increment); emit('change'); };
  const Observer = doc.defaultView.MutationObserver;
  const observer = new Observer(sync);
   
   
  if (readout) observer.observe(readout, {childList: true, subtree: true, characterData: true});
  observer.observe(source, {attributes: true, attributeFilter: ['disabled']});
  const api = {sync, source, editor};
  controls.set(source, api);
  sync();
  return api;
}

 
 
export function syncNumberControl(doc, sourceId, resetDraft = false) {
  controls.get(doc.getElementById(sourceId))?.sync(resetDraft);
}

