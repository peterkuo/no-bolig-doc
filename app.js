'use strict';

const el = id => document.getElementById(id);
const storageKey = 'no-bolig-doc.language';
const stateKey = 'no-bolig-doc.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

let state = loadState();
let activeTab = 'calc';
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? (options.canUndo ? 4000 : 2000);
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (undoBtn) undoBtn.hidden = !options.canUndo;
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function encodeHashState(cfg) {
  const payload = [
    cfg.ownership === 'borettslag' ? 'b' : 's',
    cfg.price,
    cfg.equity,
    cfg.income,
    cfg.existingDebt,
    cfg.fellesgjeld,
    cfg.isNewBuild ? 1 : 0,
    cfg.landValue,
    cfg.includeTinglysing ? 1 : 0,
    cfg.interestRate,
    cfg.termYears
  ].join(',');
  return '#s=' + payload;
}

function decodeHashState(hashStr) {
  if (!hashStr || !hashStr.startsWith('#s=')) return null;
  const parts = hashStr.slice(3).split(',');
  if (parts.length < 6) return null;
  return normalizeConfig({
    ownership: parts[0] === 'b' ? 'borettslag' : 'selveier',
    price: Number(parts[1]),
    equity: Number(parts[2]),
    income: Number(parts[3]),
    existingDebt: Number(parts[4]),
    fellesgjeld: Number(parts[5]),
    isNewBuild: parts[6] === '1',
    landValue: parts[7] !== undefined ? Number(parts[7]) : DEFAULT_CONFIG.landValue,
    includeTinglysing: parts[8] !== undefined ? parts[8] === '1' : true,
    interestRate: parts[9] !== undefined ? Number(parts[9]) : DEFAULT_CONFIG.interestRate,
    termYears: parts[10] !== undefined ? Number(parts[10]) : DEFAULT_CONFIG.termYears
  });
}

function loadState() {
  const fromHash = decodeHashState(location.hash);
  if (fromHash) return fromHash;
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_CONFIG);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_CONFIG);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_CONFIG);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {}
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fmtNok(amount) {
  const rounded = Math.round(Number(amount) || 0);
  return rounded.toLocaleString('nb-NO').replace(/\u00a0/g, ' ') + ' kr';
}

function fmtRatio(ratio, code) {
  if (!Number.isFinite(ratio)) return '∞';
  const s = ratio.toFixed(2);
  return code === 'nb' ? s.replace('.', ',') : s;
}

function fmtPct(pct, code) {
  const s = Number(pct || 0).toFixed(1);
  return code === 'nb' ? s.replace('.', ',') : s;
}

function fmtRate(rate, code) {
  const rounded = Math.round(Number(rate || 0) * 100) / 100;
  const s = Number.isInteger(rounded) ? rounded.toFixed(1) : String(rounded);
  return code === 'nb' ? s.replace('.', ',') : s;
}

function fmtMsg(template, vars) {
  let out = String(template || '');
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll('{' + k + '}', String(v));
  }
  return out;
}

function syncInputsFromState() {
  el('priceInput').value = String(state.price);
  el('equityInput').value = String(state.equity);
  el('incomeInput').value = String(state.income);
  el('existingDebtInput').value = String(state.existingDebt);
  el('fellesInput').value = String(state.fellesgjeld);
  el('newBuildCheck').checked = Boolean(state.isNewBuild);
  el('landValueInput').value = String(state.landValue);
  el('landValueRow').hidden = !state.isNewBuild;
  el('tinglysingCheck').checked = Boolean(state.includeTinglysing);
  el('rateInput').value = String(state.interestRate);
  el('termInput').value = String(state.termYears);

  el('ownSelveier').setAttribute('aria-pressed', state.ownership === 'selveier' ? 'true' : 'false');
  el('ownBorettslag').setAttribute('aria-pressed', state.ownership === 'borettslag' ? 'true' : 'false');

  for (const chip of document.querySelectorAll('.price-chip')) {
    const val = Number(chip.dataset.price);
    chip.classList.toggle('is-active', val === state.price);
  }
}

