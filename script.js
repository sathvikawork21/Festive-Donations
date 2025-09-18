// Page transitions
function showDonationForm() {
  transitionTo("welcomePage", "donationPage");
}

function goBack() {
  transitionTo("donationPage", "welcomePage");
}

function transitionTo(hideId, showId) {
  const hideEl = document.getElementById(hideId);
  const showEl = document.getElementById(showId);
  hideEl.classList.remove("show");
  setTimeout(() => {
    hideEl.style.display = "none";
    showEl.style.display = "block";
    setTimeout(() => showEl.classList.add("show"), 50);
  }, 300);
}

// --- Replace this URL with your Apps Script Web App URL ---
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbypEMCcDkHr-ir04NYMHL5gfCmavb2fNIjTlu7GBWLrHLImCFRLo_04J4-MCaW6DM4tcQ/exec";

// Form submit (store donation in Google Sheet + redirect to confirmation page)
document.getElementById("donationForm").addEventListener("submit", async function(e) {
  e.preventDefault();
  const form = e.target;
  const loader = document.getElementById("loader");
  loader.style.display = "flex";

  // Collect form data
  const formData = new FormData(form);
  const data = {
    name: formData.get("name") || "",
    phone: formData.get("phone") || "",
    amount: formData.get("amount") || "",
  };

  try {
    const body = new URLSearchParams(data).toString();

    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
      },
      body: body
    });

    const result = await response.json();
    console.log("Server response:", result);

  } catch (err) {
    console.error("Error submitting donation:", err);
  }

  setTimeout(() => {
    form.reset();
    loader.style.display = "none";
    window.location.href = "confirmation.html";
  }, 800);
});

// --- View Donors (with totals, search, and slide animation) ---
let donorsVisible = false;
let allDonors = [];

async function viewDonors() {
  const donorList = document.getElementById("donorList");
  const btn = document.getElementById("viewDonorsBtn");

  if (donorsVisible) {
    donorList.style.maxHeight = "0";
    setTimeout(() => {
      donorList.style.display = "none";
    }, 300);
    btn.textContent = "View Donors";
    donorsVisible = false;
    return;
  }

  donorList.innerHTML = "Loading donors...";
  donorList.style.display = "block";
  donorList.style.maxHeight = "0"; 
  btn.textContent = "Hide Donors";
  donorsVisible = true;

  try {
    const response = await fetch(GOOGLE_SCRIPT_URL + "?action=getDonors");
    allDonors = await response.json();

    // Render static header + search once
    donorList.innerHTML = `
      <h3>🙏 Confirmed Donors 🙏</h3>
      <p id="donorSummary"></p>
      <div class="donor-search-wrapper">
        <input type="text" id="searchDonors" placeholder="🔍 Search donors by name...">
      </div>
      <ul id="donorItems"></ul>
    `;

    // Attach search event listener
    document.getElementById("searchDonors").addEventListener("input", filterDonors);

    // Initial render
    renderDonors(allDonors);

    setTimeout(() => {
      donorList.style.maxHeight = donorList.scrollHeight + "px";
    }, 20);

  } catch (err) {
    console.error("Error fetching donors:", err);
    donorList.innerHTML = "<p>Could not load donors. Try again later.</p>";
  }
}

function renderDonors(donors) {
  const list = document.getElementById("donorItems");
  const summary = document.getElementById("donorSummary");

  if (!list) return;

  if (donors.length === 0) {
    list.innerHTML = "<p>No confirmed donors yet.</p>";
    summary.textContent = "";
    return;
  }

  const totalAmount = donors.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const donorCount = donors.length;

  summary.innerHTML = `<strong>Total Donations:</strong> ₹${totalAmount.toLocaleString()} | 
                       <strong>Donors:</strong> ${donorCount}`;

  list.innerHTML = donors.map(donor =>
    `<li><strong>${donor.name}</strong> — ₹${donor.amount}</li>`
  ).join("");
}

function filterDonors() {
  const query = document.getElementById("searchDonors").value.toLowerCase().trim();

  if (query === "") {
    renderDonors(allDonors);
    return;
  }

  const filtered = allDonors.filter(d => d.name.toLowerCase().includes(query));
  renderDonors(filtered);
}
