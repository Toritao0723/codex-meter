(() => {
  let last = '';
  function publish() {
    if (!/^\/(?:u\/0\/)?usage\/?$/.test(location.pathname)) return;
    const headings = [...document.querySelectorAll('strong,h2,h3')];
    const data = {};
    for (const [key, labels] of [['session', /^(当前用量|目前用量|Current usage)$/i], ['weekly', /^(每周限额|每週限額|每週上限|Weekly limit)$/i]]) {
      const heading = headings.find(e => labels.test(e.textContent.trim()));
      for (let parent = heading?.parentElement, depth = 0; parent && depth < 4; parent = parent.parentElement, depth++) {
        // Smallest enclosing quota section containing a percent, stopping before both pools.
        const text = parent.innerText;
        // Never climb into a container holding BOTH quota pools.
        const other = key === 'session' ? /每周限额|每週限額|每週上限|Weekly limit/i : /当前用量|目前用量|Current usage/i;
        if (other.test(text)) break;
        const parsed = GeminiQuotaParser.parseSection(text);
        if (parsed) { data[key] = parsed; if (parsed.resetsAt) break; }
      }
    }
    if (!data.session) return;
    const signature = JSON.stringify(data);
    if (signature === last) return;
    last = signature;
    chrome.runtime.sendMessage({type:'quota', data}, () => { if (chrome.runtime.lastError) last = ''; });
  }
  new MutationObserver(publish).observe(document.documentElement, {subtree:true, childList:true, characterData:true});
  setInterval(publish, 5000);
  publish();
})();
