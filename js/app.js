/**
 * app.js
 * Application entry point: coordinates navigation, theme/currency settings,
 * toast notifications, and cross-module rendering updates.
 */

(function () {
  const APP_VERSION = "v1.0.0";
  const Storage = window.FinTrack.Storage;
  const Transactions = window.FinTrack.Transactions;
  const Dashboard = window.FinTrack.Dashboard;
  const Analytics = window.FinTrack.Analytics;
  const Budget = window.FinTrack.Budget;
  const PWA = window.FinTrack.PWA;

  const SECTION_META = {
    dashboard: {
      title: "Dashboard",
      subtitle: "Overview of your financial balance, income, and expenses"
    },
    transactions: {
      title: "Transactions",
      subtitle: "Search, filter, edit, and manage all recorded entries"
    },
    "add-transaction": {
      title: "Add Transaction",
      subtitle: "Record a new income or expense entry"
    },
    analytics: {
      title: "Analytics",
      subtitle: "Visual insights into income, spending categories, and trends"
    },
    budget: {
      title: "Budget",
      subtitle: "Monitor your monthly spending target and budget alerts"
    },
    settings: {
      title: "Settings",
      subtitle: "Customize currency, theme, data storage, and PWA options"
    }
  };

  let currentSection = "dashboard";
  let toastInstance = null;
  let clearDataModalInstance = null;

  /** Display a Bootstrap toast notification */
  function showToast(message, variant) {
    const toastEl = document.getElementById("appToast");
    const msgEl = document.getElementById("appToastMessage");
    if (!toastEl || !msgEl) return;

    const colorMap = {
      success: "text-bg-success",
      danger: "text-bg-danger",
      warning: "text-bg-warning",
      info: "text-bg-primary"
    };

    toastEl.className = "toast align-items-center border-0 " + (colorMap[variant] || "text-bg-dark");
    msgEl.textContent = message;

    if (!toastInstance && window.bootstrap) {
      toastInstance = new bootstrap.Toast(toastEl, { delay: 3000 });
    }
    if (toastInstance) {
      toastInstance.show();
    }
  }

  /** Apply Light or Dark theme to document */
  function applyTheme(theme) {
    const safeTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", safeTheme);
    document.documentElement.setAttribute("data-bs-theme", safeTheme);

    const toggle = document.getElementById("themeToggleSwitch");
    if (toggle) {
      toggle.checked = safeTheme === "dark";
    }
  }

  /** Re-render all dynamic views */
  function renderAllViews() {
    Transactions.render();
    Dashboard.render();
    Analytics.render();
    Budget.render();
  }

  /** Switch visible section and update active nav highlights */
  function navigateTo(sectionName) {
    if (!SECTION_META[sectionName]) return;
    currentSection = sectionName;

    document.querySelectorAll(".app-section").forEach(function (sec) {
      sec.classList.add("d-none");
    });

    const target = document.getElementById("section-" + sectionName);
    if (target) {
      target.classList.remove("d-none");
    }

    // Update active state across desktop and mobile navigation
    document.querySelectorAll("[data-section]").forEach(function (btn) {
      if (btn.getAttribute("data-section") === sectionName) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });

    // Update topbar title & subtitle
    document.getElementById("pageTitle").textContent = SECTION_META[sectionName].title;
    document.getElementById("pageSubtitle").textContent = SECTION_META[sectionName].subtitle;

    // Close mobile offcanvas menu if open
    const offcanvasEl = document.getElementById("mobileSidebar");
    if (offcanvasEl && window.bootstrap) {
      const oc = bootstrap.Offcanvas.getInstance(offcanvasEl);
      if (oc) oc.hide();
    }

    // Re-render charts cleanly when their sections become visible
    if (sectionName === "dashboard") {
      Dashboard.render();
    } else if (sectionName === "analytics") {
      Analytics.render();
    } else if (sectionName === "budget") {
      Budget.render();
    } else if (sectionName === "transactions") {
      Transactions.render();
    }
  }

  function initNavigation() {
    document.querySelectorAll("#desktopNav [data-section], #mobileNav [data-section]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        navigateTo(btn.getAttribute("data-section"));
      });
    });

    const quickAddBindings = ["quickAddBtn", "emptyAddTxBtn", "txPageAddBtn"];
    quickAddBindings.forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("click", function () {
          navigateTo("add-transaction");
        });
      }
    });

    const viewAllBtn = document.getElementById("viewAllTxBtn");
    if (viewAllBtn) {
      viewAllBtn.addEventListener("click", function () {
        navigateTo("transactions");
      });
    }
  }

  function initSettings() {
    const settings = Storage.getSettings();
    applyTheme(settings.theme);

    const currencySelect = document.getElementById("currencySelect");
    currencySelect.value = settings.currency || "INR";

    document.getElementById("appVersionText").textContent = APP_VERSION;

    currencySelect.addEventListener("change", function () {
      Storage.saveSettings({ currency: currencySelect.value });
      renderAllViews();
      showToast("Currency changed to " + currencySelect.value + ".", "info");
    });

    const themeToggle = document.getElementById("themeToggleSwitch");
    themeToggle.addEventListener("change", function () {
      const nextTheme = themeToggle.checked ? "dark" : "light";
      Storage.saveSettings({ theme: nextTheme });
      applyTheme(nextTheme);
      // Re-render charts to update axis/legend colors for dark/light theme
      Dashboard.render();
      Analytics.render();
      showToast("Switched to " + (nextTheme === "dark" ? "Dark" : "Light") + " Mode.", "info");
    });

    // Optional sample data loader
    document.getElementById("loadSampleDataBtn").addEventListener("click", function () {
      Storage.loadSampleData();
      renderAllViews();
      showToast("Optional sample transactions loaded.", "success");
    });

    // Clear all data with confirmation modal
    const clearModalEl = document.getElementById("clearDataModal");
    if (clearModalEl && window.bootstrap) {
      clearDataModalInstance = new bootstrap.Modal(clearModalEl);
    }

    document.getElementById("clearAllDataBtn").addEventListener("click", function () {
      if (clearDataModalInstance) clearDataModalInstance.show();
    });

    document.getElementById("confirmClearDataBtn").addEventListener("click", function () {
      Storage.clearAllData();
      if (clearDataModalInstance) clearDataModalInstance.hide();
      renderAllViews();
      showToast("All transaction and budget data cleared.", "danger");
    });
  }

  function onDataChanged(message, variant) {
    renderAllViews();
    if (message) {
      showToast(message, variant || "success");
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initSettings();
    initNavigation();
    Transactions.init(onDataChanged);
    Budget.init(onDataChanged);
    Dashboard.render();
    Analytics.render();
    PWA.init(showToast);
    navigateTo(currentSection);
  });
})();
