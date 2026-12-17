/**
 * pwa.js
 * Handles Service Worker registration, beforeinstallprompt installation flow,
 * standalone mode detection, and online/offline network status indicators.
 */

window.FinTrack = window.FinTrack || {};

window.FinTrack.PWA = (function () {
  let deferredInstallPrompt = null;
  let notifyCallback = null;

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function updateInstallUI() {
    const headerInstallBtn = document.getElementById("installAppBtn");
    const settingsInstallBtn = document.getElementById("settingsInstallBtn");
    const statusText = document.getElementById("pwaInstallStatus");

    if (isStandaloneMode()) {
      headerInstallBtn.classList.add("d-none");
      headerInstallBtn.classList.remove("d-inline-flex");
      settingsInstallBtn.classList.add("d-none");
      statusText.textContent = "Installed (Standalone App)";
      statusText.className = "fw-semibold text-success";
      return;
    }

    if (deferredInstallPrompt) {
      headerInstallBtn.classList.remove("d-none");
      headerInstallBtn.classList.add("d-inline-flex");
      settingsInstallBtn.classList.remove("d-none");
      statusText.textContent = "Installable (Prompt Ready)";
      statusText.className = "fw-semibold text-primary";
    } else {
      headerInstallBtn.classList.add("d-none");
      headerInstallBtn.classList.remove("d-inline-flex");
      settingsInstallBtn.classList.add("d-none");
      statusText.textContent = "Running in Browser";
      statusText.className = "fw-semibold text-muted";
    }
  }

  function updateNetworkIndicator(showNotification) {
    const isOnline = navigator.onLine;
    const badge = document.getElementById("networkStatusBadge");
    const settingsNet = document.getElementById("settingsNetworkStatus");

    if (isOnline) {
      badge.className =
        "status-pill is-online badge rounded-pill d-inline-flex align-items-center gap-1 px-3 py-2";
      badge.innerHTML = '<i class="bi bi-wifi"></i><span>Online</span>';
      if (settingsNet) {
        settingsNet.textContent = "Online";
        settingsNet.className = "fw-semibold text-success";
      }
      if (showNotification && typeof notifyCallback === "function") {
        notifyCallback("Connection restored. You are back online.", "success");
      }
    } else {
      badge.className =
        "status-pill is-offline badge rounded-pill d-inline-flex align-items-center gap-1 px-3 py-2";
      badge.innerHTML = '<i class="bi bi-wifi-off"></i><span>Offline</span>';
      if (settingsNet) {
        settingsNet.textContent = "Offline (Cached Mode)";
        settingsNet.className = "fw-semibold text-danger";
      }
      if (showNotification && typeof notifyCallback === "function") {
        notifyCallback("You are offline. Cached app & LocalStorage remain active.", "warning");
      }
    }
  }

  async function triggerInstallPrompt() {
    if (!deferredInstallPrompt) return;

    deferredInstallPrompt.prompt();
    const choiceResult = await deferredInstallPrompt.userChoice;

    if (choiceResult && choiceResult.outcome === "accepted") {
      if (typeof notifyCallback === "function") {
        notifyCallback("Installing FinTrack Expense Tracker...", "success");
      }
    }

    deferredInstallPrompt = null;
    updateInstallUI();
  }

  function registerServiceWorker() {
    const swStatusEl = document.getElementById("swStatusText");

    if (!("serviceWorker" in navigator)) {
      if (swStatusEl) {
        swStatusEl.textContent = "Not Supported";
        swStatusEl.className = "fw-semibold text-danger";
      }
      return;
    }

    window.addEventListener("load", function () {
      navigator.serviceWorker
        .register("./service-worker.js")
        .then(function (registration) {
          if (swStatusEl) {
            swStatusEl.textContent = registration.active ? "Active & Caching" : "Registered";
            swStatusEl.className = "fw-semibold text-success";
          }
        })
        .catch(function (err) {
          console.error("Service Worker registration failed:", err);
          if (swStatusEl) {
            swStatusEl.textContent = "Registration Failed";
            swStatusEl.className = "fw-semibold text-danger";
          }
        });
    });
  }

  function init(onNotify) {
    notifyCallback = onNotify;

    registerServiceWorker();
    updateNetworkIndicator(false);
    updateInstallUI();

    window.addEventListener("online", function () {
      updateNetworkIndicator(true);
    });

    window.addEventListener("offline", function () {
      updateNetworkIndicator(true);
    });

    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredInstallPrompt = event;
      updateInstallUI();
    });

    window.addEventListener("appinstalled", function () {
      deferredInstallPrompt = null;
      updateInstallUI();
      if (typeof notifyCallback === "function") {
        notifyCallback("FinTrack has been installed as an app!", "success");
      }
    });

    const headerInstallBtn = document.getElementById("installAppBtn");
    const settingsInstallBtn = document.getElementById("settingsInstallBtn");
    if (headerInstallBtn) {
      headerInstallBtn.addEventListener("click", triggerInstallPrompt);
    }
    if (settingsInstallBtn) {
      settingsInstallBtn.addEventListener("click", triggerInstallPrompt);
    }
  }

  return {
    init: init,
    updateInstallUI: updateInstallUI
  };
})();
