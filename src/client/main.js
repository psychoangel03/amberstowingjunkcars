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

const translations = {
  en: {
    headline: 'Need to sell your <em>junk car?</em>',
    hero: 'Ambers Towing helps owners with junk-car inquiries and related towing assistance. Tell us about your car and we’ll follow up to discuss next steps. <strong>Se Habla Espanol</strong>',
    reviewEyebrow: "Customer reviews", reviewTitle: 'Your experience, <em>in your words.</em>',
    reviewIntro: "Have you worked with Ambers Towing on a junk-car inquiry? Share an honest review to help neighbors know what to expect.",
    reviewFormTitle: "Write a review", nameLabel: "Your name", ratingLabel: "Your rating", reviewLabel: "Your review", reviewSubmit: "Submit review",
    chooseStars: "Choose stars", shareExperience: "Share your experience"
  },
  es: {
    headline: '¿Necesitas vender tu <em>auto chatarra?</em>',
    hero: 'Ambers Towing ayuda a propietarios con consultas sobre autos chatarra y asistencia de remolque relacionada. Cuéntanos sobre tu auto y te contactaremos para hablar de los siguientes pasos. <strong>Se Habla Espanol</strong>',
    reviewEyebrow: "Opiniones de clientes", reviewTitle: 'Tu experiencia, <em>con tus palabras.</em>',
    reviewIntro: "¿Contactaste a Ambers Towing por un auto chatarra? Comparte una opinión honesta para ayudar a nuestra comunidad.",
    reviewFormTitle: "Escribe una opinión", nameLabel: "Tu nombre", ratingLabel: "Tu calificación", reviewLabel: "Tu opinión", reviewSubmit: "Enviar opinión",
    chooseStars: "Elige estrellas", shareExperience: "Comparte tu experiencia"
  }
};

const applyLanguage = language => {
  const selected = language === "es" ? "es" : "en";
  document.documentElement.lang = selected;
  document.querySelectorAll("[data-i18n]").forEach(node => {
    const key = node.dataset.i18n;
    if (translations[selected][key]) node.innerHTML = translations[selected][key];
  });
  document.querySelectorAll("[data-language]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.language === selected)));
  const form = document.querySelector("#review-form");
  if (form) {
    form.elements.rating.options[0].textContent = translations[selected].chooseStars;
    form.elements.text.placeholder = translations[selected].shareExperience;
  }
  localStorage.setItem("ambers-language", selected);
};

document.querySelectorAll("[data-language]").forEach(button => button.addEventListener("click", () => applyLanguage(button.dataset.language)));
applyLanguage(localStorage.getItem("ambers-language") || "en");

const reviewList = document.querySelector("#review-list");
const reviewForm = document.querySelector("#review-form");
const renderReviews = reviews => {
  if (!reviewList) return;
  if (!reviews.length) {
    reviewList.innerHTML = `<p class="review-empty">${document.documentElement.lang === "es" ? "Todavía no hay opiniones. Sé la primera persona en compartir la tuya." : "No reviews yet. Be the first to share your experience."}</p>`;
    return;
  }
  reviewList.innerHTML = reviews.map(review => `<article class="review-card"><p class="review-stars" aria-label="${review.rating} out of 5 stars">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</p><h3>${escapeHtml(review.name)}</h3><p>${escapeHtml(review.text)}</p></article>`).join("");
};
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const loadReviews = async () => {
  try {
    const response = await fetch("/api/reviews");
    if (!response.ok) throw new Error("Could not load reviews");
    const data = await response.json();
    renderReviews(data.reviews || []);
  } catch {
    if (reviewList) reviewList.innerHTML = `<p class="review-empty">${document.documentElement.lang === "es" ? "No se pudieron cargar las opiniones. Inténtalo de nuevo más tarde." : "Reviews could not load. Please try again later."}</p>`;
  }
};
if (reviewForm) {
  reviewForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = reviewForm.querySelector('[type="submit"]');
    const status = reviewForm.querySelector(".form-status");
    const fields = new FormData(reviewForm);
    button.disabled = true;
    status.textContent = "";
    try {
      const response = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: fields.get("name"), rating: Number(fields.get("rating")), text: fields.get("text") }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not submit your review.");
      reviewForm.reset();
      status.textContent = document.documentElement.lang === "es" ? "¡Gracias! Tu opinión ya está publicada." : "Thanks! Your review has been published.";
      status.dataset.state = "success";
      await loadReviews();
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Could not submit your review.";
      status.dataset.state = "error";
    } finally {
      button.disabled = false;
    }
  });
}
loadReviews();

document.querySelector("[data-year]").textContent = String(new Date().getFullYear());

fetch("/api/health", { headers: { accept: "application/json" } }).catch(() => {
  for (const status of statusNodes) status.dataset.health = "offline";
});
