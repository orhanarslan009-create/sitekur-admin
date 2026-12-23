(function () {
  const STORAGE_KEY = "sitekur_cfg_sitekur-admin";
  const MODE_KEY = "sitekur_mode_sitekur-admin";

  // Dark / Light visitor toggle
  const savedMode = localStorage.getItem(MODE_KEY);
  if (savedMode === "light" || savedMode === "dark") {
    document.documentElement.setAttribute("data-mode", savedMode);
  }
  const themeBtn = document.querySelector(".theme-btn");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-mode");
      const next = cur === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-mode", next);
      localStorage.setItem(MODE_KEY, next);
    });
  }

  // Mobile drawer menu
  const menuBtn = document.querySelector(".menu-btn");
  const navLinks = document.querySelector(".nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
  }

  // Lightbox photo gallery modal
  const modal = document.getElementById("lightboxModal");
  const modalImg = document.getElementById("lightboxImg");
  const closeBtn = document.getElementById("lightboxClose");
  document.querySelectorAll(".gallery-card img").forEach((img) => {
    img.addEventListener("click", () => {
      if (!modal || !modalImg) return;
      modalImg.src = img.src;
      modal.classList.add("open");
    });
  });
  function closeModal() { modal?.classList.remove("open"); }
  closeBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

  // Pricing monthly/yearly toggle
  const billingBtns = document.querySelectorAll("[data-billing]");
  billingBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-billing");
      billingBtns.forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll("[data-price-monthly]").forEach((el) => {
        const monthly = el.getAttribute("data-price-monthly") || "";
        const yearly = el.getAttribute("data-price-yearly") || monthly;
        el.textContent = mode === "yearly" ? yearly : monthly;
      });
    });
  });

  // FAQ accordion
  document.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      if (item) item.classList.toggle("open");
    });
  });

  // Live Contact & Newsletter forms
  const contactForm = document.getElementById("publicContactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = document.getElementById("contactStatus");
      if (status) {
        status.style.display = "block";
        status.className = "alert-box alert-ok";
        status.textContent = "Mesajınız alındı! En kısa sürede size dönüş yapacağız.";
      }
      contactForm.reset();
    });
  }
  const newsForm = document.getElementById("newsletterForm");
  if (newsForm) {
    newsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = document.getElementById("newsletterStatus");
      if (status) {
        status.style.display = "block";
        status.textContent = "Bültenimize başarıyla abone oldunuz!";
      }
      newsForm.reset();
    });
  }

  // Hydrate overrides written by Admin Panel
  function applyConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    if (cfg.accentHex && /^#[0-9A-Fa-f]{6}$/.test(cfg.accentHex)) {
      document.documentElement.style.setProperty("--accent", cfg.accentHex);
    }
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const path = el.getAttribute("data-bind");
      if (!path) return;
      const val = path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), cfg);
      if (typeof val === "string" && val.length > 0) {
        el.textContent = val;
      }
    });
    const domainBanner = document.getElementById("liveDomainBadge");
    if (domainBanner && cfg.customDomain) {
      domainBanner.textContent = cfg.customDomain;
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) applyConfig(JSON.parse(raw));
  } catch (_) {}
})();