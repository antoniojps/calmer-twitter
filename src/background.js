chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('pages/setup.html') });
});

// "Leave X" closes the tab, unless that would close the whole window.
chrome.runtime.onMessage.addListener(async (message, { tab }) => {
  if (message !== 'leave' || !tab) return;
  const tabs = await chrome.tabs.query({ windowId: tab.windowId });
  if (tabs.length === 1) await chrome.tabs.create({ windowId: tab.windowId });
  chrome.tabs.remove(tab.id);
});
