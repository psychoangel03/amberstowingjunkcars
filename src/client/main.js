const nav = document.querySelector("#site-nav");
const menuToggle = document.querySelector(".menu-toggle");
const statusNodes = document.querySelectorAll(".form-status");
let activeLanguage = localStorage.getItem("ambers-language") === "es" ? "es" : "en";
const menuLabel = (open, language = activeLanguage) => language === "es"
  ? (open ? 'Cerrar <span aria-hidden="true">×</span>' : 'Menú <span aria-hidden="true">☰</span>')
  : (open ? 'Close <span aria-hidden="true">×</span>' : 'Menu <span aria-hidden="true">☰</span>');

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    menuToggle.innerHTML = menuLabel(open);
  });

  nav.addEventListener("click", event => {
    if (!event.target.closest("a")) return;
    nav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.innerHTML = menuLabel(false);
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
      status.textContent = activeLanguage === "es"
        ? "Gracias por comunicarte. Ambers Towing te contactará al número de teléfono que compartiste."
        : "Thanks for reaching out. Ambers Towing will follow up using the phone number you shared.";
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
    headline: 'Need to Sell your junk car? We pay cash $200+ !',
    hero: 'Ambers Towing helps owners with junk-car inquiries and related towing assistance. Tell us about your car and we’ll follow up to discuss next steps. <strong>Se Habla Espanol</strong>',
    reviewEyebrow: "Customer reviews", reviewTitle: 'Your experience, <em>in your words.</em>',
    reviewIntro: "Have you worked with Ambers Towing on a junk-car inquiry? Share an honest review to help neighbors know what to expect.",
    reviewFormTitle: "Write a review", nameLabel: "Your name", ratingLabel: "Your rating", reviewLabel: "Your review", reviewPhotoLabel: "Add photos (optional)", reviewSubmit: "Submit review",
    chooseStars: "Choose stars", shareExperience: "Share your experience"
  },
  es: {
    headline: '¿Necesitas vender tu auto chatarra? ¡Pagamos en efectivo desde $200!',
    hero: 'Ambers Towing ayuda a propietarios con consultas sobre autos chatarra y asistencia de remolque relacionada. Cuéntanos sobre tu auto y te contactaremos para hablar de los siguientes pasos. <strong>Se Habla Espanol</strong>',
    reviewEyebrow: "Opiniones de clientes", reviewTitle: 'Tu experiencia, <em>con tus palabras.</em>',
    reviewIntro: "¿Contactaste a Ambers Towing por un auto chatarra? Comparte una opinión honesta para ayudar a nuestra comunidad.",
    reviewFormTitle: "Escribe una opinión", nameLabel: "Tu nombre", ratingLabel: "Tu calificación", reviewLabel: "Tu opinión", reviewPhotoLabel: "Añadir fotos (opcional)", reviewSubmit: "Enviar opinión",
    chooseStars: "Elige estrellas", shareExperience: "Comparte tu experiencia"
  }
};