function setTab(tabName) {
  activeTab = tabName === 'compare' ? 'compare' : 'calc';
  const isCalc = activeTab === 'calc';
  el('tabCalc').setAttribute('aria-selected', isCalc ? 'true' : 'false');
  el('tabCompare').setAttribute('aria-selected', isCalc ? 'false' : 'true');
  el('panelCalc').classList.toggle('is-active', isCalc);
  el('panelCompare').classList.toggle('is-active', !isCalc);
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = evaluateCalculation(state);
  const act = res.active;
  const sel = res.selveier;
  const bor = res.borettslag;

  // Cross-year review due banner (R130)
  const reviewBanner = el('lawReviewBanner');
  if (reviewBanner) {
    const due = isLawReviewDue(new Date());
    reviewBanner.hidden = !due;
    if (due) {
      el('lawReviewText').textContent = fmtMsg(t.yearWarning, { due: LAW_META.reviewDue });
    }
  }

  const typeLabel = state.ownership === 'borettslag' ? t.colBorettslag : t.colSelveier;
  el('heroLabel').textContent = fmtMsg(t.heroMaxLabel, { type: typeLabel });
  el('heroMaxOutput').textContent = fmtNok(act.maxAffordablePrice);
  el('heroSub').textContent = fmtMsg(t.heroSub, {
    cash: fmtNok(act.minCashRequired),
    loan: fmtNok(act.bankLoanNeeded)
  });

  // Status badge (desktop & mobile)
  let statusText = t.statusQualified;
  let badgeClass = 'status-badge is-ok';
  if (act.bottleneck === 'both') {
    statusText = t.statusBothFail;
    badgeClass = 'status-badge is-fail';
  } else if (act.bottleneck === 'dti') {
    statusText = t.statusDtiOver;
    badgeClass = 'status-badge is-fail';
  } else if (act.bottleneck === 'equity') {
    statusText = t.statusEquityShort;
    badgeClass = 'status-badge is-warn';
  }

  const heroBadge = el('heroStatusBadge');
  heroBadge.textContent = statusText;
  heroBadge.className = badgeClass;

  const mvBadge = el('mvStatusBadge');
  mvBadge.textContent = statusText;
  mvBadge.className = badgeClass;

  el('mvDocVal').textContent = fmtNok(act.dokumentavgift);
  el('mvDtiVal').textContent = fmtRatio(act.dtiRatio, code) + 'x';
  el('mvMaxVal').textContent = fmtNok(act.maxAffordablePrice);

  // 5x DTI gauge
  const dtiPct = Number.isFinite(act.dtiRatio) ? Math.min(100, Math.max(0, (act.dtiRatio / DTI_MAX_CAP) * 100)) : 100;
  el('dtiRatioVal').textContent = fmtRatio(act.dtiRatio, code) + 'x / ' + fmtRatio(DTI_MAX_CAP, code) + 'x';
  const dtiBar = el('dtiBarFill');
  dtiBar.style.width = dtiPct.toFixed(1) + '%';
  dtiBar.className = 'bar-fill' + (!act.passesDti ? ' is-fail' : (act.dtiRatio >= 4.5 ? ' is-warn' : ''));
  el('dtiNote').textContent = act.passesDti
    ? fmtMsg(t.gaugeDtiHeadroom, { room: fmtNok(act.dtiHeadroom) })
    : fmtMsg(t.gaugeDtiShort, { over: fmtNok(act.dtiShortfall) });

  // 10% Equity / 90% LTV gauge
  const ltvBarPct = Math.min(100, Math.max(0, (act.ltvPct / LTV_MAX_PCT) * 100));
  el('ltvPctVal').textContent = fmtPct(act.ltvPct, code) + '% / ' + fmtPct(LTV_MAX_PCT, code) + '%';
  const ltvBar = el('ltvBarFill');
  ltvBar.style.width = ltvBarPct.toFixed(1) + '%';
  ltvBar.className = 'bar-fill' + (!act.passesEquity ? ' is-fail' : (act.ltvPct >= 86 ? ' is-warn' : ''));
  el('ltvNote').textContent = act.passesEquity
    ? fmtMsg(t.gaugeLtvOk, { extra: fmtNok(state.equity - act.minCashRequired) })
    : fmtMsg(t.gaugeLtvShort, { short: fmtNok(act.equityShortfall) });

  // Comparison Table
  el('thSelveier').classList.toggle('is-focus', state.ownership === 'selveier');
  el('thBorettslag').classList.toggle('is-focus', state.ownership === 'borettslag');
  el('savedPill').textContent = fmtMsg(t.compareSaved, { saved: fmtNok(res.stampDutySaved) });

  el('cmpSelPrice').textContent = fmtNok(sel.purchasePrice);
  el('cmpBorPrice').textContent = fmtNok(bor.purchasePrice);
  el('cmpSelFelles').textContent = fmtNok(sel.fellesgjeld);
  el('cmpBorFelles').textContent = fmtNok(bor.fellesgjeld);
  el('cmpSelDoc').textContent = fmtNok(sel.dokumentavgift);
  el('cmpBorDoc').textContent = fmtNok(bor.dokumentavgift);
  el('cmpSelTing').textContent = fmtNok(sel.tinglysing);
  el('cmpBorTing').textContent = fmtNok(bor.tinglysing);
  el('cmpSelCash').textContent = fmtNok(sel.minCashRequired);
  el('cmpBorCash').textContent = fmtNok(bor.minCashRequired);
  el('cmpSelLoan').textContent = fmtNok(sel.bankLoanNeeded);
  el('cmpBorLoan').textContent = fmtNok(bor.bankLoanNeeded);
  el('cmpSelDebt').textContent = fmtNok(sel.totalDebtAfter);
  el('cmpBorDebt').textContent = fmtNok(bor.totalDebtAfter);
  el('cmpSelDti').textContent = fmtRatio(sel.dtiRatio, code) + 'x';
  el('cmpBorDti').textContent = fmtRatio(bor.dtiRatio, code) + 'x';

  el('rowMonthlyLabel').textContent = fmtMsg(t.rowMonthly, {
    rate: fmtRate(state.interestRate, code),
    stress: fmtRate(act.stressRatePct, code)
  });
  el('cmpSelMonthly').textContent = fmtNok(sel.monthlyCurrent) + ' → ' + fmtNok(sel.monthlyStress);
  el('cmpBorMonthly').textContent = fmtNok(bor.monthlyCurrent) + ' → ' + fmtNok(bor.monthlyStress);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
    const params = new URLSearchParams({ app: 'no-bolig-doc', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

function updateState(patch) {
  state = normalizeConfig({ ...state, ...patch });
  saveState();
  render();
}

function bindNumericInput(id, field, parser = clampNok) {
  const input = el(id);
  if (!input) return;
  input.addEventListener('input', () => {
    const raw = input.value.trim();
    const val = raw === '' ? 0 : parser(raw, state[field]);
    updateState({ [field]: val });
    if (field === 'price') {
      for (const chip of document.querySelectorAll('.price-chip')) {
        chip.classList.toggle('is-active', Number(chip.dataset.price) === val);
      }
    }
  });
}

bindNumericInput('priceInput', 'price', clampNok);
bindNumericInput('equityInput', 'equity', clampNok);
bindNumericInput('incomeInput', 'income', clampNok);
bindNumericInput('existingDebtInput', 'existingDebt', clampNok);
bindNumericInput('fellesInput', 'fellesgjeld', clampNok);
bindNumericInput('landValueInput', 'landValue', clampNok);
bindNumericInput('rateInput', 'interestRate', clampRate);
bindNumericInput('termInput', 'termYears', clampYears);

el('ownSelveier').onclick = () => {
  updateState({ ownership: 'selveier' });
  syncInputsFromState();
};
el('ownBorettslag').onclick = () => {
  updateState({ ownership: 'borettslag' });
  syncInputsFromState();
};

for (const chip of document.querySelectorAll('.price-chip')) {
  chip.onclick = () => {
    const price = Number(chip.dataset.price);
    updateState({ price });
    syncInputsFromState();
  };
}

el('minEquityBtn').onclick = () => {
  const res = evaluateCalculation(state);
  updateState({ equity: res.active.minCashRequired });
  syncInputsFromState();
};

el('newBuildCheck').onchange = () => {
  const checked = el('newBuildCheck').checked;
  el('landValueRow').hidden = !checked;
  updateState({ isNewBuild: checked });
};

el('tinglysingCheck').onchange = () => {
  updateState({ includeTinglysing: el('tinglysingCheck').checked });
};

el('tabCalc').onclick = () => setTab('calc');
el('tabCompare').onclick = () => setTab('compare');
el('mvCompareBtn').onclick = () => setTab('compare');

el('loadSampleBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_CONFIG);
  saveState();
  syncInputsFromState();
  render();
  showToast(messages[currentLang()].sampleLoaded, { canUndo: true });
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig({
    ...DEFAULT_CONFIG,
    price: 0,
    equity: 0,
    income: 0,
    existingDebt: 0,
    fellesgjeld: 0
  });
  saveState();
  syncInputsFromState();
  render();
  showToast(messages[currentLang()].resetDone, { canUndo: true });
};

if (undoBtn) {
  undoBtn.onclick = () => {
    if (!lastUndoSnapshot) return;
    state = normalizeConfig(lastUndoSnapshot);
    lastUndoSnapshot = null;
    saveState();
    syncInputsFromState();
    render();
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  };
}

async function copyWithFallback(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
  } catch {
    showToast(failMsg);
  }
}

el('copySummary').onclick = () => {
  const code = currentLang();
  const t = messages[code];
  const res = evaluateCalculation(state);
  const act = res.active;
  const typeLabel = state.ownership === 'borettslag' ? t.colBorettslag : t.colSelveier;
  const summary = fmtMsg(t.copyTemplate, {
    type: typeLabel,
    price: fmtNok(state.price),
    equity: fmtNok(state.equity),
    income: fmtNok(state.income),
    selDoc: fmtNok(res.selveier.dokumentavgift),
    selCash: fmtNok(res.selveier.minCashRequired),
    felles: fmtNok(state.fellesgjeld),
    borCash: fmtNok(res.borettslag.minCashRequired),
    dti: fmtRatio(act.dtiRatio, code),
    ltv: fmtPct(act.ltvPct, code),
    stress: fmtRate(act.stressRatePct, code),
    monthlyStress: fmtNok(act.monthlyStress)
  });
  copyWithFallback(summary, t.copied, t.copyFallback);
};

el('share').onclick = async () => {
  const code = currentLang();
  const t = messages[code];
  const res = evaluateCalculation(state);
  const act = res.active;
  const typeLabel = state.ownership === 'borettslag' ? t.colBorettslag : t.colSelveier;
  const hash = encodeHashState(state);
  const baseUrl = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const shareUrl = baseUrl ? baseUrl + hash : '';
  const summary = fmtMsg(t.shareSummaryTemplate, {
    type: typeLabel,
    price: fmtNok(state.price),
    doc: fmtNok(act.dokumentavgift),
    saved: fmtNok(res.stampDutySaved),
    dti: fmtRatio(act.dtiRatio, code),
    ltv: fmtPct(act.ltvPct, code),
    maxPrice: fmtNok(act.maxAffordablePrice)
  });
  const fullText = shareUrl ? summary + '\n' + shareUrl : summary;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(shareUrl ? { title: t.appTitle, text: summary, url: shareUrl } : { title: t.appTitle, text: summary });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyWithFallback(fullText, t.shareCopied, t.shareFailed);
};

el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

syncInputsFromState();
setTab('calc');
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
