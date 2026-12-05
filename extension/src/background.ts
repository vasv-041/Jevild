/// <reference types="chrome" />
chrome.runtime.onInstalled.addListener(() => {
  // User-triggered extension only; no passive tab monitoring or background scraping.
});
