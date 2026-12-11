// Parse only a quota section, never conversations, profile or account details.
(function (root) {
  function parseSection(text, now = new Date()) {
    const used = text.match(/(?:已使用|已用|已使用量)\s*(\d+(?:\.\d+)?)\s*%|(?:(\d+(?:\.\d+)?)\s*%\s*used)|(?:used\s*(\d+(?:\.\d+)?)\s*%)/i);
    if (!used) return null;
    const percentUsed = Number(used[1] ?? used[2] ?? used[3]);
    if (!Number.isFinite(percentUsed) || percentUsed < 0 || percentUsed > 100) return null;
    const resetText = text.match(/(?:重置時間|重置时间|resets?(?:\s+(?:at|on|in))?)\s*[:：]?\s*([^\n]+)/i)?.[1];
    let resetsAt = null;
    if (resetText) {
      const numeric = resetText.match(/^(?:(\d{1,2})月(\d{1,2})日\s*)?(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
      if (numeric) {
        const [, month, day, hour, minute, period] = numeric;
        const hour24 = period ? (+hour % 12) + (period.toUpperCase() === "PM" ? 12 : 0) : +hour;
        if (+hour < 24 && (!period || (+hour >= 1 && +hour <= 12)) && +minute < 60 && (!month || (+month >= 1 && +month <= 12 && +day >= 1 && +day <= 31))) {
          const date = new Date(now);
          if (month) date.setFullYear(now.getFullYear(), +month - 1, +day);
          date.setHours(hour24, +minute, 0, 0);
          if (date <= now) month ? date.setFullYear(date.getFullYear() + 1) : date.setDate(date.getDate() + 1);
          resetsAt = date.getTime();
        }
      } else {
        // Unsupported/localized prose stays unknown rather than inventing a countdown.
        const duration = resetText.match(/^(\d+)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/i);
        if (duration) resetsAt = now.getTime() + +duration[1] * (/^h/i.test(duration[2]) ? 3600000 : 60000);
      }
    }
    return {percentUsed, resetsAt};
  }
  root.GeminiQuotaParser = {parseSection};
  if (typeof module !== 'undefined') module.exports = root.GeminiQuotaParser;
})(typeof globalThis !== 'undefined' ? globalThis : this);
