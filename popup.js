// Default settings for Scroll Blocker
const DEFAULTS = {
  masterEnabled: true,
  openOneShort: true,
  removeShorts: false,
  openOneReel: true,
  removeReels: false,
  openOneInstagramReel: true,
  removeInstagramReels: false,
};

// DOM Elements
const masterToggleBtn = document.getElementById("masterToggleBtn");
const masterStatusText = document.getElementById("masterStatusText");
const subTogglesList = document.getElementById("subTogglesList");
const toggleOpenOneShort = document.getElementById("toggleOpenOneShort");
const toggleRemoveShorts = document.getElementById("toggleRemoveShorts");
const toggleOpenOneReel = document.getElementById("toggleOpenOneReel");
const toggleRemoveReels = document.getElementById("toggleRemoveReels");
const toggleOpenOneInstagramReel = document.getElementById(
  "toggleOpenOneInstagramReel"
);
const toggleRemoveInstagramReels = document.getElementById(
  "toggleRemoveInstagramReels"
);
const themeToggle = document.getElementById("themeToggle");

// Local state
let masterEnabled = true;
let savedConfig = {
  openOneShort: true,
  removeShorts: false,
  openOneReel: true,
  removeReels: false,
  openOneInstagramReel: true,
  removeInstagramReels: false,
};

/**
 * Update popup UI based on current master and sub-toggle state
 */
function renderUI() {
  if (masterEnabled) {
    // Master switch is ON
    masterToggleBtn.classList.remove("inactive");
    masterToggleBtn.classList.add("active");
    masterToggleBtn.setAttribute("aria-pressed", "true");
    masterStatusText.textContent = "On";

    subTogglesList.classList.remove("disabled");

    // Re-enable and restore previous config
    toggleOpenOneShort.disabled = false;
    toggleRemoveShorts.disabled = false;
    toggleOpenOneReel.disabled = false;
    toggleRemoveReels.disabled = false;
    toggleOpenOneInstagramReel.disabled = false;
    toggleRemoveInstagramReels.disabled = false;
    toggleOpenOneShort.checked = Boolean(savedConfig.openOneShort);
    toggleRemoveShorts.checked = Boolean(savedConfig.removeShorts);
    toggleOpenOneReel.checked = Boolean(savedConfig.openOneReel);
    toggleRemoveReels.checked = Boolean(savedConfig.removeReels);
    toggleOpenOneInstagramReel.checked = Boolean(
      savedConfig.openOneInstagramReel
    );
    toggleRemoveInstagramReels.checked = Boolean(
      savedConfig.removeInstagramReels
    );
  } else {
    // Master switch is OFF
    masterToggleBtn.classList.remove("active");
    masterToggleBtn.classList.add("inactive");
    masterToggleBtn.setAttribute("aria-pressed", "false");
    masterStatusText.textContent = "Off";

    subTogglesList.classList.add("disabled");

    // When master is off, visually show toggles as off and disabled
    toggleOpenOneShort.checked = false;
    toggleRemoveShorts.checked = false;
    toggleOpenOneReel.checked = false;
    toggleRemoveReels.checked = false;
    toggleOpenOneInstagramReel.checked = false;
    toggleRemoveInstagramReels.checked = false;
    toggleOpenOneShort.disabled = true;
    toggleRemoveShorts.disabled = true;
    toggleOpenOneReel.disabled = true;
    toggleRemoveReels.disabled = true;
    toggleOpenOneInstagramReel.disabled = true;
    toggleRemoveInstagramReels.disabled = true;
  }
}

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.textContent = isDark ? "Light mode" : "Dark mode";
  themeToggle.setAttribute("aria-pressed", String(isDark));
}

/**
 * Initialize state from chrome.storage
 */
