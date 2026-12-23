(() => {
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = document.querySelector("[data-scroll-header]");
  const countNode = document.querySelector("[data-source-count]");
  const yearNode = document.querySelector("[data-current-year]");

  if (yearNode) yearNode.textContent = String(new Date().getFullYear());

  if (countNode) {
    fetch("data/discovered/crawler-status.json", { cache: "no-store" })
      .then(response => response.ok ? response.json() : Promise.reject(new Error("Status unavailable")))
      .then(data => {
        const count = data?.source_monitor?.configured_sources ?? data?.source_summary?.configured;
        if (Number.isFinite(Number(count)) && Number(count) > 0) countNode.textContent = String(count).padStart(2, "0");
      })
      .catch(() => { /* Keep the conservative static fallback when status is unavailable. */ });
  }

  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 14);
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  if (!reduced && "IntersectionObserver" in window) {
    document.documentElement.classList.add("has-motion");
    const targets = document.querySelectorAll("[data-reveal], .page-hero, .section, .closing-band, .directory-layout, .form-layout, .pipeline-content, .info-block");
    targets.forEach((node, index) => {
      if (!node.hasAttribute("data-reveal")) node.setAttribute("data-reveal", "");
      node.style.setProperty("--reveal-delay", (Math.min(index % 4, 3) * 65) + "ms");
    });
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    targets.forEach(node => observer.observe(node));
  }

  const tilt = document.querySelector("[data-tilt]");
  if (tilt && !reduced && window.matchMedia("(pointer:fine)").matches) {
    tilt.addEventListener("pointermove", event => {
      const rect = tilt.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      tilt.style.transform = "perspective(1100px) rotateY(" + (x * 2.2).toFixed(2) + "deg) rotateX(" + (-y * 2.2).toFixed(2) + "deg)";
    });
    tilt.addEventListener("pointerleave", () => { tilt.style.transform = ""; });
  }
})();