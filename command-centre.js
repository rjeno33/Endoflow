// Endoflow Command Centre — visual prototype only.
// The figures below are illustrative and are NOT connected to the room trackers yet.

function updateClock() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString("en-GB", { hour12: false });
  document.getElementById("todayLabel").textContent = now.toLocaleDateString("en-GB", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric"
  }).toUpperCase();
}

updateClock();
setInterval(updateClock, 1000);

// Keep the prototype honest: the dashboard is intentionally static until
// the shared database/API is connected. This prevents demo figures looking live.
