/**
 * analytics.js
 * Renders financial analytics KPIs and three Chart.js visualizations:
 * 1. Monthly Income vs Expenses (Bar Chart)
 * 2. Expense Distribution by Category (Doughnut Chart)
 * 3. Monthly Spending Trends (Line Chart)
 */

window.FinTrack = window.FinTrack || {};

window.FinTrack.Analytics = (function () {
  const Storage = window.FinTrack.Storage;

  let incomeExpenseChart = null;
  let categoryDoughnutChart = null;
  let trendLineChart = null;

  const PALETTE = [
    "#10b981",
    "#3b82f6",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#06b6d4",
    "#ec4899",
    "#64748b"
  ];

  function getThemeColors() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      text: isDark ? "#cbd5e1" : "#475569",
      grid: isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)",
      surface: isDark ? "#111c33" : "#ffffff"
    };
  }

  function formatMonthLabel(monthKey) {
    const parts = monthKey.split("-");
    if (parts.length !== 2) return monthKey;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }

  function renderKPIs(transactions) {
    let totalIncome = 0;
    let totalExpenses = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    const categoryTotals = {};

    transactions.forEach(function (tx) {
      if (tx.type === "income") {
        totalIncome += tx.amount;
        incomeCount += 1;
      } else {
        totalExpenses += tx.amount;
        expenseCount += 1;
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
      }
    });

    // Highest spending category
    let topCategory = "N/A";
    let topAmount = 0;
    Object.keys(categoryTotals).forEach(function (cat) {
      if (categoryTotals[cat] > topAmount) {
        topAmount = categoryTotals[cat];
        topCategory = cat;
      }
    });

    document.getElementById("analyticsTopCategory").textContent = topCategory;
    if (topAmount > 0 && totalExpenses > 0) {
      const share = ((topAmount / totalExpenses) * 100).toFixed(1);
      document.getElementById("analyticsTopCategoryAmount").textContent =
        Storage.formatCurrency(topAmount) + " (" + share + "% of expenses)";
    } else {
      document.getElementById("analyticsTopCategoryAmount").textContent = "No expenses recorded yet";
    }

    // Total transactions count
    document.getElementById("analyticsTotalCount").textContent = String(transactions.length);
    document.getElementById("analyticsTypeBreakdown").textContent =
      incomeCount + " income · " + expenseCount + " expense" + (expenseCount === 1 ? "" : "s");

    // Net savings rate & average expense
    let savingsRate = 0;
    if (totalIncome > 0) {
      savingsRate = ((totalIncome - totalExpenses) / totalIncome) * 100;
    }
    document.getElementById("analyticsSavingsRate").textContent = savingsRate.toFixed(1) + "%";
    const avgExpense = expenseCount > 0 ? totalExpenses / expenseCount : 0;
    document.getElementById("analyticsAvgExpense").textContent =
      "Avg expense: " + Storage.formatCurrency(avgExpense);
  }

  function renderIncomeVsExpenseChart(transactions) {
    const canvas = document.getElementById("analyticsIncomeExpenseChart");
    const wrap = document.getElementById("analyticsBarWrap");
    const empty = document.getElementById("analyticsBarEmpty");

    const monthlyMap = {};
    transactions.forEach(function (tx) {
      if (!tx.date) return;
      const monthKey = tx.date.slice(0, 7);
      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { income: 0, expense: 0 };
      }
      monthlyMap[monthKey][tx.type] += tx.amount;
    });

    const months = Object.keys(monthlyMap).sort().slice(-12);

    if (incomeExpenseChart) {
      incomeExpenseChart.destroy();
      incomeExpenseChart = null;
    }

    if (months.length === 0 || typeof Chart === "undefined") {
      wrap.classList.add("d-none");
      empty.classList.remove("d-none");
      return;
    }

    wrap.classList.remove("d-none");
    empty.classList.add("d-none");

    const colors = getThemeColors();
    incomeExpenseChart = new Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: months.map(formatMonthLabel),
        datasets: [
          {
            label: "Income",
            data: months.map(function (m) { return monthlyMap[m].income; }),
            backgroundColor: "rgba(16, 185, 129, 0.85)",
            borderRadius: 6
          },
          {
            label: "Expenses",
            data: months.map(function (m) { return monthlyMap[m].expense; }),
            backgroundColor: "rgba(239, 68, 68, 0.82)",
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: colors.text }
          },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " " + ctx.dataset.label + ": " + Storage.formatCurrency(ctx.parsed.y);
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
              callback: function (val) { return Storage.getCurrencySymbol() + val; }
            },
            grid: { color: colors.grid }
          }
        }
      }
    });
  }

  function renderCategoryDoughnut(transactions) {
    const canvas = document.getElementById("analyticsCategoryChart");
    const wrap = document.getElementById("analyticsDoughnutWrap");
    const empty = document.getElementById("analyticsDoughnutEmpty");

    const totals = {};
    transactions.forEach(function (tx) {
      if (tx.type === "expense") {
        totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
      }
    });

    const labels = Object.keys(totals);

    if (categoryDoughnutChart) {
      categoryDoughnutChart.destroy();
      categoryDoughnutChart = null;
    }

    if (labels.length === 0 || typeof Chart === "undefined") {
      wrap.classList.add("d-none");
      empty.classList.remove("d-none");
      return;
    }

    wrap.classList.remove("d-none");
    empty.classList.add("d-none");

    const colors = getThemeColors();
    categoryDoughnutChart = new Chart(canvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: labels,
        datasets: [
          {
            data: labels.map(function (c) { return totals[c]; }),
            backgroundColor: labels.map(function (_, idx) { return PALETTE[idx % PALETTE.length]; }),
            borderWidth: 2,
            borderColor: colors.surface
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "58%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              color: colors.text,
              boxWidth: 12,
              padding: 12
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

  function renderTrendLineChart(transactions) {
    const canvas = document.getElementById("analyticsTrendChart");
    const wrap = document.getElementById("analyticsLineWrap");
    const empty = document.getElementById("analyticsLineEmpty");

    const monthlyExpenses = {};
    transactions.forEach(function (tx) {
      if (tx.type === "expense" && tx.date) {
        const key = tx.date.slice(0, 7);
        monthlyExpenses[key] = (monthlyExpenses[key] || 0) + tx.amount;
      }
    });

    const months = Object.keys(monthlyExpenses).sort().slice(-12);

    if (trendLineChart) {
      trendLineChart.destroy();
      trendLineChart = null;
    }

    if (months.length === 0 || typeof Chart === "undefined") {
      wrap.classList.add("d-none");
      empty.classList.remove("d-none");
      return;
    }

    wrap.classList.remove("d-none");
    empty.classList.add("d-none");

    const colors = getThemeColors();
    trendLineChart = new Chart(canvas.getContext("2d"), {
      type: "line",
      data: {
        labels: months.map(formatMonthLabel),
        datasets: [
          {
            label: "Monthly Spending",
            data: months.map(function (m) { return monthlyExpenses[m]; }),
            borderColor: "#10b981",
            backgroundColor: "rgba(16, 185, 129, 0.16)",
            fill: true,
            tension: 0.35,
            pointRadius: 5,
            pointHoverRadius: 7,
            pointBackgroundColor: "#059669"
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: colors.text }
          },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " Spent: " + Storage.formatCurrency(ctx.parsed.y);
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
              callback: function (val) { return Storage.getCurrencySymbol() + val; }
            },
            grid: { color: colors.grid }
          }
        }
      }
    });
  }

  function render() {
    const transactions = Storage.getTransactions();
    renderKPIs(transactions);
    renderIncomeVsExpenseChart(transactions);
    renderCategoryDoughnut(transactions);
    renderTrendLineChart(transactions);
  }

  return {
    render: render
  };
})();
