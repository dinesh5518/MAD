/**
 * budget.js
 * Manages monthly expense budget setting, progress bar visualization,
 * 80% warning alert, and budget-exceeded danger alert.
 */

window.FinTrack = window.FinTrack || {};

window.FinTrack.Budget = (function () {
  const Storage = window.FinTrack.Storage;
  let onBudgetChanged = null;

  function formatMonthName(monthKey) {
    const parts = monthKey.split("-");
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }

  function init(callback) {
    onBudgetChanged = callback;

    const form = document.getElementById("budgetForm");
    const input = document.getElementById("monthlyBudgetInput");

    const saved = Storage.getBudget();
    if (saved) {
      input.value = saved;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const val = parseFloat(input.value);
      if (!Number.isFinite(val) || val <= 0) {
        input.classList.add("is-invalid");
        return;
      }

      input.classList.remove("is-invalid");
      Storage.saveBudget(val);
      render();

      if (typeof onBudgetChanged === "function") {
        onBudgetChanged("Monthly budget updated to " + Storage.formatCurrency(val) + ".", "success");
      }
    });

    render();
  }

  function render() {
    const budget = Storage.getBudget();
    const currentMonth = Storage.getCurrentMonthKey();
    const transactions = Storage.getTransactions();

    document.getElementById("budgetMonthTitle").textContent = formatMonthName(currentMonth);

    // Sync input field when budget is cleared or loaded
    const input = document.getElementById("monthlyBudgetInput");
    if (document.activeElement !== input) {
      input.value = budget ? budget : "";
    }

    // Calculate current month expense transactions ONLY
    let spent = 0;
    const categorySpent = {};

    transactions.forEach(function (tx) {
      if (tx.type === "expense" && tx.date && tx.date.startsWith(currentMonth)) {
        spent += tx.amount;
        categorySpent[tx.category] = (categorySpent[tx.category] || 0) + tx.amount;
      }
    });

    const limitEl = document.getElementById("budgetLimitValue");
    const spentEl = document.getElementById("budgetSpentValue");
    const remainingLabelEl = document.getElementById("budgetRemainingLabel");
    const remainingValueEl = document.getElementById("budgetRemainingValue");
    const percentBadge = document.getElementById("budgetPercentBadge");
    const progressText = document.getElementById("budgetProgressText");
    const progressBar = document.getElementById("budgetProgressBar");
    const alertBox = document.getElementById("budgetAlertBox");

    spentEl.textContent = Storage.formatCurrency(spent);

    if (!budget) {
      limitEl.textContent = "Not Set";
      remainingLabelEl.textContent = "Remaining";
      remainingValueEl.textContent = "—";
      remainingValueEl.className = "fs-6 text-muted";

      percentBadge.textContent = "No Budget";
      percentBadge.className = "badge rounded-pill bg-secondary-subtle text-secondary-emphasis";
      progressText.textContent = "0%";
      progressBar.style.width = "0%";
      progressBar.className = "progress-bar bg-success";
      progressBar.parentElement.setAttribute("aria-valuenow", "0");

      alertBox.className = "alert alert-info mb-3";
      alertBox.innerHTML =
        '<i class="bi bi-info-circle me-2"></i>Set a monthly budget limit on the left to track your spending progress and alerts.';
    } else {
      limitEl.textContent = Storage.formatCurrency(budget);
      const diff = budget - spent;
      const rawPercent = (spent / budget) * 100;
      const clampedPercent = Math.min(rawPercent, 100);

      percentBadge.textContent = rawPercent.toFixed(0) + "% Used";
      progressText.textContent = rawPercent.toFixed(1) + "%";
      progressBar.style.width = clampedPercent.toFixed(1) + "%";
      progressBar.parentElement.setAttribute("aria-valuenow", String(Math.round(clampedPercent)));

      if (diff >= 0) {
        remainingLabelEl.textContent = "Remaining";
        remainingValueEl.textContent = Storage.formatCurrency(diff);
        remainingValueEl.className = "fs-6 text-success";
      } else {
        remainingLabelEl.textContent = "Exceeded By";
        remainingValueEl.textContent = Storage.formatCurrency(Math.abs(diff));
        remainingValueEl.className = "fs-6 text-danger";
      }

      // Alerts & bar color thresholds
      if (spent > budget) {
        progressBar.className = "progress-bar bg-danger";
        percentBadge.className = "badge rounded-pill bg-danger text-white";
        alertBox.className = "alert alert-danger mb-3";
        alertBox.innerHTML =
          '<i class="bi bi-exclamation-octagon-fill me-2"></i>' +
          "<strong>Budget Exceeded!</strong> You have spent " +
          Storage.formatCurrency(Math.abs(diff)) +
          " over your monthly budget of " +
          Storage.formatCurrency(budget) + ".";
      } else if (rawPercent >= 80) {
        progressBar.className = "progress-bar bg-warning";
        percentBadge.className = "badge rounded-pill bg-warning text-dark";
        alertBox.className = "alert alert-warning mb-3";
        alertBox.innerHTML =
          '<i class="bi bi-exclamation-triangle-fill me-2"></i>' +
          "<strong>Budget Warning:</strong> You have reached " +
          rawPercent.toFixed(1) +
          "% of your monthly budget. Only " +
          Storage.formatCurrency(diff) + " remaining.";
      } else {
        progressBar.className = "progress-bar bg-success";
        percentBadge.className = "badge rounded-pill bg-success-subtle text-success";
        alertBox.className = "alert d-none mb-3";
        alertBox.textContent = "";
      }
    }

    // Current month category breakdown
    const catList = document.getElementById("budgetCategoryList");
    const catEmpty = document.getElementById("budgetCategoryEmpty");
    const categories = Object.keys(categorySpent).sort(function (a, b) {
      return categorySpent[b] - categorySpent[a];
    });

    if (categories.length === 0) {
      catList.innerHTML = "";
      catEmpty.classList.remove("d-none");
    } else {
      catEmpty.classList.add("d-none");
      catList.innerHTML = categories.map(function (cat) {
        const amt = categorySpent[cat];
        const share = spent > 0 ? ((amt / spent) * 100).toFixed(0) : 0;
        return (
          '<div class="list-group-item bg-transparent px-0 d-flex justify-content-between align-items-center">' +
            '<span>' + Storage.escapeHtml(cat) + ' <span class="text-muted">(' + share + '%)</span></span>' +
            '<strong class="text-danger">' + Storage.formatCurrency(amt) + "</strong>" +
          "</div>"
        );
      }).join("");
    }
  }

  return {
    init: init,
    render: render
  };
})();