const spanishCopy = {
  "Skip to content": "Saltar al contenido",
  "Junk car inquiries · Straight answers": "Consultas sobre autos chatarra · Respuestas claras",
  "Call:": "Llama:",
  "Owner: add phone number": "818-492-8685",
  "818-492-8685": "818-492-8685",
  "Add photos (optional)": "Añadir fotos (opcional)",
  "Choose photos from your files or gallery, or use your camera on a mobile device. Up to 3 images, 2 MB each.": "Elige fotos de tus archivos o galería, o usa la cámara en un dispositivo móvil. Hasta 3 imágenes, 2 MB cada una.",
  "Choose from files or gallery": "Elegir de archivos o galería",
  "Take a photo": "Tomar una foto",
  "Menu": "Menú",
  "Close": "Cerrar",
  "LOCAL": "LOCAL",
  "HELP": "AYUDA",
  "JUNK CAR INQUIRIES": "CONSULTAS SOBRE AUTOS CHATARRA",
  "Let’s talk about your": "Hablemos de tu",
  "California routes,": "Rutas de California,",
  "local conversations.": "atención local.",
  "Tell us where to": "Dinos cómo",
  "reach you.": "contactarte.",
  "Ready to ask about a junk car?": "¿Listo para consultar sobre un auto chatarra?",
  "Share your experience": "Comparte tu experiencia",
  "Choose stars": "Elige una calificación",
  "5 — Excellent": "5 — Excelente",
  "4 — Good": "4 — Buena",
  "3 — Okay": "3 — Regular",
  "2 — Poor": "2 — Mala",
  "1 — Very poor": "1 — Muy mala",
  "Your contact details will be used to follow up on your junk-car inquiry.": "Usaremos tus datos de contacto para dar seguimiento a tu consulta sobre el auto chatarra.",
  "Phone number": "Número de teléfono",
  "Name": "Nombre",
  "CALL": "LLAMAR",
  "SERVICE AREA": "ÁREA DE SERVICIO",
  "How it works": "Cómo funciona",
  "Service area": "Área de servicio",
  "Towing Help": "Ayuda de remolque",
  "Contact": "Contacto",
  "Junk car pickup inquiries": "Consultas para recoger autos chatarra",
  "Need to sell your": "¿Necesitas vender tu",
  "Sell Your Junk Car": "Vende tu auto chatarra",
  "Need to sell your junk car?": "¿Necesitas vender tu auto chatarra?",
  "Need to sell your ": "¿Necesitas vender tu ",
  "Towing Assistance": "Asistencia de remolque",
  "Contact Us": "Contáctanos",
  "Here when you need a hand.": "Estamos aquí cuando necesitas ayuda.",
  "Close <span aria-hidden=\"true\">×</span>": "Cerrar <span aria-hidden=\"true\">×</span>",
  "Menu <span aria-hidden=\"true\">☰</span>": "Menú <span aria-hidden=\"true\">☰</span>",
  "Share your name and number.": "Comparte tu nombre y teléfono.",
  "We’ll contact you about your inquiry.": "Te contactaremos sobre tu consulta.",
  "LOCAL<br>HELP": "AYUDA<br>LOCAL",
  "LOCAL<br>JUNK CAR<br>HELP": "AYUDA<br>LOCAL<br>AUTOS CHATARRA",
  "ASK US ABOUT<br>NEXT STEPS": "PREGÚNTANOS<br>LOS SIGUIENTES PASOS",
  "© ": "© ",
  "ONE STEP AT A TIME.": "PASO A PASO.",
  "JUNK CAR": "AUTO CHATARRA",
  "ASK US ABOUT": "PREGÚNTANOS SOBRE",
  "NEXT STEPS": "LOS SIGUIENTES PASOS",
  "junk car.": "auto chatarra.",
  "junk car?": "auto chatarra?",
  "Clear, simple, focused": "Claro, sencillo y enfocado",
  "We focus on inquiries from people looking to sell a junk car—not shopping for a vehicle.": "Nos enfocamos en consultas de personas que quieren vender un auto chatarra, no en buscar vehículos para comprar.",
  "01 / TELL US ABOUT IT": "01 / CUÉNTANOS",
  "Start with a quick inquiry.": "Comienza con una consulta breve.",
  "Leave your name and phone number. Ambers Towing will follow up to learn about your junk car and discuss possible next steps. Any price or pickup details can be discussed directly.": "Déjanos tu nombre y teléfono. Ambers Towing se comunicará contigo para conocer tu auto chatarra y conversar sobre los siguientes pasos. Los precios y detalles de recogida se pueden hablar directamente.",
  "Request a callback": "Solicita una llamada",
  "Solicitar una llamada": "Solicitar una llamada",
  "02 / RELATED TOWING HELP": "02 / ASISTENCIA DE REMOLQUE",
  "Towing assistance.": "Asistencia de remolque.",
  "Towing assistance is available for junk-car inquiries. Contact us with your name and number so we can discuss your situation and confirm what assistance may be available.": "Ofrecemos asistencia de remolque para consultas sobre autos chatarra. Déjanos tu nombre y teléfono para conversar sobre tu situación y confirmar qué ayuda podría estar disponible.",
  "Call about your junk car": "Llama por tu auto chatarra",
  "Ask about towing": "Consulta sobre remolque",
  "03 / LOCAL SERVICE": "03 / SERVICIO LOCAL",
  "Service across California.": "Servicio en California.",
  "We take junk-car inquiries from Los Angeles, San Fernando, Santa Barbara, and San Francisco. Contact us to discuss service for your location.": "Recibimos consultas sobre autos chatarra de Los Ángeles, San Fernando, Santa Bárbara y San Francisco. Contáctanos para conversar sobre el servicio en tu zona.",
  "Check your location": "Consulta sobre tu ubicación",
  "Our service area": "Nuestra área de servicio",
  "Junk-car inquiries welcome from Los Angeles to Santa Barbara, San Fernando, and San Francisco. Share where the vehicle is and we’ll follow up about next steps.": "Recibimos consultas sobre autos chatarra de Los Ángeles a Santa Bárbara, San Fernando y San Francisco. Dinos dónde está el vehículo y te contactaremos para hablar de los siguientes pasos.",
  "Ask about your location": "Consulta sobre tu ubicación",
  "Loading reviews…": "Cargando opiniones…",
  "Your name": "Tu nombre",
  "Your rating": "Tu calificación",
  "Your review": "Tu opinión",
  "A real person is the next step": "El siguiente paso es hablar con una persona",
  "Send your name and phone number for a junk-car inquiry. Ambers Towing will follow up to learn about the vehicle and discuss next steps. Submitting this form does not confirm a price or pickup.": "Envíanos tu nombre y teléfono para una consulta sobre un auto chatarra. Ambers Towing se comunicará contigo para conocer el vehículo y conversar sobre los siguientes pasos. Enviar este formulario no confirma un precio ni la recogida.",
  "Los Angeles · San Fernando · Santa Barbara · San Francisco": "Los Ángeles · San Fernando · Santa Bárbara · San Francisco",
  "Replace the phone placeholder with Ambers Towing’s confirmed business number before publishing.": "Antes de publicar, reemplaza el teléfono provisional con el número comercial confirmado de Ambers Towing.",
  "JUNK CAR INQUIRY": "CONSULTA SOBRE AUTO CHATARRA",
  "01 / 01": "01 / 01",
  "Let’s start with a call back.": "Empecemos con una llamada.",
  "Customer reviews": "Opiniones de clientes",
  "5 out of 5 stars": "5 de 5 estrellas",
  "No reviews yet. Be the first to share your experience.": "Aún no hay opiniones. Sé la primera persona en compartir tu experiencia.",
  "Reviews could not load. Please try again later.": "No se pudieron cargar las opiniones. Inténtalo más tarde.",
  "Thanks for reaching out. Ambers Towing will follow up using the phone number you shared.": "Gracias por comunicarte. Ambers Towing te contactará al número de teléfono que compartiste.",
  "Sending… ": "Enviando… ",
  "We couldn’t send that just now. Please try again.": "No pudimos enviarlo ahora. Inténtalo de nuevo.",
  "Thanks! Your review has been published.": "¡Gracias! Tu opinión se publicó.",
  "Could not submit your review.": "No se pudo enviar tu opinión.",
  "LOS ANGELES · SAN FERNANDO": "LOS ÁNGELES · SAN FERNANDO",
  "SANTA BARBARA · SAN FRANCISCO": "SANTA BÁRBARA · SAN FRANCISCO",
  "Blue-gray pickup truck loaded onto a flatbed trailer": "Camioneta azul grisácea sobre un remolque de plataforma",
  "Light-colored hatchback with visible rear bumper scuffs": "Auto compacto claro con raspones visibles en el parachoques trasero",
  "Black car with significant front-end damage": "Auto negro con daños importantes en la parte delantera",
  "Cash for junk cars banner": "Anuncio de compra de autos chatarra",
  "Customer vehicle loaded for towing": "Vehículo de cliente cargado para remolque",
  "Ambers Towing home": "Inicio de Ambers Towing",
  "Main navigation": "Navegación principal",
  "Language": "Idioma",
  "JUNK CAR PICKUP": "RECOGIDA DE AUTOS CHATARRA",
  "Submitting this form does not confirm a price or pickup.": "Enviar este formulario no confirma un precio ni la recogida."
};

