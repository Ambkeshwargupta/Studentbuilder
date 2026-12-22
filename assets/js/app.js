(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const toast = (message) => {
    let node = $(".toast");
    if (!node) {
      node = document.createElement("div");
      node.className = "toast";
      node.setAttribute("role", "status");
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add("is-visible");
    window.clearTimeout(window.__sbToastTimer);
    window.__sbToastTimer = window.setTimeout(() => node.classList.remove("is-visible"), 3200);
  };

  const menuToggle = $("[data-menu-toggle]");
  const nav = $("[data-nav]");
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });
  }

  $$("[data-back-top]").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }));

  $$("[data-search-form]").forEach(form => {
    form.addEventListener("submit", event => {
      event.preventDefault();
      const input = $("input[type=search]", form);
      const query = input ? input.value.trim() : "";
      const target = new URL("opportunities.html", window.location.href);
      if (query) target.searchParams.set("q", query);
      window.location.href = target.toString();
    });
  });

  const list = $("[data-source-list]");
  if (list) {
    const search = $("[data-directory-search]");
    const count = $("[data-result-count]");
    const chipButtons = $$("[data-filter]");
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q") || "";
    let category = params.get("category") || "all";
    if (search) search.value = initialQuery;

    const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
    const escapeAttr = value => escapeHtml(value);

    const render = async () => {
      try {
        const response = await fetch("data/sources.json");
        if (!response.ok) throw new Error("Catalogue request failed");
        const sources = await response.json();
        const query = (search?.value || "").toLowerCase().trim();
        const filtered = sources.filter(item => {
          const haystack = [item.name, item.organization, item.description, item.category, ...(item.tags || [])].join(" ").toLowerCase();
          return (category === "all" || item.categoryKey === category) && (!query || haystack.includes(query));
        });
        list.innerHTML = "";
        if (count) count.textContent = String(filtered.length).padStart(2, "0") + " SOURCES";
        if (!filtered.length) {
          list.innerHTML = '<div class="empty-state"><div class="empty-mark">∅</div><h3>No matching sources yet</h3><p>Try a broader term or another category. Know a source we should add? Send it to the index team.</p><p style="margin-top:16px"><a class="text-link text-link-dark" href="contribute.html">Suggest a source ↗</a></p></div>';
          return;
        }
        filtered.forEach(item => {
          const card = document.createElement("article");
          card.className = "source-card";
          const tags = (item.tags || []).map(tag => "<span>" + escapeHtml(tag) + "</span>").join("");
          card.innerHTML =
            '<div class="source-card-top"><span class="source-type">' + escapeHtml(item.kindLabel) + '</span><span class="source-mark">' + escapeHtml(item.monogram) + '</span></div>' +
            '<h3>' + escapeHtml(item.name) + '</h3>' +
            '<p>' + escapeHtml(item.description) + '</p>' +
            '<div class="source-card-bottom"><div class="source-tags">' + tags + '</div><a class="source-open" href="' + escapeAttr(item.url) + '" target="_blank" rel="noopener noreferrer">Visit publisher <span>↗</span></a></div>';
          list.appendChild(card);
        });
      } catch (error) {
        list.innerHTML = '<div class="empty-state"><div class="empty-mark">!</div><h3>Catalogue unavailable</h3><p>The source directory could not be loaded. Refresh the page or report the issue in the GitHub repository.</p></div>';
        if (count) count.textContent = "SOURCE INDEX";
      }
    };

    const setCategory = value => {
      category = value;
      chipButtons.forEach(button => button.classList.toggle("is-active", button.dataset.filter === category));
      render();
    };
    chipButtons.forEach(button => button.addEventListener("click", () => setCategory(button.dataset.filter)));
    if (search) search.addEventListener("input", render);
    setCategory(category);
  }

  const submitForm = $("[data-source-form]");
  if (submitForm) {
    submitForm.addEventListener("submit", event => {
      event.preventDefault();
      const form = new FormData(submitForm);
      const name = String(form.get("source-name") || "").trim();
      const url = String(form.get("source-url") || "").trim();
      const category = String(form.get("source-category") || "Not specified");
      const note = String(form.get("source-note") || "").trim();
      if (!name || !url) { toast("Add a source name and its official URL first."); return; }
      let parsed;
      try { parsed = new URL(url); } catch { toast("Please enter a valid URL, including https://."); return; }
      if (!["http:", "https:"].includes(parsed.protocol)) { toast("Please use an http or https URL."); return; }
      const issueTitle = encodeURIComponent("Source suggestion: " + name);
      const issueBody = encodeURIComponent([
        "### Suggested source", "",
        "- Name: " + name,
        "- Official URL: " + parsed.href,
        "- Category: " + category, "",
        "### Why should StudentBuilder monitor it?", note || "Please review this source.", "",
        "I understand that a suggestion is not automatically a verified opportunity."
      ].join("\n"));
      window.open("https://github.com/Ambkeshwargupta/Studentbuilder/issues/new?title=" + issueTitle + "&body=" + issueBody, "_blank", "noopener");
      toast("Your source brief is ready in a GitHub issue. Review it and submit when ready.");
      submitForm.reset();
    });
  }

  document.addEventListener("keydown", event => {
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (event.key === "/" && !["input", "textarea", "select"].includes(tag) && !event.metaKey && !event.ctrlKey) {
      const search = $("[data-directory-search]") || $("input[type=search]");
      if (search) { event.preventDefault(); search.focus(); }
    }
    if (event.key === "Escape") {
      nav?.classList.remove("is-open");
      menuToggle?.setAttribute("aria-expanded", "false");
    }
  });
})();