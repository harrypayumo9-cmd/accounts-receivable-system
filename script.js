const SUPABASE_URL = "https://slpkftbzyxstyeveujga.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_yzfdJmzPKNmWmObkev5J-g_TE4ffTWg";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// SUPABASE CONNECTION
const SUPABASE_URL = "https://slpkftbzyxstyeveujga.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_yzfdJmzPKNmWmObkev5J-g_TE4ffTWg";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// DATA
let customers = [];
let debts = [];
let payments = [];

// LOGIN
async function login() {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!email || !password) {
    alert("Enter your email and password.");
    return;
  }

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    alert(error.message);
    return;
  }

  await openSystem();
}

// CREATE ACCOUNT
async function signup() {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!email || !password) {
    alert("Enter your email and password.");
    return;
  }

  if (password.length < 6) {
    alert("Password must be at least 6 characters.");
    return;
  }

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password
  });

  if (error) {
    alert(error.message);
    return;
  }

  if (data.session) {
    await openSystem();
  } else {
    document.getElementById("authMessage").textContent =
      "Account created! Check your email to confirm your account before logging in.";
  }
}

// LOGOUT
async function logout() {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  document.getElementById("systemPage").hidden = true;
  document.getElementById("authPage").hidden = false;
  alert("Logged out successfully.");
}

// OPEN SYSTEM
async function openSystem() {
  document.getElementById("authPage").hidden = true;
  document.getElementById("systemPage").hidden = false;

  await loadData();
  showPage("dashboard");
}

// LOAD SHARED DATA
async function loadData() {
  const [customerResult, debtResult, paymentResult] =
    await Promise.all([
      supabaseClient.from("customers").select("*"),
      supabaseClient.from("debts").select("*"),
      supabaseClient.from("payments").select("*")
    ]);

  if (customerResult.error || debtResult.error || paymentResult.error) {
    alert("Unable to load records. Please check your connection.");
    return;
  }

  customers = customerResult.data || [];
  debts = debtResult.data || [];
  payments = paymentResult.data || [];

  updateSystem();
}

// PAGE NAVIGATION
function showPage(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.hidden = true;
  });

  document.getElementById(page).hidden = false;
  updateSystem();
}

// CUSTOMER BALANCE
function getBalance(customerId) {
  const totalDebt = debts
    .filter(d => d.customer_id === customerId)
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const totalPayment = payments
    .filter(p => p.customer_id === customerId)
    .reduce((sum, p) => sum + Number(p.amount), 0);

  return totalDebt - totalPayment;
}

// ADD CUSTOMER
async function addCustomer() {
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();

  if (!name) {
    alert("Please enter customer name.");
    return;
  }

  const { error } = await supabaseClient
    .from("customers")
    .insert([{ name, phone }]);

  if (error) {
    alert(error.message);
    return;
  }

  document.getElementById("customerName").value = "";
  document.getElementById("customerPhone").value = "";

  await loadData();
  alert("Customer added successfully!");
}

// DELETE CUSTOMER
async function deleteCustomer(id) {
  if (!confirm("Delete this customer?")) return;

  const { error } = await supabaseClient
    .from("customers")
    .delete()
    .eq("id", id);

  if (error) {
    alert("Cannot delete this customer. Delete their transactions first.");
    return;
  }

  await loadData();
  alert("Customer deleted.");
}

// ADD DEBT
async function addDebt() {
  const customerId = document.getElementById("debtCustomer").value;
  const amount = Number(document.getElementById("debtAmount").value);

  if (!customerId || !Number.isFinite(amount) || amount <= 0) {
    alert("Select a customer and enter a valid amount.");
    return;
  }

  const { error } = await supabaseClient
    .from("debts")
    .insert([{ customer_id: customerId, amount }]);

  if (error) {
    alert(error.message);
    return;
  }

  document.getElementById("debtAmount").value = "";
  await loadData();
  alert("Debt recorded successfully!");
}

