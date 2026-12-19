// Shared account switch: a single identity label, not a second card or reserved slot.
(() => {
  let selected, available = [];
  const post = body => window.webkit?.messageHandlers?.meter?.postMessage(body);
  const buttons = [...document.querySelectorAll('.provider-switch')];
  for (const button of buttons) {
    button.addEventListener('pointerdown', e => { e.stopPropagation(); post({type:'nodrag'}); });
    button.addEventListener('click', e => {
      e.stopPropagation();
      if (available.length < 2) return;
      post({type:'provider', value:available[(available.indexOf(selected) + 1) % available.length]});
    });
  }
  const ORDER = ['codex', 'gemini', 'antigravity'];
  const LABELS = {
    codex: { short: 'Codex', full: 'Codex', sticker: 'CODEX' },
    gemini: { short: 'Gemini', full: 'Gemini', sticker: 'GEMINI' },
    antigravity: { short: 'AGY', full: 'Antigravity', sticker: 'ANTIGRAVITY' },
  };
  window.updateProviderSwitch = data => {
    selected = data.provider || document.documentElement.dataset.provider;
    available = (data.providers || [selected]).filter(p => ORDER.includes(p));
    const current = LABELS[selected] || LABELS.codex;
    const english = (data.language || data.lang) === 'en';
    const nextKey = available.length > 1 ? available[(available.indexOf(selected) + 1) % available.length] : selected;
    const next = LABELS[nextKey] || LABELS.codex;
    for (const button of buttons) {
      button.disabled = available.length < 2;
      button.textContent = current.short + (available.length > 1 ? ' ⇄' : '');
      button.title = available.length > 1 ? (english ? `Switch to ${next.full}` : `切换到 ${next.full}`) : current.full;
      button.setAttribute('aria-label', button.title);
    }
    const sticker = document.querySelector('.sticker');
    if (sticker) sticker.textContent = current.sticker;
    document.title = current.full + ' Meter';
  };
})();
