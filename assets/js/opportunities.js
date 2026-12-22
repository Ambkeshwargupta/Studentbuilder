(() => {
  const list = document.querySelector("[data-opportunity-list]");
  if (!list) return;
  const search = document.querySelector("[data-opportunity-search]");
  const category = document.querySelector("[data-opportunity-category]");
  const count = document.querySelector("[data-opportunity-count]");
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
  const clean = value => value && String(value).trim() ? String(value).trim() : "";
  const safeUrl = value => {
    const candidate = clean(value);
    return /^https?:\/\//i.test(candidate) ? candidate : "";
  };
  const params = new URLSearchParams(window.location.search);
  if (search) search.value = params.get("q") || "";
  const requestedCategory = params.get("category");
  const supportedCategories = ["research", "leadership", "opensource", "events", "learning", "scholarships"];
  if (category && supportedCategories.includes(requestedCategory)) {
    category.value = requestedCategory;
  }
  let records = [];

  const render = () => {
    const query = clean(search?.value).toLowerCase();
    const selectedCategory = category?.value || "all";
    const visible = records.filter(item => {
      const text = [
        item.title, item.organization, item.description, item.eligibility, item.location,
        item.mode, item.stipend_or_benefit, item.category, item.programme_type
      ].map(clean).join(" ").toLowerCase();
      return (selectedCategory === "all" || item.category === selectedCategory) &&
        (!query || text.includes(query));
    });
    if (count) count.textContent = String(visible.length).padStart(2, "0") + " VERIFIED";
    if (!visible.length) {
      list.innerHTML = '<div class="opportunity-empty"><div class="empty-mark">∅</div><h2>No reviewed opportunities yet</h2><p>The discovery engine is collecting leads. Only listings checked by a human against an original organiser source appear here. Come back after the first review cycle.</p><a class="text-link text-link-dark" href="method.html">See the review standard ↗</a></div>';
      return;
    }
    list.innerHTML = "";
    visible.forEach(item => {
      const card = document.createElement("article");
      card.className = "opportunity-card";
      const status = clean(item.application_status || "unknown").toLowerCase();
      const statusLabel = status === "open" ? "APPLICATIONS OPEN" :
        status === "upcoming" ? "UPCOMING" : "STATUS NOT CONFIRMED";
      const deadline = clean(item.application_deadline);
      const tagValues = [item.academic_year ? "CYCLE " + item.academic_year : "", item.location, item.mode].filter(Boolean);
      const tags = tagValues.map(value => "<span>" + escapeHtml(value) + "</span>").join("");
      const details = [
        item.eligibility ? '<div class="opportunity-detail"><b>ELIGIBILITY</b><span>' + escapeHtml(item.eligibility) + '</span></div>' : "",
        item.stipend_or_benefit ? '<div class="opportunity-detail"><b>BENEFIT</b><span>' + escapeHtml(item.stipend_or_benefit) + '</span></div>' : "",
        deadline ? '<div class="opportunity-detail"><b>DEADLINE</b><span>' + escapeHtml(deadline) + '</span></div>' : ""
      ].filter(Boolean).join("");
      const apply = safeUrl(item.application_url);
      const source = safeUrl(item.source_url);
      card.innerHTML =
        '<div class="opportunity-card-head"><span class="opportunity-category">' +
        escapeHtml(String(item.category || "other").replace("-", " ").toUpperCase()) +
        '</span><span class="opportunity-status ' + escapeHtml(status) + '">' + escapeHtml(statusLabel) + '</span></div>' +
        '<h2>' + escapeHtml(item.title || "Untitled opportunity") + '</h2>' +
        '<p class="opportunity-org">' + escapeHtml(item.organization || "Organiser not specified") + '</p>' +
        '<p class="opportunity-description">' + escapeHtml(item.description || "Open the original source for programme details.") + '</p>' +
        '<div class="opportunity-tags">' + tags + '</div>' +
        '<div class="opportunity-details">' + (details || '<div class="opportunity-detail"><b>DETAILS</b><span>Check the original source for current terms.</span></div>') + '</div>' +
        '<div class="opportunity-actions">' +
        (apply ? '<a class="button button-ink" href="' + escapeHtml(apply) + '" target="_blank" rel="noopener noreferrer">Application page <span>↗</span></a>' : "") +
        (source ? '<a class="text-link text-link-dark" href="' + escapeHtml(source) + '" target="_blank" rel="noopener noreferrer">Evidence source ↗</a>' : "") +
        '<span class="checked-at">CHECKED ' + escapeHtml((item.last_checked_at || item.verified_at || "date not recorded").slice(0, 10)) + '</span></div>';
      list.appendChild(card);
    });
  };

  const verifiedFeed = new URL("https://raw.githubusercontent.com/Ambkeshwargupta/Studentbuilder/main/data/discovered/verified.json");
  verifiedFeed.searchParams.set("refresh", String(Date.now()));

  fetch(verifiedFeed.toString(), { cache: "no-store" })
    .then(response => {
      if (!response.ok) throw new Error("Verified index unavailable");
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error("Verified index has an invalid shape");
      records = data.filter(item =>
        item && item.status === "verified" &&
        ["open", "upcoming"].includes(String(item.application_status || "").toLowerCase()) &&
        /^https?:\/\//i.test(item.source_url || "")
      );
      render();
    })
    .catch(() => {
      if (count) count.textContent = "INDEX OFFLINE";
      list.innerHTML = '<div class="opportunity-empty"><div class="empty-mark">!</div><h2>Verified index unavailable</h2><p>The reviewed opportunity data could not be loaded. Please try again later or inspect the public repository.</p><a class="text-link text-link-dark" href="https://github.com/Ambkeshwargupta/Studentbuilder/tree/main/data/discovered">Open the data folder ↗</a></div>';
    });

  search?.addEventListener("input", render);
  category?.addEventListener("change", render);
  document.addEventListener("keydown", event => {
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (event.key === "/" && !["input", "textarea", "select"].includes(tag) && !event.metaKey && !event.ctrlKey) {
      event.preventDefault(); search?.focus();
    }
  });
})();
