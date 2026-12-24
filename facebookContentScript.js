(() => {
  if (window.__scrollBlockerFacebookLoaded) return;
  window.__scrollBlockerFacebookLoaded = true;

  const config = {
    masterEnabled: true,
    openOneReel: true,
    removeReels: false,
  };
  const HIDDEN_ATTRIBUTE = "data-sb-reel-hidden";
  const REMOVE_REELS_STYLE_ID = "sb-remove-facebook-reels";
  const SINGLE_REEL_STYLE_ID = "sb-single-facebook-reel";
  let observer = null;
  let observerDebounce = null;
  let lastUrl = location.href;
  let scrollLockAttached = false;

  function isReelPage() {
    return /^\/reels?\//.test(location.pathname);
  }

  function getReelLinks() {
    return document.querySelectorAll(
      'a[href^="/reel/"], a[href^="/reels/"], a[href*="facebook.com/reel/"], a[href*="facebook.com/reels/"]'
    );
  }

  function findReelCard(link) {
    let element = link;
    const feed = link.closest('[role="feed"]');
    for (let depth = 0; depth < 6 && element.parentElement; depth += 1) {
      element = element.parentElement;
      if (
        element.getAttribute("role") === "article" ||
        element.getAttribute("role") === "listitem" ||
        element.tagName.toLowerCase() === "ARTICLE"
      ) {
        return element;
      }
    }

    if (feed) {
      while (element.parentElement && element.parentElement !== feed) {
        element = element.parentElement;
      }
      if (element.parentElement === feed) return element;
    }
    return link;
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

  function hideAllReels() {
    for (const link of getReelLinks()) {
      findReelCard(link).setAttribute(HIDDEN_ATTRIBUTE, "true");
    }
  }

  function restoreReels() {
    document
      .querySelectorAll(`[${HIDDEN_ATTRIBUTE}]`)
      .forEach((element) => element.removeAttribute(HIDDEN_ATTRIBUTE));
  }

  function preventReelNavigation(event) {
    if (
      event.target.closest(
        'input, textarea, [contenteditable="true"], [role="textbox"]'
      )
    ) {
      return;
    }
    if (
      ["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(event.key)
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function preventReelScroll(event) {
    if (
      event.target.closest(
        'input, textarea, [contenteditable="true"], [role="textbox"], [role="dialog"], [aria-label*="Comment"]'
      )
    ) {
      return;
    }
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
        [aria-label="Next reel"],
        [aria-label="Previous reel"],
        [aria-label="Next Reel"],
        [aria-label="Previous Reel"],
        [title="Next" i],
        [title="Previous" i],
        [title="Next video" i],
        [title="Previous video" i] {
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

    if (config.removeReels) {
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
          a[href="/reel/"],
          a[href="/reels/"] {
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

    if (config.openOneReel && onReelPage) {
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
    ["masterEnabled", "openOneReel", "removeReels"],
    (result) => {
      config.masterEnabled = result.masterEnabled ?? true;
      config.openOneReel = result.openOneReel ?? true;
      config.removeReels = result.removeReels ?? false;
      applyState();
    }
  );

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.masterEnabled) {
      config.masterEnabled = changes.masterEnabled.newValue;
    }
    if (changes.openOneReel) {
      config.openOneReel = changes.openOneReel.newValue;
    }
    if (changes.removeReels) {
      config.removeReels = changes.removeReels.newValue;
    }
    applyState();
  });
})();
