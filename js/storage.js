/**
 * storage.js
 * Handles all LocalStorage persistence, category definitions,
 * currency formatting, and shared utility helpers.
 */

window.FinTrack = window.FinTrack || {};

window.FinTrack.Storage = (function () {
  const KEYS = {
    TRANSACTIONS: "fintrack_transactions",
    BUDGET: "fintrack_monthly_budget",
    SETTINGS: "fintrack_settings"
  };

  const CATEGORIES = {
    expense: [
      "Food",
      "Transportation",
      "Shopping",
      "Education",
      "Entertainment",
      "Healthcare",
      "Bills",
      "Others"
    ],
    income: [
      "Salary",
      "Allowance",
      "Freelancing",
      "Business",
      "Other Income"
    ]
  };

  const CURRENCIES = {
    INR: { symbol: "₹", locale: "en-IN" },
    USD: { symbol: "$", locale: "en-US" },
    EUR: { symbol: "€", locale: "en-IE" },
    GBP: { symbol: "£", locale: "en-GB" },
    JPY: { symbol: "¥", locale: "ja-JP" }
  };

  const DEFAULT_SETTINGS = {
    currency: "INR",
    theme: "light"
  };

  /** Generate a unique transaction ID */
  function generateId() {
    return "tx_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** Safely parse JSON from LocalStorage */
  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.error("Failed to read from LocalStorage:", key, err);
      return fallback;
    }
  }

  /** Safely write JSON to LocalStorage */
  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error("Failed to write to LocalStorage:", key, err);
      return false;
    }
  }

  /** Return all stored transactions sorted newest first */
  function getTransactions() {
    const list = readJson(KEYS.TRANSACTIONS, []);
    if (!Array.isArray(list)) return [];
    return list.slice().sort(function (a, b) {
      if (a.date !== b.date) {
        return b.date.localeCompare(a.date);
      }
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    });
  }

  function saveTransactions(transactions) {
    return writeJson(KEYS.TRANSACTIONS, transactions);
  }

  /** Create and persist a new transaction object */
  function addTransaction(data) {
    const transactions = getTransactions();
    const newTx = {
      id: generateId(),
      title: String(data.title).trim(),
      type: data.type === "income" ? "income" : "expense",
      amount: Number(parseFloat(data.amount).toFixed(2)),
      category: String(data.category),
      date: String(data.date),
      description: data.description ? String(data.description).trim() : "",
      createdAt: new Date().toISOString()
    };
    transactions.unshift(newTx);
    saveTransactions(transactions);
    return newTx;
  }

  /** Update an existing transaction by ID */
  function updateTransaction(id, updatedData) {
    const transactions = getTransactions();
    const index = transactions.findIndex(function (tx) {
      return tx.id === id;
    });
    if (index === -1) return null;

    const existing = transactions[index];
    const updated = {
      id: existing.id,
      title: String(updatedData.title).trim(),
      type: updatedData.type === "income" ? "income" : "expense",
      amount: Number(parseFloat(updatedData.amount).toFixed(2)),
      category: String(updatedData.category),
      date: String(updatedData.date),
      description: updatedData.description ? String(updatedData.description).trim() : "",
      createdAt: existing.createdAt
    };

    transactions[index] = updated;
    saveTransactions(transactions);
    return updated;
  }

  /** Delete a transaction by ID */
  function deleteTransaction(id) {
    const transactions = getTransactions();
    const filtered = transactions.filter(function (tx) {
      return tx.id !== id;
    });
    saveTransactions(filtered);
    return filtered.length !== transactions.length;
  }

  /** Read monthly budget limit (returns null if not set) */
  function getBudget() {
    const raw = localStorage.getItem(KEYS.BUDGET);
    if (raw === null || raw === "") return null;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  /** Save monthly budget limit */
  function saveBudget(amount) {
    const value = Number(parseFloat(amount).toFixed(2));
    if (!Number.isFinite(value) || value <= 0) return false;
    localStorage.setItem(KEYS.BUDGET, String(value));
    return true;
  }

  /** Read user settings */
  function getSettings() {
    const saved = readJson(KEYS.SETTINGS, {});
    return Object.assign({}, DEFAULT_SETTINGS, saved);
  }

  /** Save user settings */
  function saveSettings(newSettings) {
    const merged = Object.assign({}, getSettings(), newSettings);
    writeJson(KEYS.SETTINGS, merged);
    return merged;
  }

  /** Clear all transactions and budget */
  function clearAllData() {
    localStorage.removeItem(KEYS.TRANSACTIONS);
    localStorage.removeItem(KEYS.BUDGET);
  }

  /** Get current currency symbol */
  function getCurrencySymbol() {
    const settings = getSettings();
    return (CURRENCIES[settings.currency] || CURRENCIES.INR).symbol;
  }

  /** Format a number in the user's selected currency */
  function formatCurrency(amount) {
    const settings = getSettings();
    const config = CURRENCIES[settings.currency] || CURRENCIES.INR;
    const value = Number(amount) || 0;
    const fractionDigits = settings.currency === "JPY" ? 0 : 2;

    try {
      return new Intl.NumberFormat(config.locale, {
        style: "currency",
        currency: settings.currency,
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits
      }).format(value);
    } catch (err) {
      return config.symbol + value.toFixed(fractionDigits);
    }
  }

  /** Format YYYY-MM-DD into a readable date string */
  function formatDate(dateStr) {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return dateObj.toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  /** Return today's date in YYYY-MM-DD local time */
  function getTodayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  /** Return current YYYY-MM prefix */
  function getCurrentMonthKey() {
    return getTodayISO().slice(0, 7);
  }

  /** Escape HTML characters to prevent XSS in dynamic markup */
  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  /**
   * Optional sample data generator (only triggered manually from Settings).
   * Uses dates relative to the current month so charts and budget are immediately meaningful.
   */
  function loadSampleData() {
    const now = new Date();
    function offsetMonthDate(monthsAgo, day) {
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, day);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dt = String(Math.min(day, 28)).padStart(2, "0");
      return y + "-" + m + "-" + dt;
    }

    const sampleItems = [
      { title: "Monthly Salary", type: "income", amount: 45000, category: "Salary", date: offsetMonthDate(0, 1), description: "Primary monthly salary" },
      { title: "Freelance UI Project", type: "income", amount: 12000, category: "Freelancing", date: offsetMonthDate(0, 8), description: "Portfolio website design" },
      { title: "Grocery & Fresh Produce", type: "expense", amount: 3450, category: "Food", date: offsetMonthDate(0, 3), description: "Weekly supermarket shopping" },
      { title: "Metro & Bus Pass", type: "expense", amount: 1200, category: "Transportation", date: offsetMonthDate(0, 4), description: "Monthly commute pass" },
      { title: "Electricity & Internet Bill", type: "expense", amount: 2650, category: "Bills", date: offsetMonthDate(0, 6), description: "Home utilities" },
      { title: "Online Course Subscription", type: "expense", amount: 1999, category: "Education", date: offsetMonthDate(0, 10), description: "Web development workshop" },
      { title: "Movie & Dinner", type: "expense", amount: 1450, category: "Entertainment", date: offsetMonthDate(0, 12), description: "Weekend outing" },
      { title: "Pharmacy & Vitamins", type: "expense", amount: 850, category: "Healthcare", date: offsetMonthDate(0, 14), description: "Medical store purchase" },
      { title: "Monthly Salary", type: "income", amount: 45000, category: "Salary", date: offsetMonthDate(1, 1), description: "Previous month salary" },
      { title: "Winter Jacket", type: "expense", amount: 2800, category: "Shopping", date: offsetMonthDate(1, 11), description: "Apparel purchase" },
      { title: "Dining & Coffee", type: "expense", amount: 2200, category: "Food", date: offsetMonthDate(1, 18), description: "Cafes and meals" },
      { title: "College Textbooks", type: "expense", amount: 1800, category: "Education", date: offsetMonthDate(2, 9), description: "Semester reference books" },
      { title: "Allowance", type: "income", amount: 8000, category: "Allowance", date: offsetMonthDate(2, 2), description: "Monthly family allowance" },
      { title: "Cab & Fuel", type: "expense", amount: 1650, category: "Transportation", date: offsetMonthDate(2, 16), description: "Local travel" }
    ];

    const created = sampleItems.map(function (item, idx) {
      return {
        id: "tx_sample_" + Date.now() + "_" + idx,
        title: item.title,
        type: item.type,
        amount: item.amount,
        category: item.category,
        date: item.date,
        description: item.description,
        createdAt: new Date().toISOString()
      };
    });

    saveTransactions(created);
    if (!getBudget()) {
      saveBudget(15000);
    }
    return created;
  }

  return {
    CATEGORIES: CATEGORIES,
    CURRENCIES: CURRENCIES,
    getTransactions: getTransactions,
    addTransaction: addTransaction,
    updateTransaction: updateTransaction,
    deleteTransaction: deleteTransaction,
    getBudget: getBudget,
    saveBudget: saveBudget,
    getSettings: getSettings,
    saveSettings: saveSettings,
    clearAllData: clearAllData,
    getCurrencySymbol: getCurrencySymbol,
    formatCurrency: formatCurrency,
    formatDate: formatDate,
    getTodayISO: getTodayISO,
    getCurrentMonthKey: getCurrentMonthKey,
    escapeHtml: escapeHtml,
    loadSampleData: loadSampleData
  };
})();
