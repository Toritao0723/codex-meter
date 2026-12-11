const usage = 'https://gemini.google.com/usage';
function isUsage(url) {
  try { const u = new URL(url); return u.origin === 'https://gemini.google.com' && /^\/(?:u\/0\/)?usage\/?$/.test(u.pathname); }
  catch { return false; }
}
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type !== 'quota' || !isUsage(sender.url) || !sender.tab) return;
  // Native host is the only destination; no remote fetches.
  chrome.runtime.sendNativeMessage('local.tori.gemini_meter', message.data, response => {
    const ok = !chrome.runtime.lastError && response?.ok;
    chrome.action.setTitle({title:ok ? 'Gemini → Codex Meter: connected' : 'Gemini → Codex Meter: local bridge unavailable'});
    reply({ok:!!ok});
  });
  return true;
});
chrome.alarms.create('refresh-usage', {periodInMinutes:1});
chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== 'refresh-usage') return;
  const tabs = await chrome.tabs.query({url:['https://gemini.google.com/usage*','https://gemini.google.com/u/0/usage*']});
  const tab = tabs.find(t=>isUsage(t.url));
  if (tab?.id) chrome.tabs.reload(tab.id);
});
chrome.action.onClicked.addListener(async () => {
  const tabs = await chrome.tabs.query({url:'https://gemini.google.com/usage*'});
  if (tabs[0]?.id) chrome.tabs.update(tabs[0].id, {active:true});
  else chrome.tabs.create({url:usage});
});