const originalText = new WeakMap();
const originalAttributes = new WeakMap();
const applyLanguage = language => {
  const selected = language === "es" ? "es" : "en";
  activeLanguage = selected;
  document.documentElement.lang = selected;
  if (menuToggle) menuToggle.innerHTML = menuLabel(menuToggle.getAttribute("aria-expanded") === "true", selected);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
    const original = originalText.get(node);
    if (selected === "en" || node.parentElement.closest("script,style,[aria-hidden='true'],[data-language],[data-i18n]")) {
      node.nodeValue = original;
      continue;
    }
    const key = original.trim();
    const translated = spanishCopy[key] ?? spanishCopy[key.replace(/\s+/g, " ")];
    if (translated) {
      const leading = original.match(/^\s*/)?.[0] || "";
      const trailing = original.match(/\s*$/)?.[0] || "";
      node.nodeValue = leading + translated + trailing;
    } else {
      node.nodeValue = original.replace(/Junk car/gi, "auto chatarra").replace(/junk car/gi, "auto chatarra").replace(/Towing/gi, "Remolque").replace(/towing/gi, "remolque");
    }
  }
  document.title = selected === "es" ? "Ambers Towing — Consultas sobre autos chatarra" : "Ambers Towing — Junk Car Pickup Inquiries";
  document.querySelector('meta[name="description"]').content = selected === "es"
    ? "Ambers Towing recibe consultas para vender autos chatarra. Servicio en Los Ángeles, San Fernando, Santa Bárbara y San Francisco."
    : "Ambers Towing helps you inquire about selling your junk car. Serving Los Angeles, San Fernando, Santa Barbara, and San Francisco.";
  const translatedAttributes = { alt: spanishCopy, "aria-label": spanishCopy, placeholder: spanishCopy, title: spanishCopy };
  for (const [attribute, dictionary] of Object.entries(translatedAttributes)) {
    document.querySelectorAll(`[${attribute}]`).forEach(node => {
      const saved = originalAttributes.get(node) || {};
      if (!(attribute in saved)) saved[attribute] = node.getAttribute(attribute);
      originalAttributes.set(node, saved);
      const value = selected === "en" ? saved[attribute] : dictionary[saved[attribute]];
      if (value) node.setAttribute(attribute, value);
    });
  }
  document.querySelectorAll("[data-i18n]").forEach(node => {
    const key = node.dataset.i18n;
    if (translations[selected][key]) node.innerHTML = translations[selected][key];
  });
  document.querySelectorAll("[data-language]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.language === selected)));
  const photoHelp = document.querySelector("#review-photo-help");
  if (photoHelp) photoHelp.textContent = selected === "es"
    ? "Hasta 3 imágenes, 2 MB cada una. En móvil, elige archivos/galería o abre la cámara."
    : "Up to 3 images, 2 MB each. On mobile, choose files/gallery or open the camera.";
  const form = document.querySelector("#review-form");
  if (form) {
    form.elements.rating.options[0].textContent = translations[selected].chooseStars;
    form.elements.text.placeholder = translations[selected].shareExperience;
  }
  if (selected === "es") {
    document.querySelectorAll("[data-i18n-aria-label]").forEach(node => {
      const key = node.dataset.i18nAriaLabel;
      const label = node.getAttribute("aria-label");
      if (!node.dataset.englishAriaLabel) node.dataset.englishAriaLabel = label;
      node.setAttribute("aria-label", key === "mainNav" ? "Navegación principal" : key === "locationsLabel" ? "Ubicaciones de servicio: Los Ángeles, San Fernando, Santa Bárbara y San Francisco" : label);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(node => {
      if (!node.dataset.englishPlaceholder) node.dataset.englishPlaceholder = node.placeholder;
      node.placeholder = node.dataset.i18nPlaceholder === "namePlaceholder" ? "Nombre" : "Número de teléfono";
    });
  } else {
    document.querySelectorAll("[data-i18n-aria-label]").forEach(node => {
      if (node.dataset.englishAriaLabel) node.setAttribute("aria-label", node.dataset.englishAriaLabel);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(node => {
      if (node.dataset.englishPlaceholder) node.placeholder = node.dataset.englishPlaceholder;
    });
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
  reviewList.innerHTML = reviews.map(review => `<article class="review-card"><p class="review-stars" aria-label="${review.rating} ${document.documentElement.lang === "es" ? "de 5 estrellas" : "out of 5 stars"}">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</p><h3>${escapeHtml(review.name)}</h3><p>${escapeHtml(review.text)}</p>${review.photos?.length ? `<div class="review-card-photos">${review.photos.map(photo => `<img src="${photo.dataUrl}" alt="${document.documentElement.lang === "es" ? "Foto adjunta a la opinión" : "Photo attached to review"}" loading="lazy">`).join("")}</div>` : ""}</article>`).join("");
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
      const response = await fetch("/api/reviews", { method: "POST", body: (() => { const payload = new FormData(); payload.set("name", fields.get("name")); payload.set("rating", fields.get("rating")); payload.set("text", fields.get("text")); for (const photo of fields.getAll("photos")) if (photo.size) payload.append("photos", photo); return payload; })() });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not submit your review.");
      reviewForm.reset();
      status.textContent = document.documentElement.lang === "es" ? "¡Gracias! Tu opinión ya está publicada." : "Thanks! Your review has been published.";
      status.dataset.state = "success";
      await loadReviews();
    } catch (error) {
      status.textContent = error instanceof Error
        ? (activeLanguage === "es" ? "No se pudo enviar tu opinión. Inténtalo de nuevo." : error.message)
        : (activeLanguage === "es" ? "No se pudo enviar tu opinión." : "Could not submit your review.");
      status.dataset.state = "error";
    } finally {
      button.disabled = false;
    }
  });
}
loadReviews();

// Slowly cross-fade the homepage vehicle photos, starting with the white tow truck.
const heroSlides = [...document.querySelectorAll(".hero-slideshow .hero-slide")];
if (heroSlides.length > 1) {
  let activeSlide = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!reducedMotion.matches) {
    window.setInterval(() => {
      heroSlides[activeSlide].classList.remove("is-active");
      activeSlide = (activeSlide + 1) % heroSlides.length;
      heroSlides[activeSlide].classList.add("is-active");
    }, 6500);
  }
}

document.querySelector("[data-year]").textContent = String(new Date().getFullYear());

fetch("/api/health", { headers: { accept: "application/json" } }).catch(() => {
  for (const status of statusNodes) status.dataset.health = "offline";
});