function init() {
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
      "theme",
    ],
    (result) => {
      masterEnabled =
        result.masterEnabled !== undefined
          ? result.masterEnabled
          : DEFAULTS.masterEnabled;

      if (result.savedConfig) {
        savedConfig = {
          openOneShort:
            result.savedConfig.openOneShort !== undefined
              ? result.savedConfig.openOneShort
              : DEFAULTS.openOneShort,
          removeShorts:
            result.savedConfig.removeShorts !== undefined
              ? result.savedConfig.removeShorts
              : DEFAULTS.removeShorts,
          openOneReel:
            result.savedConfig.openOneReel !== undefined
              ? result.savedConfig.openOneReel
              : result.openOneReel !== undefined
                ? result.openOneReel
                : DEFAULTS.openOneReel,
          removeReels:
            result.savedConfig.removeReels !== undefined
              ? result.savedConfig.removeReels
              : result.removeReels !== undefined
                ? result.removeReels
                : DEFAULTS.removeReels,
          openOneInstagramReel:
            result.savedConfig.openOneInstagramReel !== undefined
              ? result.savedConfig.openOneInstagramReel
              : result.openOneInstagramReel !== undefined
                ? result.openOneInstagramReel
                : DEFAULTS.openOneInstagramReel,
          removeInstagramReels:
            result.savedConfig.removeInstagramReels !== undefined
              ? result.savedConfig.removeInstagramReels
              : result.removeInstagramReels !== undefined
                ? result.removeInstagramReels
                : DEFAULTS.removeInstagramReels,
        };
      } else {
        savedConfig = {
          openOneShort:
            result.openOneShort !== undefined
              ? result.openOneShort
              : DEFAULTS.openOneShort,
          removeShorts:
            result.removeShorts !== undefined
              ? result.removeShorts
              : DEFAULTS.removeShorts,
          openOneReel:
            result.openOneReel !== undefined
              ? result.openOneReel
              : DEFAULTS.openOneReel,
          removeReels:
            result.removeReels !== undefined
              ? result.removeReels
              : DEFAULTS.removeReels,
          openOneInstagramReel:
            result.openOneInstagramReel !== undefined
              ? result.openOneInstagramReel
              : DEFAULTS.openOneInstagramReel,
          removeInstagramReels:
            result.removeInstagramReels !== undefined
              ? result.removeInstagramReels
              : DEFAULTS.removeInstagramReels,
        };
      }

      renderUI();
      setTheme(result.theme === "dark" ? "dark" : "light");
    }
  );
}

themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  chrome.storage.local.set({ theme }, () => {
    if (chrome.runtime.lastError) {
      console.error("Could not save theme preference:", chrome.runtime.lastError.message);
    }
  });
});

// Master Toggle button event listener
masterToggleBtn.addEventListener("click", () => {
  masterEnabled = !masterEnabled;

  const storageUpdate = {
    masterEnabled: masterEnabled,
    savedConfig: savedConfig,
    // When master is enabled, apply savedConfig to active flags;
    // when disabled, active flags are false so tabs immediately stop blocking.
    openOneShort: masterEnabled ? savedConfig.openOneShort : false,
    removeShorts: masterEnabled ? savedConfig.removeShorts : false,
    openOneReel: masterEnabled ? savedConfig.openOneReel : false,
    removeReels: masterEnabled ? savedConfig.removeReels : false,
    openOneInstagramReel: masterEnabled
      ? savedConfig.openOneInstagramReel
      : false,
    removeInstagramReels: masterEnabled
      ? savedConfig.removeInstagramReels
      : false,
  };

  chrome.storage.local.set(storageUpdate, () => {
    renderUI();
  });
});

// "Open One Short" toggle event listener
toggleOpenOneShort.addEventListener("change", () => {
  if (!masterEnabled) return;

  savedConfig.openOneShort = toggleOpenOneShort.checked;

  chrome.storage.local.set({
    openOneShort: savedConfig.openOneShort,
    savedConfig: savedConfig,
  });
});

// "Remove Shorts from YouTube" toggle event listener
toggleRemoveShorts.addEventListener("change", () => {
  if (!masterEnabled) return;

  savedConfig.removeShorts = toggleRemoveShorts.checked;

  chrome.storage.local.set({
    removeShorts: savedConfig.removeShorts,
    savedConfig: savedConfig,
  });
});

toggleOpenOneReel.addEventListener("change", () => {
  if (!masterEnabled) return;

  savedConfig.openOneReel = toggleOpenOneReel.checked;

  chrome.storage.local.set({
    openOneReel: savedConfig.openOneReel,
    savedConfig: savedConfig,
  });
});

toggleRemoveReels.addEventListener("change", () => {
  if (!masterEnabled) return;

  savedConfig.removeReels = toggleRemoveReels.checked;

  chrome.storage.local.set({
    removeReels: savedConfig.removeReels,
    savedConfig: savedConfig,
  });
});

toggleOpenOneInstagramReel.addEventListener("change", () => {
  if (!masterEnabled) return;

  savedConfig.openOneInstagramReel = toggleOpenOneInstagramReel.checked;

  chrome.storage.local.set({
    openOneInstagramReel: savedConfig.openOneInstagramReel,
    savedConfig: savedConfig,
  });
});

toggleRemoveInstagramReels.addEventListener("change", () => {
  if (!masterEnabled) return;

  savedConfig.removeInstagramReels = toggleRemoveInstagramReels.checked;

  chrome.storage.local.set({
    removeInstagramReels: savedConfig.removeInstagramReels,
    savedConfig: savedConfig,
  });
});

// Run on load
document.addEventListener("DOMContentLoaded", init);
