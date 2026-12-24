(() => {
  if (window.__scrollBlockerInstagramLoaded) return;
  window.__scrollBlockerInstagramLoaded = true;

  const config = {
    masterEnabled: true,
    openOneInstagramReel: true,
    removeInstagramReels: false,
  };
  const HIDDEN_ATTRIBUTE = "data-sb-instagram-reel-hidden";
  const REMOVE_REELS_STYLE_ID = "sb-remove-instagram-reels";
  const SINGLE_REEL_STYLE_ID = "sb-single-instagram-reel";
  let observer = null;
  let observerDebounce = null;
  let lastUrl = location.href;
  let scrollLockAttached = false;

  function isReelPage() {
    return /^\/reels?\//.test(location.pathname);
  }

  function getReelLinks() {
    return document.querySelectorAll(
      'a[href^="/reel/"], a[href^="/reels/"], a[href*="instagram.com/reel/"], a[href*="instagram.com/reels/"]'
    );
  }

  function hideAllReels() {
    for (const link of getReelLinks()) {
      const card = link.closest('article, [role="article"]') || link;
      card.setAttribute(HIDDEN_ATTRIBUTE, "true");
    }
  }

  function restoreReels() {
    document
      .querySelectorAll(`[${HIDDEN_ATTRIBUTE}]`)
      .forEach((element) => element.removeAttribute(HIDDEN_ATTRIBUTE));
  }

  function injectStyle(id, css) {
    let style = document.getElementById(id);
    if (!style) {
      style = document.createElement("style");
      style.id = id;
      (document.head || document.documentElement).appendChild(style);
    }
    if (style.textContent !== css) style.textContent = css;
  }

  function removeStyle(id) {
    document.getElementById(id)?.remove();
  }

  function isInteractiveTarget(target) {
    return target instanceof Element && Boolean(
      target.closest(
        'input, textarea, [contenteditable="true"], [role="textbox"], [role="dialog"], [aria-label*="Comment" i]'
      )
    );
  }

  function preventReelNavigation(event) {
    if (isInteractiveTarget(event.target)) return;
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function preventReelScroll(event) {
    if (isInteractiveTarget(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function enableSingleReel() {
    injectStyle(
      SINGLE_REEL_STYLE_ID,
      `
        [aria-label="Next" i],
        [aria-label="Previous" i],
        [aria-label="Next video" i],
        [aria-label="Previous video" i],
        [aria-label="Next reel" i],
        [aria-label="Previous reel" i],
        button[aria-label*="next" i],
        button[aria-label*="previous" i],
        button[aria-label*="up" i],
        button[aria-label*="down" i],
        [role="button"][aria-label*="next" i],
        [role="button"][aria-label*="previous" i],
        [role="button"][aria-label*="up" i],
        [role="button"][aria-label*="down" i],
        button[title*="next" i],
        button[title*="previous" i],
        button[title*="up" i],
        button[title*="down" i],
        [data-testid*="next" i],
        [data-testid*="previous" i] {
          display: none !important;
        }
      `
    );
    if (scrollLockAttached) return;
    window.addEventListener("wheel", preventReelScroll, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchmove", preventReelScroll, {
      passive: false,
      capture: true,
    });
    window.addEventListener("keydown", preventReelNavigation, true);
    scrollLockAttached = true;
  }

  function disableSingleReel() {
    removeStyle(SINGLE_REEL_STYLE_ID);
    if (!scrollLockAttached) return;
    window.removeEventListener("wheel", preventReelScroll, true);
    window.removeEventListener("touchmove", preventReelScroll, true);
    window.removeEventListener("keydown", preventReelNavigation, true);
    scrollLockAttached = false;
  }

  function startObserver() {
    if (observer || !document.documentElement) return;
    observer = new MutationObserver(() => {
      clearTimeout(observerDebounce);
      observerDebounce = setTimeout(applyState, 100);
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  function stopObserver() {
    observer?.disconnect();
    observer = null;
    clearTimeout(observerDebounce);
  }

  function applyState() {
    const onReelPage = isReelPage();

    if (!config.masterEnabled) {
      removeStyle(REMOVE_REELS_STYLE_ID);
      disableSingleReel();
      restoreReels();
      stopObserver();
      return;
    }

    if (config.removeInstagramReels) {
      if (onReelPage) {
        window.history.back();
        return;
      }
      disableSingleReel();
      restoreReels();
      injectStyle(
        REMOVE_REELS_STYLE_ID,
        `
          [${HIDDEN_ATTRIBUTE}="true"],
          a[href^="/reel/"],
          a[href^="/reels/"] {
            display: none !important;
          }
        `
      );
      hideAllReels();
      startObserver();
      return;
    }

    removeStyle(REMOVE_REELS_STYLE_ID);
    restoreReels();

    if (config.openOneInstagramReel && onReelPage) {
      enableSingleReel();
      startObserver();
    } else {
      disableSingleReel();
      stopObserver();
    }
  }

  function handleNavigation() {
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    setTimeout(applyState, 200);
  }

  window.addEventListener("popstate", handleNavigation);
  window.setInterval(handleNavigation, 600);

  chrome.storage.local.get(
    ["masterEnabled", "openOneInstagramReel", "removeInstagramReels"],
    (result) => {
      config.masterEnabled = result.masterEnabled ?? true;
      config.openOneInstagramReel = result.openOneInstagramReel ?? true;
      config.removeInstagramReels = result.removeInstagramReels ?? false;
      applyState();
    }
  );

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.masterEnabled) {
      config.masterEnabled = changes.masterEnabled.newValue;
    }
    if (changes.openOneInstagramReel) {
      config.openOneInstagramReel = changes.openOneInstagramReel.newValue;
    }
    if (changes.removeInstagramReels) {
      config.removeInstagramReels = changes.removeInstagramReels.newValue;
    }
    applyState();
  });
})();
