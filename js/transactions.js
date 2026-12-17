/**
 * transactions.js
 * Manages Add Transaction form, Edit Transaction modal,
 * Delete confirmation modal, and Transaction table search/filtering.
 */

window.FinTrack = window.FinTrack || {};

window.FinTrack.Transactions = (function () {
  const Storage = window.FinTrack.Storage;

  let onDataChangedCallback = null;
  let pendingDeleteId = null;
  let editModalInstance = null;
  let deleteModalInstance = null;

  /** Populate a category <select> based on transaction type */
  function populateCategorySelect(selectEl, type, selectedValue) {
    if (!selectEl) return;
    const list = Storage.CATEGORIES[type] || Storage.CATEGORIES.expense;
    selectEl.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a category";
    selectEl.appendChild(placeholder);

    list.forEach(function (cat) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      if (selectedValue && selectedValue === cat) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    });
  }

  /** Populate the filter category dropdown with all unique categories */
  function populateFilterCategories() {
    const filterCat = document.getElementById("filterCategory");
    if (!filterCat) return;
    const previous = filterCat.value || "all";

    const allCats = Storage.CATEGORIES.expense.concat(Storage.CATEGORIES.income);
    filterCat.innerHTML = '<option value="all">All Categories</option>';
    allCats.forEach(function (cat) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      filterCat.appendChild(opt);
    });

    if (allCats.includes(previous)) {
      filterCat.value = previous;
    }
  }

  /** Update currency symbols displayed inside form input groups */
  function updateCurrencyAddons() {
    const symbol = Storage.getCurrencySymbol();
    document.querySelectorAll(".currency-symbol-addon").forEach(function (el) {
      el.textContent = symbol;
    });
  }

  /** Validate form inputs and show Bootstrap validation states */
  function validateTransactionInputs(titleEl, amountEl, categoryEl, dateEl) {
    let isValid = true;

    const titleVal = titleEl.value.trim();
    if (titleVal.length < 2) {
      titleEl.classList.add("is-invalid");
      isValid = false;
    } else {
      titleEl.classList.remove("is-invalid");
      titleEl.classList.add("is-valid");
    }

    const amountVal = parseFloat(amountEl.value);
    if (!Number.isFinite(amountVal) || amountVal <= 0) {
      amountEl.classList.add("is-invalid");
      isValid = false;
    } else {
      amountEl.classList.remove("is-invalid");
      amountEl.classList.add("is-valid");
    }

    if (!categoryEl.value) {
      categoryEl.classList.add("is-invalid");
      isValid = false;
    } else {
      categoryEl.classList.remove("is-invalid");
      categoryEl.classList.add("is-valid");
    }

    if (!dateEl.value) {
      dateEl.classList.add("is-invalid");
      isValid = false;
    } else {
      dateEl.classList.remove("is-invalid");
      dateEl.classList.add("is-valid");
    }

    return isValid;
  }

  function clearValidationClasses(formEl) {
    formEl.querySelectorAll(".is-valid, .is-invalid").forEach(function (el) {
      el.classList.remove("is-valid", "is-invalid");
    });
  }

  /** Initialize Add Transaction form */
  function initAddForm() {
    const form = document.getElementById("transactionForm");
    const typeRadios = document.querySelectorAll('input[name="txType"]');
    const titleEl = document.getElementById("txTitle");
    const amountEl = document.getElementById("txAmount");
    const categoryEl = document.getElementById("txCategory");
    const dateEl = document.getElementById("txDate");
    const descEl = document.getElementById("txDescription");
    const resetBtn = document.getElementById("resetTxFormBtn");

    function getSelectedType() {
      const checked = document.querySelector('input[name="txType"]:checked');
      return checked ? checked.value : "expense";
    }

    // Set defaults
    dateEl.value = Storage.getTodayISO();
    populateCategorySelect(categoryEl, getSelectedType());

    typeRadios.forEach(function (radio) {
      radio.addEventListener("change", function () {
        populateCategorySelect(categoryEl, getSelectedType());
        categoryEl.classList.remove("is-valid", "is-invalid");
      });
    });

    resetBtn.addEventListener("click", function () {
      setTimeout(function () {
        document.getElementById("typeExpense").checked = true;
        populateCategorySelect(categoryEl, "expense");
        dateEl.value = Storage.getTodayISO();
        clearValidationClasses(form);
      }, 0);
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validateTransactionInputs(titleEl, amountEl, categoryEl, dateEl)) {
        return;
      }

      const tx = Storage.addTransaction({
        title: titleEl.value,
        type: getSelectedType(),
        amount: amountEl.value,
        category: categoryEl.value,
        date: dateEl.value,
        description: descEl.value
      });

      form.reset();
      document.getElementById("typeExpense").checked = true;
      populateCategorySelect(categoryEl, "expense");
      dateEl.value = Storage.getTodayISO();
      clearValidationClasses(form);

      if (typeof onDataChangedCallback === "function") {
        onDataChangedCallback("Added \"" + tx.title + "\" successfully.", "success");
      }
    });
  }

  /** Initialize Edit & Delete Modals */
  function initModals() {
    const editModalEl = document.getElementById("editTransactionModal");
    const deleteModalEl = document.getElementById("deleteConfirmModal");

    if (editModalEl && window.bootstrap) {
      editModalInstance = new bootstrap.Modal(editModalEl);
    }
    if (deleteModalEl && window.bootstrap) {
      deleteModalInstance = new bootstrap.Modal(deleteModalEl);
    }

    const editForm = document.getElementById("editTransactionForm");
    const editRadios = document.querySelectorAll('input[name="editTxType"]');
    const editCategoryEl = document.getElementById("editTxCategory");

    function getEditType() {
      const checked = document.querySelector('input[name="editTxType"]:checked');
      return checked ? checked.value : "expense";
    }

    editRadios.forEach(function (radio) {
      radio.addEventListener("change", function () {
        populateCategorySelect(editCategoryEl, getEditType());
        editCategoryEl.classList.remove("is-valid", "is-invalid");
      });
    });

    editForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const id = document.getElementById("editTxId").value;
      const titleEl = document.getElementById("editTxTitle");
      const amountEl = document.getElementById("editTxAmount");
      const dateEl = document.getElementById("editTxDate");
      const descEl = document.getElementById("editTxDescription");

      if (!validateTransactionInputs(titleEl, amountEl, editCategoryEl, dateEl)) {
        return;
      }

      const updated = Storage.updateTransaction(id, {
        title: titleEl.value,
        type: getEditType(),
        amount: amountEl.value,
        category: editCategoryEl.value,
        date: dateEl.value,
        description: descEl.value
      });

      if (updated) {
        clearValidationClasses(editForm);
        if (editModalInstance) editModalInstance.hide();
        if (typeof onDataChangedCallback === "function") {
          onDataChangedCallback("Updated \"" + updated.title + "\".", "success");
        }
      }
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", function () {
      if (!pendingDeleteId) return;
      const removed = Storage.deleteTransaction(pendingDeleteId);
      pendingDeleteId = null;
      if (deleteModalInstance) deleteModalInstance.hide();
      if (removed && typeof onDataChangedCallback === "function") {
        onDataChangedCallback("Transaction deleted.", "danger");
      }
    });
  }

  /** Open Edit Modal pre-filled with transaction data */
  function openEditModal(txId) {
    const tx = Storage.getTransactions().find(function (item) {
      return item.id === txId;
    });
    if (!tx) return;

    const editForm = document.getElementById("editTransactionForm");
    clearValidationClasses(editForm);

    document.getElementById("editTxId").value = tx.id;
    document.getElementById("editTypeIncome").checked = tx.type === "income";
    document.getElementById("editTypeExpense").checked = tx.type === "expense";
    document.getElementById("editTxTitle").value = tx.title;
    document.getElementById("editTxAmount").value = tx.amount;
    document.getElementById("editTxDate").value = tx.date;
    document.getElementById("editTxDescription").value = tx.description || "";

    populateCategorySelect(document.getElementById("editTxCategory"), tx.type, tx.category);

    if (editModalInstance) {
      editModalInstance.show();
    }
  }

  /** Open Delete Confirmation Modal */
  function openDeleteModal(txId) {
    const tx = Storage.getTransactions().find(function (item) {
      return item.id === txId;
    });
    if (!tx) return;

    pendingDeleteId = tx.id;
    document.getElementById("deleteTxPreview").textContent =
      tx.title + " (" + Storage.formatCurrency(tx.amount) + ")";

    if (deleteModalInstance) {
      deleteModalInstance.show();
    }
  }

  /** Initialize search & filter listeners */
  function initFilters() {
    populateFilterCategories();

    ["searchInput", "filterType", "filterCategory", "filterDate"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        const eventType = el.tagName === "INPUT" && el.type === "text" ? "input" : "change";
        el.addEventListener(eventType, render);
      }
    });

    document.getElementById("resetFiltersBtn").addEventListener("click", function () {
      document.getElementById("searchInput").value = "";
      document.getElementById("filterType").value = "all";
      document.getElementById("filterCategory").value = "all";
      document.getElementById("filterDate").value = "";
      render();
    });
  }

  /** Filter and render transactions into the Transactions table */
  function render() {
    updateCurrencyAddons();

    const allTransactions = Storage.getTransactions();
    const query = (document.getElementById("searchInput").value || "").trim().toLowerCase();
    const typeFilter = document.getElementById("filterType").value;
    const categoryFilter = document.getElementById("filterCategory").value;
    const dateFilter = document.getElementById("filterDate").value;

    const filtered = allTransactions.filter(function (tx) {
      if (query && !tx.title.toLowerCase().includes(query)) {
        return false;
      }
      if (typeFilter !== "all" && tx.type !== typeFilter) {
        return false;
      }
      if (categoryFilter !== "all" && tx.category !== categoryFilter) {
        return false;
      }
      if (dateFilter && tx.date !== dateFilter) {
        return false;
      }
      return true;
    });

    const tbody = document.getElementById("transactionsTableBody");
    const tableWrap = document.getElementById("transactionsTableWrap");
    const emptyEl = document.getElementById("transactionsEmpty");
    const countEl = document.getElementById("txResultCount");

    countEl.textContent =
      "Showing " + filtered.length + " of " + allTransactions.length + " transaction" +
      (allTransactions.length === 1 ? "" : "s");

    if (filtered.length === 0) {
      tbody.innerHTML = "";
      tableWrap.classList.add("d-none");
      emptyEl.classList.remove("d-none");

      const emptyTitle = document.getElementById("transactionsEmptyTitle");
      const emptyDesc = document.getElementById("transactionsEmptyDesc");
      if (allTransactions.length === 0) {
        emptyTitle.textContent = "No transactions recorded yet";
        emptyDesc.textContent = "Click 'New Transaction' to add your first income or expense.";
      } else {
        emptyTitle.textContent = "No matching transactions";
        emptyDesc.textContent = "Try clearing or adjusting your search and filter criteria.";
      }
      return;
    }

    tableWrap.classList.remove("d-none");
    emptyEl.classList.add("d-none");

    tbody.innerHTML = filtered.map(function (tx) {
      const isIncome = tx.type === "income";
      const amountClass = isIncome ? "text-success" : "text-danger";
      const sign = isIncome ? "+" : "-";
      const typeBadge = isIncome
        ? '<span class="badge bg-success-subtle text-success">Income</span>'
        : '<span class="badge bg-danger-subtle text-danger">Expense</span>';

      const descHtml = tx.description
        ? '<div class="small text-muted text-truncate" style="max-width: 240px;">' +
          Storage.escapeHtml(tx.description) + "</div>"
        : "";

      return (
        "<tr>" +
          "<td>" +
            '<div class="fw-semibold">' + Storage.escapeHtml(tx.title) + "</div>" +
            descHtml +
          "</td>" +
          '<td><span class="tx-category-badge">' + Storage.escapeHtml(tx.category) + "</span></td>" +
          "<td>" + typeBadge + "</td>" +
          '<td class="text-nowrap">' + Storage.formatDate(tx.date) + "</td>" +
          '<td class="text-end fw-bold text-nowrap ' + amountClass + '">' +
            sign + Storage.formatCurrency(tx.amount) +
          "</td>" +
          '<td class="text-end text-nowrap">' +
            '<button type="button" class="btn btn-sm btn-outline-primary me-1 btn-edit-tx" data-id="' + tx.id + '" aria-label="Edit ' + Storage.escapeHtml(tx.title) + '">' +
              '<i class="bi bi-pencil"></i>' +
            "</button>" +
            '<button type="button" class="btn btn-sm btn-outline-danger btn-delete-tx" data-id="' + tx.id + '" aria-label="Delete ' + Storage.escapeHtml(tx.title) + '">' +
              '<i class="bi bi-trash"></i>' +
            "</button>" +
          "</td>" +
        "</tr>"
      );
    }).join("");

    // Attach action listeners
    tbody.querySelectorAll(".btn-edit-tx").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openEditModal(btn.getAttribute("data-id"));
      });
    });

    tbody.querySelectorAll(".btn-delete-tx").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDeleteModal(btn.getAttribute("data-id"));
      });
    });
  }

  function init(onDataChanged) {
    onDataChangedCallback = onDataChanged;
    initAddForm();
    initModals();
    initFilters();
    render();
  }

  return {
    init: init,
    render: render,
    updateCurrencyAddons: updateCurrencyAddons
  };
})();
