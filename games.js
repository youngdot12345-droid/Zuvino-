const toast = document.getElementById("toast");
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

const connectionPill = document.querySelector(".online-pill");
function updateConnectionStatus() {
  if (!connectionPill) return;
  connectionPill.textContent = navigator.onLine ? "Online" : "Offline • Play available";
  connectionPill.setAttribute("aria-label", navigator.onLine ? "Internet connection available" : "Offline mode: games remain available");
}
window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);
updateConnectionStatus();

document.querySelectorAll("[data-game]").forEach(button => {
  button.addEventListener("click", () => {
    showToast(button.dataset.game + " is being prepared. Stay tuned!");
  });
});

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener("click", event => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});