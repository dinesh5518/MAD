# FinTrack — Personal Expense Tracker (PWA)

A responsive, offline-capable **Personal Expense Tracker Progressive Web Application (PWA)** built with HTML5, CSS3, Vanilla JavaScript, Bootstrap 5, Chart.js, LocalStorage, and a Service Worker. Designed for managing daily income and expenses across desktop, tablet, and mobile devices.

## Live Application URL

> **Live Demo:** `<YOUR_GITHUB_PAGES_URL_HERE>` *(Update this placeholder after deploying to GitHub Pages, e.g., `https://<your-username>.github.io/<your-repo-name>/`)*

---

## Project Objectives

- Record, edit, delete, categorize, search, and filter daily income and expense transactions.
- Dynamically calculate Total Balance, Total Income, Total Expenses, and Current Month Expenses from persistent LocalStorage data.
- Visualize spending patterns with interactive Chart.js charts (Monthly Income vs Expenses, Category Distribution, and Spending Trends).
- Track monthly expense budgets with progress bars, 80% warning alerts, and budget-exceeded alerts.
- Implement core Progressive Web Application (PWA) capabilities: installability via `manifest.json` and `beforeinstallprompt`, Service Worker app-shell caching, offline access, an offline fallback page (`offline.html`), and live online/offline status detection.

---

## Technologies Used

- **HTML5** — Semantic application structure
- **CSS3** — Custom dark-navy/emerald theme, responsive styling, Light & Dark modes
- **JavaScript (Vanilla JS)** — Modular CRUD, analytics, budget logic, and PWA lifecycle
- **Bootstrap 5** — Responsive grid, offcanvas mobile navigation, modals, and toasts
- **Bootstrap Icons** — Clean UI iconography
- **Chart.js** — Dynamic Bar, Doughnut, and Line visualizations
- **LocalStorage** — Persistent client-side storage for transactions, budget, and settings
- **Web App Manifest (`manifest.json`)** — Standalone installable PWA configuration
- **Service Worker (`service-worker.js`)** — App-shell caching, cache versioning, and offline fallback

---

## Main Features

1. **Dashboard**
   - Total Balance, Total Income, Total Expenses, and Current Month Expenses cards.
   - Monthly Expense Overview bar chart and Expense Distribution by Category doughnut chart.
   - Latest 5 Recent Transactions with empty-state guidance.
2. **Add Transaction**
   - Dynamic category selection for Expense (`Food`, `Transportation`, `Shopping`, `Education`, `Entertainment`, `Healthcare`, `Bills`, `Others`) and Income (`Salary`, `Allowance`, `Freelancing`, `Business`, `Other Income`).
   - Client-side form validation and instant LocalStorage persistence.
3. **Transaction Management**
   - Responsive transactions table with search by title and filters for type, category, and date.
   - Edit existing transactions via modal and delete transactions with a confirmation dialog.
4. **Analytics**
   - Monthly Income vs Expenses (Bar Chart), Expense Distribution by Category (Doughnut Chart), and Monthly Spending Trends (Line Chart).
   - Highest Spending Category, Total Transactions count, and Net Savings Rate.
5. **Budget Management**
   - Monthly expense budget limit with real-time progress bar.
   - Warning alert at 80% usage and danger alert when the budget is exceeded.
   - Current-month expense breakdown by category.
6. **Settings**
   - Multi-currency display (`INR ₹` default, `USD $`, `EUR €`, `GBP £`, `JPY ¥`).
   - Light / Dark theme toggle.
   - Optional sample data loader and full data reset with confirmation.
   - App version, PWA install status, Service Worker status, and network indicator.
7. **Progressive Web App (PWA)**
   - Installable on desktop and mobile via `beforeinstallprompt`.
   - Offline-ready via Service Worker caching and `offline.html` fallback.

---

## Project Folder Structure

```text
expense-tracker-pwa/
│
├── index.html
├── manifest.json
├── service-worker.js
├── offline.html
├── README.md
│
├── css/
│   └── style.css
│
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── transactions.js
│   ├── dashboard.js
│   ├── analytics.js
│   ├── budget.js
│   └── pwa.js
│
└── assets/
    └── icons/
        ├── icon-192.png
        └── icon-512.png
```

---

## Running Locally

Service Workers require `http://localhost` or `https://` (they will not register over `file://`).

### Option 1: Using Python's Built-in HTTP Server

```bash
cd expense-tracker-pwa
python -m http.server 8080
```

Open `http://localhost:8080` in Chrome or Microsoft Edge.

### Option 2: Using VS Code Live Server

1. Open the `expense-tracker-pwa` folder in Visual Studio Code.
2. Right-click `index.html` and choose **Open with Live Server**.

---

## Deploying to GitHub Pages

1. **Create a New Repository on GitHub**
   - Sign in to GitHub and create a new public repository (for example, `expense-tracker-pwa`). Do not initialize it with conflicting files if you plan to push directly.

2. **Upload or Push Your Project Files**
   - Ensure the contents of `expense-tracker-pwa/` (`index.html`, `manifest.json`, `service-worker.js`, `offline.html`, `css/`, `js/`, `assets/`, `README.md`) are at the root of your repository:

   ```bash
   cd expense-tracker-pwa
   git init
   git add .
   git commit -m "Initial commit: Personal Expense Tracker PWA"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```

3. **Enable GitHub Pages**
   - Open your repository on GitHub and go to **Settings → Pages**.
   - Under **Build and deployment → Source**, choose **Deploy from a branch**.
   - Select the `main` branch and `/ (root)` folder, then click **Save**.
   - Wait 1–2 minutes for GitHub Pages to publish your HTTPS URL (`https://<your-username>.github.io/<your-repo-name>/`).

---

## Screenshots

> Add screenshots of your application running on desktop and mobile after capturing them from your browser:

- **Dashboard View:** `![Dashboard Screenshot](path/to/dashboard.png)`
- **Transactions & Filters:** `![Transactions Screenshot](path/to/transactions.png)`
- **Analytics Charts:** `![Analytics Screenshot](path/to/analytics.png)`
- **Budget & Alerts:** `![Budget Screenshot](path/to/budget.png)`
- **Mobile Responsive & Installed PWA:** `![Mobile PWA Screenshot](path/to/mobile.png)`
