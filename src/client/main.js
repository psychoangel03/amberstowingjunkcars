const status = document.querySelector("[data-status]");

fetch("/api/health")
  .then(response => response.ok ? response.json() : Promise.reject(new Error(String(response.status))))
  .then(() => { status.textContent = "Backend connected"; status.dataset.state = "ok"; })
  .catch(() => { status.textContent = "Backend unavailable"; status.dataset.state = "error"; });
