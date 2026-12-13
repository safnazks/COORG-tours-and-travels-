const tourGrid = document.getElementById("tourGrid");
const tourSelect = document.getElementById("tourSelect");
const bookingForm = document.getElementById("bookingForm");
const formMessage = document.getElementById("formMessage");

function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}
async function loadTours() {
  try {
    const response = await fetch("/api/tours");
    if (!response.ok) throw new Error("Could not load tours");
    const tours = await response.json();
    tourGrid.innerHTML = "";
    tourSelect.innerHTML = '<option value="">Select a tour</option>';
    tours.forEach(tour => {
      const card = document.createElement("article");
      card.className = "tour-card";
      const image = document.createElement("div");
      image.className = "tour-image";
      image.style.backgroundImage = `url("${String(tour.image).replace(/["\\]/g, "")}")`;
      const category = document.createElement("span");
      category.className = "tour-category";
      category.textContent = tour.category;
      image.appendChild(category);
      const info = document.createElement("div");
      info.className = "tour-info";
      const heading = document.createElement("h3");
      heading.textContent = tour.name;
      const description = document.createElement("p");
      description.textContent = tour.description;
      const meta = document.createElement("div");
      meta.className = "tour-meta";
      const duration = document.createElement("span");
      duration.textContent = tour.duration;
      const price = document.createElement("span");
      price.className = "tour-price";
      price.textContent = `${money(tour.price)} / person`;
      meta.append(duration, price);
      info.append(heading, description, meta);
      card.append(image, info);
      tourGrid.appendChild(card);
      const option = document.createElement("option");
      option.value = tour.id;
      option.textContent = `${tour.name} — ${money(tour.price)}`;
      tourSelect.appendChild(option);
    });
    if (!tours.length) tourGrid.textContent = "New experiences will be added soon.";
  } catch (error) {
    tourGrid.textContent = "Experiences could not be loaded. Please refresh the page.";
  }
}

bookingForm.addEventListener("submit", async event => {
  event.preventDefault();
  formMessage.textContent = "Sending your enquiry…";
  const payload = Object.fromEntries(new FormData(bookingForm).entries());
  payload.guests = Number(payload.guests);
  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not send your enquiry.");
    formMessage.textContent = `${result.message} Reference: ${result.bookingId}`;
    bookingForm.reset();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("mainNav").classList.toggle("open");
});
document.querySelectorAll("#mainNav a").forEach(link => link.addEventListener("click", () => document.getElementById("mainNav").classList.remove("open")));
document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("travelDate").min = new Date().toISOString().slice(0, 10);
loadTours();
