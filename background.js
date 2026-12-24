// Initialize default settings on install or update
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(
    [
      "masterEnabled",
      "openOneShort",
      "removeShorts",
      "openOneReel",
      "removeReels",
      "openOneInstagramReel",
      "removeInstagramReels",
      "savedConfig",
    ],
    (result) => {
      const defaults = {
        masterEnabled:
          result.masterEnabled !== undefined ? result.masterEnabled : true,
        openOneShort:
          result.openOneShort !== undefined ? result.openOneShort : true,
        removeShorts:
          result.removeShorts !== undefined ? result.removeShorts : false,
        openOneReel:
          result.openOneReel !== undefined ? result.openOneReel : true,
        removeReels:
          result.removeReels !== undefined ? result.removeReels : false,
        openOneInstagramReel:
          result.openOneInstagramReel !== undefined
            ? result.openOneInstagramReel
            : true,
        removeInstagramReels:
          result.removeInstagramReels !== undefined
            ? result.removeInstagramReels
            : false,
        savedConfig: {
          openOneShort:
            result.savedConfig?.openOneShort ??
            result.openOneShort ??
            true,
          removeShorts:
            result.savedConfig?.removeShorts ??
            result.removeShorts ??
            false,
          openOneReel:
            result.savedConfig?.openOneReel ??
            result.openOneReel ??
            true,
          removeReels:
            result.savedConfig?.removeReels ??
            result.removeReels ??
            false,
          openOneInstagramReel:
            result.savedConfig?.openOneInstagramReel ??
            result.openOneInstagramReel ??
            true,
          removeInstagramReels:
            result.savedConfig?.removeInstagramReels ??
            result.removeInstagramReels ??
            false,
        },
      };

      chrome.storage.local.set(defaults);
    }
  );
});

const shortNavigationInProgress = new Set();

// Return to the previous page when a Short is opened while Remove Shorts is active.
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const urlToCheck = changeInfo.url;
  if (!urlToCheck) return;

  try {
    const parsed = new URL(urlToCheck);
    if (
      parsed.hostname.includes("youtube.com") &&
      parsed.pathname.startsWith("/shorts/") &&
      !shortNavigationInProgress.has(tabId)
    ) {
      shortNavigationInProgress.add(tabId);
      chrome.storage.local.get(["masterEnabled", "removeShorts"], (data) => {
        if (data.masterEnabled && data.removeShorts) {
          chrome.tabs.goBack(tabId);
        }
        setTimeout(() => shortNavigationInProgress.delete(tabId), 1000);
      });
    }
  } catch (e) {
    // Ignore invalid URL parsing
  }
});
