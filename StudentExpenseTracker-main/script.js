const STORAGE_KEY = "spendlyTransactions";
const BUDGET_KEY = "spendlyMonthlyBudget";
let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let monthlyBudget = Number(localStorage.getItem(BUDGET_KEY) || 20000);

const byId = id => document.getElementById(id);
const money = value => "Rs. " + Number(value).toLocaleString("en-PK");
const today = new Date();
byId("monthLabel").textContent = today.toLocaleDateString("en-PK", { month: "long", year: "numeric" });
byId("transactionDate").value = today.toISOString().slice(0, 10);

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  localStorage.setItem(BUDGET_KEY, monthlyBudget);
}

function currentMonthItems() {
  const month = today.getMonth();
  const year = today.getFullYear();
  return transactions.filter(item => {
    const date = new Date(item.date + "T00:00:00");
    return date.getMonth() === month && date.getFullYear() === year;
  });
}

function renderStats() {
  const income = transactions.filter(item => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions.filter(item => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  const monthExpenses = currentMonthItems().filter(item => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  const remaining = monthlyBudget - monthExpenses;
  const percent = monthlyBudget > 0 ? Math.min(100, Math.round(monthExpenses / monthlyBudget * 100)) : 0;
  byId("balanceValue").textContent = money(income - expenses);
  byId("incomeValue").textContent = money(income);
  byId("expenseValue").textContent = money(expenses);
  byId("budgetValue").textContent = money(monthlyBudget);
  byId("budgetFoot").textContent = remaining >= 0 ? money(remaining) + " remaining" : money(Math.abs(remaining)) + " over budget";
  byId("budgetSpent").textContent = money(monthExpenses);
  byId("budgetRemaining").textContent = money(Math.max(0, remaining));
  byId("budgetPercent").textContent = percent + "%";
  byId("budgetCircle").style.background = `conic-gradient(var(--purple) ${percent * 3.6}deg, #eeedfa 0deg)`;
}

function renderTransactions() {
  const filter = byId("filterCategory").value;
  const list = transactions.filter(item => filter === "All" || item.category === filter).sort((a, b) => b.date.localeCompare(a.date));
  const body = byId("transactionList");
  if (!list.length) {
    body.innerHTML = '<tr><td colspan="5" class="empty-state">No transactions found. Add your first transaction.</td></tr>';
    return;
  }
  const symbols = { Food: "☕", Transport: "↗", Education: "▤", Shopping: "◇", Other: "✦" };
  body.innerHTML = list.map(item => `
    <tr>
      <td><div class="transaction-name"><span class="transaction-symbol">${symbols[item.category] || "✦"}</span>${escapeText(item.description)}</div></td>
      <td><span class="category-chip">${item.category}</span></td>
      <td>${new Date(item.date + "T00:00:00").toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}</td>
      <td class="${item.type === "income" ? "amount-income" : "amount-expense"}">${item.type === "income" ? "+" : "−"} ${money(item.amount)}</td>
      <td><button class="delete-button" data-delete="${item.id}" title="Delete transaction">×</button></td>
    </tr>`).join("");
  body.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => {
      transactions = transactions.filter(item => item.id !== button.dataset.delete);
      saveData();
      renderAll();
      showToast("Transaction deleted");
    });
  });
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function renderChart() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    const dayItems = transactions.filter(item => item.date === key);
    days.push({
      label: date.toLocaleDateString("en-PK", { weekday: "short" }),
      expense: dayItems.filter(item => item.type === "expense").reduce((sum, item) => sum + item.amount, 0),
      income: dayItems.filter(item => item.type === "income").reduce((sum, item) => sum + item.amount, 0)
    });
  }
  const max = Math.max(1, ...days.flatMap(day => [day.expense, day.income]));
  byId("weeklyChart").innerHTML = days.map(day => `
    <div class="bar-group">
      <div class="bar income-bar" style="height:${Math.max(3, day.income / max * 100)}%" title="Income: ${money(day.income)}"></div>
      <div class="bar" style="height:${Math.max(3, day.expense / max * 100)}%" title="Expenses: ${money(day.expense)}"></div>
      <span class="bar-day">${day.label}</span>
    </div>`).join("");
}

function renderAll() {
  renderStats();
  renderTransactions();
  renderChart();
}

function showToast(message) {
  const toast = byId("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function openModal() {
  byId("expenseModal").classList.add("show");
}
function closeModal() {
  byId("expenseModal").classList.remove("show");
}

byId("resetButton").addEventListener("click", () => {
  const confirmed = confirm("Reset everything? This will delete all transactions and restore the monthly budget to Rs. 20,000.");
  if (!confirmed) return;
  transactions = [];
  monthlyBudget = 20000;
  byId("filterCategory").value = "All";
  saveData();
  renderAll();
  showToast("All data has been reset");
});

byId("openExpense").addEventListener("click", openModal);
byId("closeExpense").addEventListener("click", closeModal);
byId("expenseModal").addEventListener("click", event => {
  if (event.target === byId("expenseModal")) closeModal();
});

byId("expenseForm").addEventListener("submit", event => {
  event.preventDefault();
  const description = byId("description").value.trim();
  const amount = Number(byId("amount").value);
  if (!description || !Number.isFinite(amount) || amount <= 0) {
    showToast("Please enter a valid description and amount");
    return;
  }
  transactions.push({
    id: String(Date.now()),
    description,
    amount,
    type: byId("transactionType").value,
    category: byId("category").value,
    date: byId("transactionDate").value
  });
  saveData();
  renderAll();
  byId("expenseForm").reset();
  byId("transactionDate").value = today.toISOString().slice(0, 10);
  closeModal();
  showToast("Transaction saved successfully");
});

byId("filterCategory").addEventListener("change", renderTransactions);
byId("showAll").addEventListener("click", () => {
  byId("filterCategory").value = "All";
  renderTransactions();
  byId("transactions").scrollIntoView({ behavior: "smooth" });
});

byId("editBudget").addEventListener("click", () => {
  const value = prompt("Enter your monthly budget in rupees:", monthlyBudget);
  if (value === null) return;
  const newBudget = Number(value);
  if (!Number.isFinite(newBudget) || newBudget <= 0) {
    showToast("Enter a valid budget amount");
    return;
  }
  monthlyBudget = newBudget;
  saveData();
  renderStats();
  showToast("Monthly budget updated");
});

byId("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("spendlyDarkMode", document.body.classList.contains("dark") ? "yes" : "no");
});
if (localStorage.getItem("spendlyDarkMode") === "yes") document.body.classList.add("dark");

renderAll();
