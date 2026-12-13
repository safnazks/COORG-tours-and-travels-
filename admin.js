const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const loginMessage = document.getElementById("loginMessage");
const bookingRows = document.getElementById("bookingRows");
const stats = document.getElementById("stats");
const tourAdminList = document.getElementById("tourAdminList");

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.headers || {}), ...(options.body ? { "Content-Type": "application/json" } : {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}
function showDashboard() {
  loginPanel.hidden = true;
  dashboard.hidden = false;
  refreshDashboard();
}
async function checkLogin() {
  try {
    const result = await api("/api/admin/me");
    if (result.authenticated) showDashboard();
  } catch (_) {}
}
document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "Signing in…";
  const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
  try {
    await api("/api/admin/login", { method: "POST", body: JSON.stringify(payload) });
    event.currentTarget.reset();
    showDashboard();
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});
document.getElementById("logoutButton").addEventListener("click", async () => {
  try { await api("/api/admin/logout", { method: "POST" }); } catch (_) {}
  dashboard.hidden = true;
  loginPanel.hidden = false;
});
document.getElementById("refreshButton").addEventListener("click", refreshDashboard);

async function refreshDashboard() {
  try {
    const [bookings, tours] = await Promise.all([api("/api/admin/bookings"), api("/api/admin/tours")]);
    stats.innerHTML = "";
    [
      ["Total enquiries", bookings.length],
      ["New enquiries", bookings.filter(b => b.status === "New").length],
      ["Tour experiences", tours.length]
    ].forEach(([label, value]) => {
      const card = document.createElement("div");
      card.className = "stat";
      const number = document.createElement("strong");
      number.textContent = value;
      const caption = document.createElement("span");
      caption.textContent = label;
      card.append(number, caption);
      stats.appendChild(card);
    });
    bookingRows.innerHTML = "";
    bookings.forEach(booking => {
      const row = document.createElement("tr");
      const values = [booking.name, booking.tourName, booking.date, booking.guests, `${booking.phone}${booking.email ? " · " + booking.email : ""}`];
      values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
      const statusCell = document.createElement("td");
      const select = document.createElement("select");
      select.className = "status-select";
      ["New", "Contacted", "Confirmed", "Completed", "Cancelled"].forEach(status => {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status;
        option.selected = booking.status === status;
        select.appendChild(option);
      });
      select.addEventListener("change", async () => {
        try { await api(`/api/admin/bookings/${encodeURIComponent(booking.id)}`, { method: "PATCH", body: JSON.stringify({ status: select.value }) }); }
        catch (error) { alert(error.message); }
      });
      statusCell.appendChild(select);
      row.appendChild(statusCell);
      bookingRows.appendChild(row);
    });
    if (!bookings.length) bookingRows.innerHTML = '<tr><td colspan="6">No enquiries yet.</td></tr>';
    renderTours(tours);
  } catch (error) {
    bookingRows.innerHTML = `<tr><td colspan="6">${error.message}</td></tr>`;
  }
}
function renderTours(tours) {
  tourAdminList.innerHTML = "";
  tours.forEach(tour => {
    const item = document.createElement("div");
    item.className = "tour-admin-item";
    const name = document.createElement("span");
    name.textContent = `${tour.name} · ₹${tour.price}`;
    const button = document.createElement("button");
    button.className = "delete-button";
    button.textContent = "Delete";
    button.addEventListener("click", async () => {
      if (!confirm(`Delete "${tour.name}"?`)) return;
      try {
        await api(`/api/admin/tours/${encodeURIComponent(tour.id)}`, { method: "DELETE" });
        refreshDashboard();
      } catch (error) { alert(error.message); }
    });
    item.append(name, button);
    tourAdminList.appendChild(item);
  });
}
document.getElementById("tourForm").addEventListener("submit", async event => {
  event.preventDefault();
  const message = document.getElementById("tourMessage");
  const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
  payload.price = Number(payload.price);
  try {
    await api("/api/admin/tours", { method: "POST", body: JSON.stringify(payload) });
    message.textContent = "Tour added successfully.";
    event.currentTarget.reset();
    refreshDashboard();
  } catch (error) { message.textContent = error.message; }
});
checkLogin();