// ADD PAYMENT
async function addPayment() {
  const customerId = document.getElementById("paymentCustomer").value;
  const amount = Number(document.getElementById("paymentAmount").value);

  if (!customerId || !Number.isFinite(amount) || amount <= 0) {
    alert("Select a customer and enter a valid amount.");
    return;
  }

  const balance = getBalance(customerId);

  if (balance <= 0) {
    alert("This customer has no unpaid balance.");
    return;
  }

  if (amount > balance) {
    alert("Payment cannot be greater than the remaining balance.");
    return;
  }

  const { error } = await supabaseClient
    .from("payments")
    .insert([{ customer_id: customerId, amount }]);

  if (error) {
    alert(error.message);
    return;
  }

  document.getElementById("paymentAmount").value = "";
  await loadData();
  alert("Payment recorded successfully!");
}

// UPDATE DROPDOWNS
function updateDropdowns() {
  const options = '<option value="">Select Customer</option>' +
    customers.map(c =>
      `<option value="${c.id}">${escapeHTML(c.name)}</option>`
    ).join("");

  document.getElementById("debtCustomer").innerHTML = options;
  document.getElementById("paymentCustomer").innerHTML = options;
}

// DISPLAY CUSTOMERS
function displayCustomers() {
  const list = document.getElementById("customerList");

  list.innerHTML = customers.map(c => `
    <li>
      <strong>${escapeHTML(c.name)}</strong>
      <br>Contact: ${escapeHTML(c.phone || "Not provided")}
      <br>Balance: ₱${getBalance(c.id).toFixed(2)}
      <br>
      <button onclick="deleteCustomer('${c.id}')">Delete Customer</button>
    </li>
  `).join("") || "<li>No customers yet.</li>";
}

// DELETE TRANSACTION
async function deleteTransaction(type, id) {
  if (!confirm("Are you sure you want to delete this transaction?")) {
    return;
  }

  const table = type === "Debt" ? "debts" : "payments";

  const { error } = await supabaseClient
    .from(table)
    .delete()
    .eq("id", id);

  if (error) {
    alert(error.message);
    return;
  }

  await loadData();
  alert(type + " deleted successfully.");
}

// DISPLAY HISTORY
function displayHistory() {
  const history = document.getElementById("historyList");

  const records = [
    ...debts.map(d => ({
      id: d.id,
      type: "Debt",
      customerId: d.customer_id,
      amount: Number(d.amount),
      date: d.created_at
    })),
    ...payments.map(p => ({
      id: p.id,
      type: "Payment",
      customerId: p.customer_id,
      amount: Number(p.amount),
      date: p.created_at
    }))
  ];

  records.sort((a, b) =>
    new Date(b.date) - new Date(a.date)
  );

  history.innerHTML = records.map(r => {
    const customer = customers.find(c => c.id === r.customerId);

    return `
      <div>
        <strong>${r.type}</strong> -
        ${escapeHTML(customer ? customer.name : "Unknown")}
        <br>₱${r.amount.toFixed(2)}
        <br><small>${new Date(r.date).toLocaleString()}</small>
        <br>
        <button onclick="deleteTransaction('${r.type}', '${r.id}')">
          Delete ${r.type}
        </button>
      </div>
      <hr>
    `;
  }).join("") || "<p>No transactions yet.</p>";
}

// DASHBOARD
function updateDashboard() {
  const totalDebt = debts.reduce((sum, d) => sum + Number(d.amount), 0);
  const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);

  document.getElementById("totalCustomers").textContent =
    customers.length;

  document.getElementById("totalDebt").textContent =
    "₱" + (totalDebt - totalPaid).toFixed(2);

  document.getElementById("totalPaid").textContent =
    "₱" + totalPaid.toFixed(2);
}

// PREVENT HTML INJECTION
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// UPDATE SYSTEM
function updateSystem() {
  updateDashboard();
  updateDropdowns();
  displayCustomers();
  displayHistory();
}

// CHECK EXISTING LOGIN
async function initializeSystem() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    alert(error.message);
    return;
  }

  if (data.session) {
    await openSystem();
  } else {
    document.getElementById("authPage").hidden = false;
    document.getElementById("systemPage").hidden = true;
  }
}

// MAKE FUNCTIONS ACCESSIBLE TO HTML
window.login = login;
window.signup = signup;
window.logout = logout;
window.showPage = showPage;
window.addCustomer = addCustomer;
window.addDebt = addDebt;
window.addPayment = addPayment;
window.deleteCustomer = deleteCustomer;
window.deleteTransaction = deleteTransaction;

initializeSystem();
