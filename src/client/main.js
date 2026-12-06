const nav = document.querySelector("#site-nav");
const menuToggle = document.querySelector(".menu-toggle");
const statusNodes = document.querySelectorAll(".form-status");

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    menuToggle.innerHTML = open ? 'Close <span aria-hidden="true">×</span>' : 'Menu <span aria-hidden="true">☰</span>';
  });

  nav.addEventListener("click", event => {
    if (!event.target.closest("a")) return;
    nav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.innerHTML = 'Menu <span aria-hidden="true">☰</span>';
  });
}

const showError = (form, message) => {
  const status = form.querySelector(".form-status");
  status.textContent = message;
  status.dataset.state = "error";
};

for (const form of document.querySelectorAll(".inquiry-form")) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    const status = form.querySelector(".form-status");
    const fields = new FormData(form);
    const payload = {
      type: "sell_car",
      name: String(fields.get("name") || "").trim(),
      contact: String(fields.get("contact") || "").trim(),
      message: "Junk car callback request",
    };

    button.disabled = true;
    button.dataset.originalLabel = button.innerHTML;
    button.innerHTML = 'Sending… <span aria-hidden="true">↗</span>';
    status.textContent = "";
    delete status.dataset.state;

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "We couldn’t send that just now. Please try again.");
      form.reset();
      status.textContent = "Thanks for reaching out. Ambers Towing will follow up using the phone number you shared.";
      status.dataset.state = "success";
    } catch (error) {
      showError(form, error instanceof Error ? error.message : "We couldn’t send that just now. Please try again.");
    } finally {
      button.disabled = false;
      button.innerHTML = button.dataset.originalLabel;
    }
  });
}

const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  reveals.forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index % 3, 2) * 70}ms`;
    observer.observe(element);
  });
} else {
  reveals.forEach(element => element.classList.add("is-visible"));
}

document.querySelector("[data-year]").textContent = String(new Date().getFullYear());

fetch("/api/health", { headers: { accept: "application/json" } }).catch(() => {
  for (const status of statusNodes) status.dataset.health = "offline";
});
