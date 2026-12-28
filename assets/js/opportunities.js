(() => {
  const list = document.querySelector("[data-opportunity-list]");
  if (!list) return;

  const search = document.querySelector("[data-opportunity-search]");
  const category = document.querySelector("[data-opportunity-category]");
  const applicationStatus = document.querySelector("[data-opportunity-status]");
  const scope = document.querySelector("[data-opportunity-scope]");
  const count = document.querySelector("[data-opportunity-count]");
  const savedCountNodes = [...document.querySelectorAll("[data-saved-count]")];
  const params = new URLSearchParams(window.location.search);
  const savedOnly = params.get("saved") === "1";
  const STORAGE_KEY = "studentbuilder:saved-opportunities:v1";

  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const clean = value => value && String(value).trim() ? String(value).trim() : "";
  const safeUrl = value => {
    const candidate = clean(value);
    try {
      const parsed = new URL(candidate);
      return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "";
    } catch { return ""; }
  };
  const readSaved = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return new Set(Array.isArray(parsed) ? parsed.filter(value => typeof value === "string") : []);
    } catch { return new Set(); }
  };
  let saved = readSaved();
  let records = [];

  const persistSaved = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...saved])); } catch { /* Private browsing may block storage. */ }
    savedCountNodes.forEach(node => { node.textContent = String(saved.size); });
  };
  const isInternational = item => {
    const countries = Array.isArray(item.eligibility_countries) ? item.eligibility_countries : [];
    return item.country_scope === "international" ||
      countries.some(country => !["india", "indian", "global", "worldwide", "all countries"].includes(String(country).toLowerCase()));
  };
  const labelFor = value => String(value || "other").replace(/[-_]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
  const monogramFor = item => {
    const raw = clean(item.organization || item.title);
    const words = raw.split(/\s+/).filter(Boolean);
    return (words.length > 1 ? words.slice(0, 2).map(word => word[0]).join("") : raw.slice(0, 2)).toUpperCase();
  };
  const dateValue = value => {
    const match = String(value || "").match(/\d{4}-\d{2}-\d{2}/);
    return match ? match[0] : "";
  };
  const formatDate = value => {
    const date = dateValue(value);
    if (!date) return clean(value);
    const [year, month, day] = date.split("-").map(Number);
    return new Intl.DateTimeFormat("en-IN", {day:"numeric", month:"short", year:"numeric", timeZone:"UTC"})
      .format(new Date(Date.UTC(year, month - 1, day, 12)));
  };

  if (search) search.value = params.get("q") || "";
  if (category && params.get("category")) category.value = params.get("category");

  const emptyState = (isSaved, hasFilters) => {
    if (isSaved) {
      return '<div class="opportunity-empty"><div class="empty-mark">♡</div><h2>No saved listings on this device.</h2><p>Save opportunities with the bookmark control on a listing. Saved items stay in this browser only; you do not need an account.</p><div class="empty-actions"><a href="opportunities.html">Browse the verified board</a><a class="secondary" href="major-opportunities.html">Explore major picks</a></div></div>';
    }
    if (hasFilters) {
      return '<div class="opportunity-empty"><div class="empty-mark">⌕</div><h2>No matches for these filters.</h2><p>Try a broader search, remove a filter or browse the editorial Major Opportunity Radar. It is clearly separated from the human-verified public board.</p><div class="empty-actions"><a href="opportunities.html">Clear filters</a><a class="secondary" href="major-opportunities.html">Open major radar ↗</a></div></div>';
    }
    return '<div class="opportunity-empty"><div class="empty-mark">01</div><h2>The verified board is being built carefully.</h2><p>There are no current human-verified listings in this feed yet. We keep AI discoveries out until a person has checked the current organiser page, eligibility and application status. Start with the curated radar or browse the publishers we monitor.</p><div class="empty-actions"><a href="major-opportunities.html">Explore active major picks ↗</a><a class="secondary" href="explore.html">Browse source directory ↗</a></div></div>';
  };

  const renderCard = item => {
    const id = clean(item.id || item.record_id || item.source_url || item.title);
    const isSaved = saved.has(id);
    const status = clean(item.application_status || "unknown").toLowerCase();
    const statusLabel = status === "open" ? "OPEN NOW" : status === "upcoming" ? "UPCOMING" : "CHECK SOURCE";
    const application = safeUrl(item.application_url);
    const source = safeUrl(item.source_url);
    const deadline = formatDate(item.application_deadline || item.application_deadline_date);
    const location = clean(item.location || item.mode || (item.country_scope === "international" ? "International" : ""));
    const level = Array.isArray(item.student_levels) ? item.student_levels.slice(0, 2).join(" · ") : clean(item.student_level);
    const benefit = clean(item.stipend_or_benefit || item.benefit);
    const checked = formatDate(item.last_checked_at || item.verified_at || item.checked_at);
    const tags = [
      item.academic_year ? "CYCLE " + item.academic_year : "",
      location,
      level,
      item.country_scope === "international" ? "INTERNATIONAL ELIGIBILITY" : ""
    ].filter(Boolean).slice(0, 4);
    const details = [
      deadline ? '<span class="opportunity-detail"><b>DEADLINE</b><span>' + escapeHtml(deadline) + '</span></span>' : "",
      benefit ? '<span class="opportunity-detail"><b>BENEFIT</b><span>' + escapeHtml(benefit) + '</span></span>' : "",
      item.eligibility ? '<span class="opportunity-detail"><b>ELIGIBILITY</b><span>' + escapeHtml(item.eligibility) + '</span></span>' : "",
      item.application_method ? '<span class="opportunity-detail"><b>APPLY VIA</b><span>' + escapeHtml(item.application_method) + '</span></span>' : ""
    ].filter(Boolean).join("");
    return '<article class="opportunity-card">' +
      '<div class="opportunity-card-mark" aria-hidden="true">' + escapeHtml(monogramFor(item)) + '</div>' +
      '<div class="opportunity-card-main">' +
        '<div class="opportunity-card-eyebrow"><span>' + escapeHtml(labelFor(item.category).toUpperCase()) + '</span><span class="opportunity-status ' + escapeHtml(status) + '">' + escapeHtml(statusLabel) + '</span></div>' +
        '<h2>' + escapeHtml(item.title || "Untitled opportunity") + '</h2>' +
        '<p class="opportunity-org">' + escapeHtml(item.organization || "Organiser not specified") + '</p>' +
        '<p class="opportunity-description">' + escapeHtml(item.description || "Read the original source for programme details.") + '</p>' +
        '<div class="opportunity-tags">' + tags.map(tag => '<span>' + escapeHtml(tag) + '</span>').join("") + '</div>' +
      '</div>' +
      '<div class="opportunity-details">' + (details || '<span class="opportunity-detail"><b>DETAILS</b><span>See the original source for current terms.</span></span>') + '</div>' +
      '<div class="opportunity-card-actions">' +
        (application ? '<a class="button button-ink" href="' + escapeHtml(application) + '" target="_blank" rel="noopener noreferrer">Apply / view <span>↗</span></a>' : "") +
        (source ? '<a class="text-link" href="' + escapeHtml(source) + '" target="_blank" rel="noopener noreferrer">Original source ↗</a>' : "") +
        '<button type="button" class="opportunity-save ' + (isSaved ? "is-saved" : "") + '" data-save-opportunity="' + escapeHtml(id) + '" aria-pressed="' + String(isSaved) + '">' + (isSaved ? "♥ Saved" : "♡ Save") + '</button>' +
        (checked ? '<span class="checked-at">CHECKED ' + escapeHtml(checked) + '</span>' : "") +
      '</div>' +
    '</article>';
  };

  const render = () => {
    const query = clean(search?.value).toLowerCase();
    const selectedCategory = category?.value || "all";
    const selectedStatus = applicationStatus?.value || "all";
    const selectedScope = scope?.value || "all";
    const filtered = records.filter(item => {
      const haystack = [
        item.title, item.organization, item.description, item.eligibility, item.location,
        item.mode, item.stipend_or_benefit, item.category, item.programme_type,
        item.country_scope, ...(item.eligibility_countries || []),
        ...(item.student_levels || []), ...(item.branches || [])
      ].map(clean).join(" ").toLowerCase();
      const status = String(item.application_status || "unknown").toLowerCase();
      const id = clean(item.id || item.record_id || item.source_url || item.title);
      return (!savedOnly || saved.has(id)) &&
        (selectedCategory === "all" || item.category === selectedCategory) &&
        (selectedStatus === "all" || status === selectedStatus) &&
        (selectedScope === "all" || (selectedScope === "international" ? isInternational(item) : !isInternational(item))) &&
        (!query || haystack.includes(query));
    }).sort((a,b) => {
      const da = dateValue(a.application_deadline || a.application_deadline_date);
      const db = dateValue(b.application_deadline || b.application_deadline_date);
      if (!da && !db) return String(a.title || "").localeCompare(String(b.title || ""));
      if (!da) return 1;
      if (!db) return -1;
      return da.localeCompare(db);
    });

    persistSaved();
    if (count) count.textContent = String(filtered.length).padStart(2, "0") + (savedOnly ? " SAVED" : " LISTINGS");
    const hasFilters = Boolean(query || selectedCategory !== "all" || selectedStatus !== "all" || selectedScope !== "all");
    list.innerHTML = filtered.length ? filtered.map(renderCard).join("") : emptyState(savedOnly, hasFilters);
  };

  list.addEventListener("click", event => {
    const button = event.target.closest("[data-save-opportunity]");
    if (!button) return;
    const id = button.getAttribute("data-save-opportunity");
    if (!id) return;
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    render();
  });

  fetch("/api/opportunities", {cache:"no-store"})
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
      list.innerHTML = '<div class="opportunity-empty"><div class="empty-mark">!</div><h2>The verified index is unavailable.</h2><p>We could not reach the public opportunity feed. Please refresh, or visit the curated Major Opportunity Radar while the verified index reconnects.</p><div class="empty-actions"><a href="major-opportunities.html">Open major radar ↗</a><a class="secondary" href="https://github.com/Ambkeshwargupta/Studentbuilder" target="_blank" rel="noopener noreferrer">View project status</a></div></div>';
    });

  search?.addEventListener("input", render);
  category?.addEventListener("change", render);
  applicationStatus?.addEventListener("change", render);
  scope?.addEventListener("change", render);
  document.addEventListener("keydown", event => {
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (event.key === "/" && !["input", "textarea", "select"].includes(tag) && !event.metaKey && !event.ctrlKey) {
      event.preventDefault(); search?.focus();
    }
  });
  persistSaved();
})();