(() => {
  // Prevent duplicate script injection
  if (window.__scrollBlockerLoaded) return;
  window.__scrollBlockerLoaded = true;

  let config = {
    masterEnabled: true,
    openOneShort: true,
    removeShorts: false,
  };

  let lastUrl = location.href;
  let domObserver = null;
  let scrollLockListenersAttached = false;
  let styleElement = null;

  // ---------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------
  function isShortsPage() {
    return window.location.pathname.startsWith("/shorts/");
  }

  // ---------------------------------------------------------------
  // Inject / remove base stylesheet
  // ---------------------------------------------------------------
  const REMOVE_SHORTS_CSS = `
    /* Sidebar Shorts link */
    ytd-guide-entry-renderer:has(a[title="Shorts"]),
    ytd-guide-entry-renderer:has(a[href*="/shorts"]),
    ytd-mini-guide-entry-renderer[aria-label="Shorts"],
    ytd-mini-guide-entry-renderer:has(a[href*="/shorts"]),
    a#endpoint[title="Shorts"],
    ytd-guide-section-renderer:has(a[title="Shorts"]),

    /* Shorts shelves on homepage */
    ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
    ytd-rich-shelf-renderer[is-shorts],
    ytd-reel-shelf-renderer,

    /* Modern lockup cards */
    ytm-shorts-lockup-view-model,
    ytm-shorts-lockup-view-model-v2,
    ytd-rich-item-renderer:has(ytm-shorts-lockup-view-model),
    ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model),

    /* Shorts items in grid / search */
    ytd-rich-item-renderer:has(a[href*="/shorts/"]),
    ytd-video-renderer:has(a[href*="/shorts/"]),
    ytd-grid-video-renderer:has(a[href*="/shorts/"]),
    ytd-compact-video-renderer:has(a[href*="/shorts/"]),

    /* Channel Shorts tab */
    yt-tab-shape[tab-title="Shorts"],

    /* Filter chips */
    yt-chip-cloud-chip-renderer:has(yt-formatted-string[title="Shorts"]) {
      display: none !important;
    }
  `;

  function injectStyle(id, css) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("style");
      el.id = id;
      (document.head || document.documentElement).appendChild(el);
    }
    el.textContent = css;
  }

  function removeStyle(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  // ---------------------------------------------------------------
  // FEATURE 1 – "Open One Short"
  //
  // Strategy: completely hide every sibling short renderer so only
  // the one currently in the URL remains.  Also block navigation
  // buttons and scroll/swipe/key events that would advance to the
  // next short.
  // ---------------------------------------------------------------

  // CSS that hides the navigation arrows
  const NAV_HIDE_CSS = `
    /* up/down navigation arrows */
    #navigation-button-up,
    #navigation-button-down,
    [id="navigation-button-up"],
    [id="navigation-button-down"] {
      display: none !important;
    }

    /* Suppress the extra siblings via attribute we set ourselves */
    [data-sb-hidden="true"] {
      display: none !important;
      visibility: hidden !important;
      height: 0 !important;
      min-height: 0 !important;
      max-height: 0 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }
  `;

  /* All known Shorts video-card selectors (YouTube changes these often) */
  const SHORT_CARD_SELECTORS = [
    "ytd-reel-video-renderer",
    "ytd-shorts-player-renderer",
    "shorts-video-renderer",
    "ytm-shorts-player-renderer",
    // Fallback: any direct children of the reel container
  ].join(", ");

  /* Find the reel/scroll container that holds multiple shorts */
  function getShortsContainer() {
    // Common containers (order matters – try most specific first)
    const candidates = [
      document.querySelector("ytd-shorts"),
      document.querySelector("#shorts-inner-container"),
      document.querySelector("ytd-page-manager"),
    ];
    for (const c of candidates) {
      if (c) return c;
    }
    return document.body;
  }

  function hideOtherShorts() {
    if (!isShortsPage()) return;

    const currentId = getShortsVideoId();

    // Try known renderer elements first
    let cards = Array.from(document.querySelectorAll(SHORT_CARD_SELECTORS));

    // If nothing found, try a broader approach: look for all anchor links
    // inside the Shorts container that lead to /shorts/ and grab their parent cards
    if (cards.length === 0) {
      const container = getShortsContainer();
      if (container) {
        const links = Array.from(
          container.querySelectorAll('a[href*="/shorts/"]')
        );
        const seen = new Set();
        for (const link of links) {
          // Walk up max 5 levels to find a meaningful card element
          let el = link.parentElement;
          for (let i = 0; i < 5 && el; i++, el = el.parentElement) {
            if (el.tagName && el.tagName.toLowerCase().startsWith("ytd-")) {
              if (!seen.has(el)) {
                seen.add(el);
                cards.push(el);
              }
              break;
            }
          }
        }
      }
    }

    if (cards.length === 0) return;

    // Determine which card belongs to the current video
    let activeCard = null;

    // 1. Prefer card with [is-active] attribute
    for (const c of cards) {
      if (c.hasAttribute("is-active")) {
        activeCard = c;
        break;
      }
    }

    // 2. Prefer card whose inner link href contains the current video id
    if (!activeCard && currentId) {
      for (const c of cards) {
        if (c.querySelector(`a[href*="${currentId}"]`)) {
          activeCard = c;
          break;
        }
      }
    }

    // 3. Prefer card that is in the centre of the viewport
    if (!activeCard) {
      const vMiddle = window.innerHeight / 2;
      let bestDist = Infinity;
      for (const c of cards) {
        const rect = c.getBoundingClientRect();
        const cardMiddle = rect.top + rect.height / 2;
        const dist = Math.abs(cardMiddle - vMiddle);
        if (dist < bestDist) {
          bestDist = dist;
          activeCard = c;
        }
      }
    }

    // 4. Absolute fallback – first card
    if (!activeCard) activeCard = cards[0];

    // Show active, hide all others
    cards.forEach((c) => {
      if (c === activeCard) {
        c.removeAttribute("data-sb-hidden");
        c.style.removeProperty("display");
      } else {
        c.setAttribute("data-sb-hidden", "true");
      }
    });
  }

  function restoreAllShortCards() {
    // Remove all hiding attributes we set
    document
      .querySelectorAll("[data-sb-hidden]")
      .forEach((el) => {
        el.removeAttribute("data-sb-hidden");
        el.style.removeProperty("display");
      });
  }

  // Scroll/swipe/key event blockers
  function preventScrollEvent(e) {
    // Allow scrolling inside comment panels, description panels, dialogs
    const allowed = e.target.closest(
      "#comments, ytd-engagement-panel-section-list-renderer, #description, tp-yt-paper-dialog, ytd-menu-popup-renderer"
    );
    if (allowed) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function preventKeyEvent(e) {
    if (
      e.target.matches('input, textarea, [contenteditable="true"]') ||
      e.target.closest('input, textarea, [contenteditable="true"]') ||
      e.target.closest(
        "#comments, ytd-engagement-panel-section-list-renderer, #description"
      )
    ) {
      return;
    }
    if (
      ["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(e.key)
    ) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  function attachScrollLock() {
    if (scrollLockListenersAttached) return;
    window.addEventListener("wheel", preventScrollEvent, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchmove", preventScrollEvent, {
      passive: false,
      capture: true,
    });
    window.addEventListener("keydown", preventKeyEvent, { capture: true });
    scrollLockListenersAttached = true;
  }

  function detachScrollLock() {
    if (!scrollLockListenersAttached) return;
    window.removeEventListener("wheel", preventScrollEvent, {
      passive: false,
      capture: true,
    });
    window.removeEventListener("touchmove", preventScrollEvent, {
      passive: false,
      capture: true,
    });
    window.removeEventListener("keydown", preventKeyEvent, { capture: true });
    scrollLockListenersAttached = false;
  }

  function enableOneShort() {
    injectStyle("sb-nav-hide", NAV_HIDE_CSS);
    attachScrollLock();
    // Run immediately and after a short delay (YouTube may finish rendering late)
    hideOtherShorts();
    setTimeout(hideOtherShorts, 300);
    setTimeout(hideOtherShorts, 800);
    setTimeout(hideOtherShorts, 1500);
  }

  function disableOneShort() {
    removeStyle("sb-nav-hide");
    detachScrollLock();
    restoreAllShortCards();
  }

  // ---------------------------------------------------------------
  // FEATURE 2 – "Remove Shorts from YouTube"
  // ---------------------------------------------------------------
  function enableRemoveShorts() {
    injectStyle("sb-remove-shorts", REMOVE_SHORTS_CSS);
    // Also do a DOM pass for elements that pre-date the CSS injection
    document
      .querySelectorAll("ytd-reel-shelf-renderer")
      .forEach((el) =>
        el.style.setProperty("display", "none", "important")
      );
  }

  function disableRemoveShorts() {
    removeStyle("sb-remove-shorts");
    document
      .querySelectorAll("[data-sb-remove-hidden]")
      .forEach((el) => {
        el.removeAttribute("data-sb-remove-hidden");
        el.style.removeProperty("display");
      });
  }

  // ---------------------------------------------------------------
  // DOM Observer – watches for YouTube lazy-loading new content
  // ---------------------------------------------------------------
  let observerDebounce = null;

  function startObserver() {
    if (domObserver) return;
    domObserver = new MutationObserver(() => {
      if (!config.masterEnabled) return;
      clearTimeout(observerDebounce);
      observerDebounce = setTimeout(() => {
        if (config.removeShorts) {
          enableRemoveShorts();
        } else if (config.openOneShort && isShortsPage()) {
          hideOtherShorts();
        }
      }, 80);
    });
    domObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  function stopObserver() {
    if (domObserver) {
      domObserver.disconnect();
      domObserver = null;
    }
    clearTimeout(observerDebounce);
  }

  // ---------------------------------------------------------------
  // Main coordinator
  // ---------------------------------------------------------------
  function applyState() {
    const onShorts = isShortsPage();

    // --- Master OFF ---
    if (!config.masterEnabled) {
      disableOneShort();
      disableRemoveShorts();
      stopObserver();
      return;
    }

    // --- Feature: Remove Shorts ---
    if (config.removeShorts) {
      disableOneShort();
      enableRemoveShorts();
      startObserver();
      return;
    } else {
      disableRemoveShorts();
    }

    // --- Feature: Open One Short ---
    if (config.openOneShort && onShorts) {
      enableOneShort();
      startObserver();
    } else {
      disableOneShort();
      // Keep observer if removeShorts needs it, otherwise stop
      if (!config.removeShorts) stopObserver();
    }
  }

  // ---------------------------------------------------------------
  // Navigation handling (YouTube is a SPA)
  // ---------------------------------------------------------------
  function handleNavigation() {
    const current = location.href;
    if (current !== lastUrl) {
      lastUrl = current;
      // Small delay so YouTube finishes its own navigation work
      setTimeout(applyState, 200);
    }
  }

  window.addEventListener("yt-navigate-finish", () => {
    lastUrl = location.href;
    setTimeout(applyState, 200);
  });
  window.addEventListener("popstate", handleNavigation);
  setInterval(handleNavigation, 600);

  // ---------------------------------------------------------------
  // Bootstrap: load settings then start
  // ---------------------------------------------------------------
  chrome.storage.local.get(
    ["masterEnabled", "openOneShort", "removeShorts"],
    (res) => {
      config.masterEnabled =
        res.masterEnabled !== undefined ? res.masterEnabled : true;
      config.openOneShort =
        res.openOneShort !== undefined ? res.openOneShort : true;
      config.removeShorts =
        res.removeShorts !== undefined ? res.removeShorts : false;
      applyState();
    }
  );

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if ("masterEnabled" in changes)
      config.masterEnabled = changes.masterEnabled.newValue;
    if ("openOneShort" in changes)
      config.openOneShort = changes.openOneShort.newValue;
    if ("removeShorts" in changes)
      config.removeShorts = changes.removeShorts.newValue;
    applyState();
  });
})();
