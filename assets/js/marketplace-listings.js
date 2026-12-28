(() => {
  const $ = selector => document.querySelector(selector);
  const list = $("[data-opportunity-list]");
  if (!list || !window.StudentBuilder) return;
  const SB = window.StudentBuilder;
  const params = new URLSearchParams(location.search);
  const savedOnly = params.get("saved") === "1";
  const search = $("[data-opportunity-search]");
  const filters = {
    category:$("[data-filter-category]"),
    status:$("[data-filter-status]"),
    geography:$("[data-filter-geography]"),
    location:$("[data-filter-location]"),
    mode:$("[data-filter-mode]"),
    type:$("[data-filter-type]"),
    organisation:$("[data-filter-organisation]"),
    deadline:$("[data-filter-deadline]"),
    source:$("[data-filter-source]"),
    sort:$("[data-filter-sort]")
  };
  const count = $("[data-result-count]");
  const context = $("[data-result-context]");
  const total = $("[data-board-total]");
  const title = $("[data-board-title]");
  const intro = $("[data-board-intro]");
  const alert = $("[data-source-alert]");
  const pagination = $("[data-pagination]");
  const pageLabel = $("[data-page-label]");
  const prev = $("[data-page-prev]");
  const next = $("[data-page-next]");
  const leadershipTools = $("[data-leadership-tools]");
  const PAGE_SIZE = 8;
  let records = [];
  let currentPage = 1;
  let savedSet = SB.readSaved();

  const categoryParam = SB.normalizeCategory(params.get("category") || "all");
  const initialCategory = params.get("category") ? categoryParam : "all";
  if (search) search.value = params.get("q") || "";
  if (filters.category) filters.category.value = initialCategory;
  if (savedOnly && title) title.textContent = "Your saved opportunities";
  else if (initialCategory === "leadership" && title) {
    title.textContent = "Leadership opportunities";
    if (intro) intro.textContent = "Find campus ambassador, student chapter, community and university representative roles. Only source-linked current records appear in the results.";
    if (leadershipTools) leadershipTools.hidden = false;
  } else if (initialCategory !== "all" && title) {
    title.textContent = SB.labelFor(initialCategory) + " opportunities";
  }

  const categoryMatches = (record, value) => value === "all" || record.category === value;
  const typeMatches = (record, value) => {
    if (value === "all") return true;
    const text = (record.typeText + " " + record.title + " " + record.category + " " + record.searchText).toLowerCase();
    const patterns = {
      internship:/intern(ship)?/,
      research:/research|lab|fellowship/,
      ambassador:/ambassador|student chapter|community manager|campus mantri|university representative|leadership/,
      fellowship:/fellowship|fellow|research programme/,
      competition:/competition|challenge|hackathon|case study|pitchfest/,
      scholarship:/scholarship|grant|financial aid/,
      job:/job|engineer|employment|full.time/,
      developer:/developer|open.source|coding|community/
    };
    return (patterns[value] || new RegExp(value)).test(text);
  };
  const matchesSearch = (record, query) => {
    if (!query) return true;
    return (record.searchText + " " + record.sourceLabel + " " + record.deadlineLabel + " " + record.benefitText).toLowerCase().includes(query);
  };
  const matchesDeadline = (record, value) => {
    if (value === "all") return true;
    const delta = SB.dayDelta(record.deadlineDate);
    if (value === "unknown") return delta === null;
    const days = Number(value);
    return delta !== null && delta >= 0 && delta <= days;
  };
  const matchesStatus = (record, value) => {
    if (value === "all") return true;
    if (value === "current") return ["open","upcoming"].includes(record.status);
    return record.status === value;
  };
  const matchesSource = (record, value) => value === "all" || record.sourceKind === value;
  const sortRecords = (items, sort) => items.slice().sort((a,b) => {
    if (sort === "alphabetical") return (a.organization || "").localeCompare(b.organization || "");
    if (sort === "recent") return (b.checkedAt || "").localeCompare(a.checkedAt || "");
    if (sort === "recommended") {
      const statusRank = {open:0,upcoming:1,closed:2,unknown:3};
      const statusDiff = (statusRank[a.status] ?? 4) - (statusRank[b.status] ?? 4);
      if (statusDiff) return statusDiff;
      const rankDiff = Number(a.rank || 999) - Number(b.rank || 999);
      if (rankDiff) return rankDiff;
    }
    const da = a.deadlineDate || "9999-12-31";
    const db = b.deadlineDate || "9999-12-31";
    return da.localeCompare(db);
  });
  const syncUrl = () => {
    const url = new URL(location.href);
    ["category","q","saved"].forEach(key => url.searchParams.delete(key));
    const cat = filters.category?.value || "all";
    if (cat !== "all") url.searchParams.set("category", cat);
    if (search?.value.trim()) url.searchParams.set("q", search.value.trim());
    if (savedOnly) url.searchParams.set("saved","1");
    history.replaceState({}, "", url);
  };
  const updatePagination = totalItems => {
    const pages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    currentPage = Math.min(currentPage, pages);
    if (pagination) pagination.hidden = totalItems <= PAGE_SIZE;
    if (pageLabel) pageLabel.textContent = "Page " + currentPage + " of " + pages;
    if (prev) prev.disabled = currentPage <= 1;
    if (next) next.disabled = currentPage >= pages;
    return pages;
  };
  const emptyState = (hasFilters, hasSaved) => {
    if (hasSaved) return `
      <div class="sb-empty-state"><div class="sb-empty-icon">♡</div><h2>Your saved list starts here.</h2><p>Save a listing to keep it in your personal space. Saved opportunities are stored in this browser only; there is no account or cross-device sync.</p><div class="sb-empty-actions"><a class="sb-primary-button" href="opportunities.html">Browse opportunities ↗</a><a class="sb-link-button" href="major-opportunities.html">Open the curated radar</a></div></div>`;
    if (hasFilters && (filters.category?.value || "") !== "leadership") return `
      <div class="sb-empty-state"><div class="sb-empty-icon">⌕</div><h2>No opportunities match these filters.</h2><p>Try a broader search or remove one of the filters. The public board never fills gaps with sample or invented listings.</p><div class="sb-empty-actions"><button class="sb-primary-button" type="button" data-reset-inline>Clear filters</button><a class="sb-link-button" href="major-opportunities.html">Explore the full radar</a></div></div>`;
    if ((filters.category?.value || "") === "leadership") return `
      <div class="sb-empty-state"><div class="sb-empty-icon">↗</div><span class="sb-section-kicker">LEADERSHIP / LIVE LISTINGS</span><h2>No current leadership opening has passed the source check.</h2><p>We are not showing expired ambassador forms or unreviewed crawler leads as active opportunities. Use the role shortcuts above to search the wider index, or suggest an official programme source.</p><div class="sb-empty-actions"><a class="sb-primary-button" href="contribute.html">Suggest a leadership source ↗</a><a class="sb-link-button" href="opportunities.html">Browse every category</a></div></div>`;
    return `
      <div class="sb-empty-state"><div class="sb-empty-icon">01</div><h2>No current listings in this view.</h2><p>The public board is built from source-linked records. Check the Major Opportunity Radar for selected official calls and clearly labelled platform listings, or browse the publishers we monitor.</p><div class="sb-empty-actions"><a class="sb-primary-button" href="major-opportunities.html">Open Major Opportunity Radar ↗</a><a class="sb-link-button" href="explore.html">Browse source directory</a></div></div>`;
  };
  const render = () => {
    savedSet = SB.readSaved();
    const query = (search?.value || "").trim().toLowerCase();
    const category = filters.category?.value || "all";
    const status = filters.status?.value || "current";
    const geography = filters.geography?.value || "all";
    const location = (filters.location?.value || "").trim().toLowerCase();
    const mode = filters.mode?.value || "all";
    const type = filters.type?.value || "all";
    const organisation = (filters.organisation?.value || "").trim().toLowerCase();
    const deadline = filters.deadline?.value || "all";
    const source = filters.source?.value || "all";
    let visible = records.filter(record =>
      (!savedOnly || savedSet.has(record.key)) &&
      categoryMatches(record, category) &&
      matchesStatus(record, status) &&
      (geography === "all" || record.geography === geography) &&
      (!location || (record.locationText + " " + (record.eligibility_countries || []).join(" ")).toLowerCase().includes(location)) &&
      (mode === "all" || record.mode === mode) &&
      typeMatches(record, type) &&
      (!organisation || (record.organization || "").toLowerCase().includes(organisation)) &&
      matchesDeadline(record, deadline) &&
      matchesSource(record, source) &&
      matchesSearch(record, query)
    );
    visible = sortRecords(visible, filters.sort?.value || "deadline");
    const currentCount = records.filter(r => ["open","upcoming"].includes(r.status)).length;
    if (total) total.textContent = String(currentCount).padStart(2,"0");
    if (count) count.textContent = visible.length + (visible.length === 1 ? " opportunity" : " opportunities");
    if (context) context.textContent = savedOnly ? "Saved in this browser" : "Source-linked records · current status shown";
    const hasFilters = Boolean(query || category !== "all" || status !== "current" || geography !== "all" || location || mode !== "all" || type !== "all" || organisation || deadline !== "all" || source !== "all");
    if (!visible.length) {
      list.innerHTML = emptyState(hasFilters, savedOnly);
      updatePagination(0);
      return;
    }
    const pages = updatePagination(visible.length);
    const start = (currentPage - 1) * PAGE_SIZE;
    list.innerHTML = visible.slice(start, start + PAGE_SIZE).map(record => SB.renderCard(record)).join("");
  };
  const reset = () => {
    if (search) search.value = "";
    Object.entries(filters).forEach(([key, control]) => {
      if (!control) return;
      control.value = key === "status" ? "current" : key === "sort" ? "deadline" : (key === "organisation" || key === "location") ? "" : "all";
    });
    currentPage = 1;
    syncUrl();
    render();
  };
  Object.values(filters).forEach(control => {
    control?.addEventListener("change", () => { currentPage = 1; syncUrl(); render(); });
    control?.addEventListener("input", () => { if (control === search || control === filters.organisation || control === filters.location) { currentPage = 1; syncUrl(); render(); } });
  });
  search?.addEventListener("input", () => { currentPage = 1; syncUrl(); render(); });
  $("[data-board-search-form]")?.addEventListener("submit", event => { event.preventDefault(); currentPage = 1; render(); });
  $("[data-reset-filters]")?.addEventListener("click", reset);
  list.addEventListener("click", event => {
    const save = event.target.closest("[data-save-opportunity]");
    if (save) { SB.toggleSaved(save.dataset.saveOpportunity); render(); return; }
    if (event.target.closest("[data-reset-inline]")) reset();
  });
  prev?.addEventListener("click", () => { currentPage = Math.max(1,currentPage-1); render(); window.scrollTo({top:0,behavior:"smooth"}); });
  next?.addEventListener("click", () => { currentPage += 1; render(); window.scrollTo({top:0,behavior:"smooth"}); });
  leadershipTools?.addEventListener("click", event => {
    const button = event.target.closest("[data-role-query]");
    if (!button) return;
    search.value = button.dataset.roleQuery || "";
    currentPage = 1;
    syncUrl();
    render();
  });
  document.addEventListener("keydown", event => {
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (event.key === "/" && !["input","textarea","select"].includes(tag) && !event.metaKey && !event.ctrlKey) {
      event.preventDefault(); search?.focus();
    }
  });
  SB.loadRecords().then(data => {
    records = data.records;
    if (alert && data.errors.length) {
      alert.hidden = false;
      alert.textContent = "Some opportunity sources could not be reached. The results below may be incomplete. " + data.errors.join(" ");
    }
    render();
  }).catch(() => {
    if (count) count.textContent = "Index unavailable";
    list.innerHTML = '<div class="sb-empty-state"><div class="sb-empty-icon">!</div><h2>We could not load the opportunity index.</h2><p>Both source feeds are temporarily unavailable. Refresh the page or inspect the project status.</p><div class="sb-empty-actions"><button class="sb-primary-button" type="button" onclick="location.reload()">Try again</button><a class="sb-link-button" href="https://github.com/Ambkeshwargupta/Studentbuilder" target="_blank" rel="noopener noreferrer">Project status ↗</a></div></div>';
  });
})();