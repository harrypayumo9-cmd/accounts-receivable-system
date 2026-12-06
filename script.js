const SUPABASE_URL = "https://slpkftbzyxstyeveujga.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_yzfdJmzPKNmWmObkev5J-g_TE4ffTWg";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
// STORAGE
  
function readData(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch (error) {
    return [];
  }
}

let customers = readData("customers");
let debts = readData("debts");
let payments = readData("payments");

function saveData() {
  try {
    localStorage.setItem("customers", JSON.stringify(customers));
    localStorage.setItem("debts", JSON.stringify(debts));
    localStorage.setItem("payments", JSON.stringify(payments));
  } catch (error) {
    console.log("Browser storage unavailable. Data is temporary.");
  }
}

// PAGE NAVIGATION
function showPage(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.hidden = true;
  });

  document.getElementById(page).hidden = false;
  updateSystem();
}

// CUSTOMER MANAGEMENT
function addCustomer() {
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();

  if (!name) {
    alert("Please enter customer name.");
    return;
  }

  customers.push({
    id: Date.now(),
    name: name,
    phone: phone
  });

  document.getElementById("customerName").value = "";
  document.getElementById("customerPhone").value = "";

  saveData();
  updateSystem();
  alert("Customer successfully added!");
}

// COMPUTE CUSTOMER BALANCE
function getBalance(customerId) {
  const totalDebt = debts
    .filter(d => d.customerId === customerId)
    .reduce((sum, d) => sum + d.amount, 0);

  const totalPayment = payments
    .filter(p => p.customerId === customerId)
    .reduce((sum, p) => sum + p.amount, 0);

  return totalDebt - totalPayment;
}

// ADD DEBT
function addDebt() {
  const customerId = Number(
    document.getElementById("debtCustomer").value
  );

  const amount = Number(
    document.getElementById("debtAmount").value
  );

  if (!customerId || !amount || amount <= 0) {
    alert("Please select a customer and enter a valid amount.");
    return;
  }

  debts.push({
    id: Date.now(),
    customerId: customerId,
    amount: amount,
    date: new Date().toLocaleDateString()
  });

  document.getElementById("debtAmount").value = "";

  saveData();
  updateSystem();
  alert("Debt successfully recorded!");
}

// ADD PAYMENT
function addPayment() {
  const customerId = Number(
    document.getElementById("paymentCustomer").value
  );

  const amount = Number(
    document.getElementById("paymentAmount").value
  );

  const balance = getBalance(customerId);

  if (!customerId || !amount || amount <= 0) {
    alert("Please enter a valid payment.");
    return;
  }

  if (amount > balance) {
    alert("Payment cannot be greater than the remaining balance.");
    return;
  }

  if (balance <= 0) {
    alert("This customer has no unpaid balance.");
    return;
  }

  payments.push({
    id: Date.now(),
    customerId: customerId,
    amount: amount,
    date: new Date().toLocaleDateString()
  });

  document.getElementById("paymentAmount").value = "";

  saveData();
  updateSystem();
  alert("Payment successfully recorded!");
}

// UPDATE CUSTOMER DROPDOWNS
function updateDropdowns() {
  const debtSelect = document.getElementById("debtCustomer");
  const paymentSelect = document.getElementById("paymentCustomer");

  const options = '<option value="">Select Customer</option>' +
    customers.map(c =>
      `<option value="${c.id}">${escapeHTML(c.name)}</option>`
    ).join("");

  debtSelect.innerHTML = options;
  paymentSelect.innerHTML = options;
}

// DISPLAY CUSTOMERS
function displayCustomers() {
  const list = document.getElementById("customerList");

  list.innerHTML = customers.map(c => `
    <li>
      <strong>${escapeHTML(c.name)}</strong>
      <br>Contact: ${escapeHTML(c.phone || "Not provided")}
      <br>Balance: ₱${getBalance(c.id).toFixed(2)}
    </li>
  `).join("") || "<li>No customers yet.</li>";
}

// DISPLAY TRANSACTION HISTORY
function displayHistory() {
  const history = document.getElementById("historyList");

  const records = [
    ...debts.map(d => ({
      name: "Debt",
      customerId: d.customerId,
      amount: d.amount,
      date: d.date
    })),
    ...payments.map(p => ({
      name: "Payment",
      customerId: p.customerId,
      amount: p.amount,
      date: p.date
    }))
  ];

  records.sort((a, b) => {
    return new Date(b.date) - new Date(a.date);
  });

  history.innerHTML = records.map(r => {
    const customer = customers.find(c => c.id === r.customerId);

    return `
      <p>
        <strong>${r.name}</strong> -
        ${escapeHTML(customer ? customer.name : "Unknown")}
        <br>₱${r.amount.toFixed(2)}
        <br><small>${r.date}</small>
      </p>
      <hr>
    `;
  }).join("") || "<p>No transactions yet.</p>";
}

// UPDATE DASHBOARD
function updateDashboard() {
  const totalDebt = debts.reduce((sum, d) => sum + d.amount, 0);
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);

  const totalUnpaid = totalDebt - totalPaid;

  document.getElementById("totalCustomers").textContent =
    customers.length;

  document.getElementById("totalDebt").textContent =
    "₱" + totalUnpaid.toFixed(2);

  document.getElementById("totalPaid").textContent =
    "₱" + totalPaid.toFixed(2);
}

// PREVENT HTML INJECTION IN CUSTOMER NAMES
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// UPDATE EVERYTHING
function updateSystem() {
  updateDashboard();
  updateDropdowns();
  displayCustomers();
  displayHistory();
}

// INITIALIZE SYSTEM
updateSystem();
showPage("dashboard");


// MAKE FUNCTIONS ACCESSIBLE TO HTML BUTTONS
window.showPage = showPage;
window.addCustomer = addCustomer;
window.addDebt = addDebt;
window.addPayment = addPayment;
