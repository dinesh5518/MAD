/**
 * dashboard.js
 * Renders Dashboard KPI summary cards, Recent Transactions list,
 * Monthly Expense Overview chart, and Category Distribution chart.
 */

window.FinTrack = window.FinTrack || {};

window.FinTrack.Dashboard = (function () {
  const Storage = window.FinTrack.Storage;

  let monthlyChart = null;
  let categoryChart = null;

  const CATEGORY_COLORS = [
    "#10b981",
    "#0ea5e9",
    "#6366f1",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#14b8a6",
    "#64748b"
  ];

  function getThemeChartColors() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      text: isDark ? "#cbd5e1" : "#475569",
      grid: isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)"
    };
  }

  function formatMonthLabel(monthKey) {
    const parts = monthKey.split("-");
    if (parts.length !== 2) return monthKey;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }

  function renderSummaryCards(transactions) {
    let totalIncome = 0;
    let totalExpenses = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    let currentMonthExpenses = 0;

    const currentMonth = Storage.getCurrentMonthKey();

    transactions.forEach(function (tx) {
      if (tx.type === "income") {
        totalIncome += tx.amount;
        incomeCount += 1;
      } else {
        totalExpenses += tx.amount;
        expenseCount += 1;
        if (tx.date && tx.date.startsWith(currentMonth)) {
          currentMonthExpenses += tx.amount;
        }
      }
    });

    const balance = totalIncome - totalExpenses;

    const balanceEl = document.getElementById("dashTotalBalance");
    balanceEl.textContent = Storage.formatCurrency(balance);
    balanceEl.classList.remove("text-success", "text-danger");
    if (balance > 0) balanceEl.classList.add("text-success");
    if (balance < 0) balanceEl.classList.add("text-danger");

    document.getElementById("dashTotalIncome").textContent = Storage.formatCurrency(totalIncome);
    document.getElementById("dashTotalExpenses").textContent = Storage.formatCurrency(totalExpenses);
    document.getElementById("dashMonthExpenses").textContent = Storage.formatCurrency(currentMonthExpenses);

    document.getElementById("dashIncomeCount").textContent =
      incomeCount + " income entr" + (incomeCount === 1 ? "y" : "ies");
    document.getElementById("dashExpenseCount").textContent =
      expenseCount + " expense entr" + (expenseCount === 1 ? "y" : "ies");
    document.getElementById("dashCurrentMonthLabel").textContent = formatMonthLabel(currentMonth);
  }

  function renderRecentTransactions(transactions) {
    const listEl = document.getElementById("recentTransactionsList");
    const emptyEl = document.getElementById("recentTxEmpty");
    const recent = transactions.slice(0, 5);

    if (recent.length === 0) {
      listEl.innerHTML = "";
      emptyEl.classList.remove("d-none");
      return;
    }

    emptyEl.classList.add("d-none");
    listEl.innerHTML = recent.map(function (tx) {
      const isIncome = tx.type === "income";
      const sign = isIncome ? "+" : "-";
      const badgeClass = isIncome ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger";
      const iconClass = isIncome ? "bi-arrow-down-left" : "bi-arrow-up-right";
      const amountClass = isIncome ? "text-success" : "text-danger";

      return (
        '<div class="list-group-item bg-transparent px-3 py-3 d-flex align-items-center justify-content-between gap-3">' +
          '<div class="d-flex align-items-center gap-3 min-w-0">' +
            '<div class="icon-box ' + badgeClass + '">' +
              '<i class="bi ' + iconClass + '"></i>' +
            "</div>" +
            '<div class="min-w-0">' +
              '<div class="fw-semibold text-truncate">' + Storage.escapeHtml(tx.title) + "</div>" +
              '<small class="text-muted">' +
                Storage.escapeHtml(tx.category) + " &middot; " + Storage.formatDate(tx.date) +
              "</small>" +
            "</div>" +
          "</div>" +
          '<div class="fw-bold text-nowrap ' + amountClass + '">' +
            sign + Storage.formatCurrency(tx.amount) +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderMonthlyChart(transactions) {
    const canvas = document.getElementById("dashboardMonthlyChart");
    const wrap = document.getElementById("dashMonthlyChartWrap");
    const empty = document.getElementById("dashMonthlyEmpty");

    const expensesByMonth = {};
    transactions.forEach(function (tx) {
      if (tx.type === "expense" && tx.date) {
        const monthKey = tx.date.slice(0, 7);
        expensesByMonth[monthKey] = (expensesByMonth[monthKey] || 0) + tx.amount;
      }
    });

    const sortedMonths = Object.keys(expensesByMonth).sort().slice(-6);

    if (monthlyChart) {
      monthlyChart.destroy();
      monthlyChart = null;
    }

    if (sortedMonths.length === 0 || typeof Chart === "undefined") {
      wrap.classList.add("d-none");
      empty.classList.remove("d-none");
      return;
    }

    wrap.classList.remove("d-none");
    empty.classList.add("d-none");

    const colors = getThemeChartColors();
    monthlyChart = new Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: sortedMonths.map(formatMonthLabel),
        datasets: [
          {
            label: "Monthly Expenses",
            data: sortedMonths.map(function (m) { return expensesByMonth[m]; }),
            backgroundColor: "rgba(16, 185, 129, 0.85)",
            borderColor: "#059669",
            borderWidth: 1,
            borderRadius: 8,
            maxBarThickness: 46
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " " + Storage.formatCurrency(ctx.parsed.y);
              }
            }
          }
        },
        scales: {
          x: {
            ticks: { color: colors.text },
            grid: { display: false }
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: colors.text,
              callback: function (val) {
                return Storage.getCurrencySymbol() + val;
              }
            },
            grid: { color: colors.grid }
          }
        }
      }
    });
  }

  function renderCategoryChart(transactions) {
    const canvas = document.getElementById("dashboardCategoryChart");
    const wrap = document.getElementById("dashCategoryChartWrap");
    const empty = document.getElementById("dashCategoryEmpty");

    const categoryTotals = {};
    transactions.forEach(function (tx) {
      if (tx.type === "expense") {
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
      }
    });

    const labels = Object.keys(categoryTotals);

    if (categoryChart) {
      categoryChart.destroy();
      categoryChart = null;
    }

    if (labels.length === 0 || typeof Chart === "undefined") {
      wrap.classList.add("d-none");
      empty.classList.remove("d-none");
      return;
    }

    wrap.classList.remove("d-none");
    empty.classList.add("d-none");

    const colors = getThemeChartColors();
    categoryChart = new Chart(canvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: labels,
        datasets: [
          {
            data: labels.map(function (c) { return categoryTotals[c]; }),
            backgroundColor: labels.map(function (_, i) {
              return CATEGORY_COLORS[i % CATEGORY_COLORS.length];
            }),
            borderWidth: 2,
            borderColor: document.documentElement.getAttribute("data-theme") === "dark" ? "#111c33" : "#ffffff"
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              color: colors.text,
              boxWidth: 12,
              padding: 14
            }
          },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " " + ctx.label + ": " + Storage.formatCurrency(ctx.parsed);
              }
            }
          }
        }
      }
    });
  }

  function render() {
    const transactions = Storage.getTransactions();
    renderSummaryCards(transactions);
    renderRecentTransactions(transactions);
    renderMonthlyChart(transactions);
    renderCategoryChart(transactions);
  }

  return {
    render: render
  };
})();
