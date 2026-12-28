(() => {
  const DATA_URL = "data/major-opportunities.json";
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[char]));
  const safeUrl = value => {
    const raw = String(value || "").trim();
    try {
      const url = new URL(raw);
      return url.protocol === "https:" ? url.href : "";
    } catch { return ""; }
  };
  const todayInIndia = () => new Intl.DateTimeFormat("en-CA", {
    timeZone:"Asia/Kolkata", year:"numeric", month:"2-digit", day:"2-digit"
  }).format(new Date());
  const formatDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return "";
    const [year, month, day] = value.split("-").map(Number);
    return new Intl.DateTimeFormat("en-IN", {day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})
      .format(new Date(Date.UTC(year, month - 1, day, 12)));
  };
  const dateDelta = date => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) return null;
    const today = todayInIndia();
    const start = new Date(today + "T00:00:00Z").getTime();
    const end = new Date(date + "T00:00:00Z").getTime();
    return Math.round((end - start) / 86400000);
  };
  const currentState = item => {
    const delta = dateDelta(item.deadline_date);
    if (delta !== null && delta < 0) return "closed";
    if (item.start_date && item.start_date > todayInIndia() && delta !== null) return "upcoming";
    if (item.status === "upcoming" && item.start_date && item.start_date <= todayInIndia() && (delta === null || delta >= 0)) return "open";
    return item.status || "unknown";
  };
  const stateLabel = state => ({
    open:"OPEN NOW", upcoming:"UPCOMING", closed:"DEADLINE PASSED"
  }[state] || "CHECK SOURCE");
  const countdown = (item, state) => {
    const delta = dateDelta(item.deadline_date);
    if (state === "closed") return {text:"CLOSED", className:"past"};
    if (delta === null) return {text:"DATE TBA", className:""};
    if (delta === 0) return {text:"DUE TODAY", className:"urgent"};
    if (delta === 1) return {text:"1 DAY LEFT", className:"urgent"};
    if (delta > 1 && delta <= 5) return {text:delta + " DAYS LEFT", className:"urgent"};
    if (delta > 5) return {text:delta + " DAYS LEFT", className:""};
    return {text:"CLOSED", className:"past"};
  };
  const isUnstop = item => item.source_quality === "unstop_listing";
  const badgeClass = item => isUnstop(item) ? "unstop_listing" : "official";

  const renderCard = (item, compact = false) => {
    const state = currentState(item);
    const remaining = countdown(item, state);
    const applyUrl = safeUrl(item.application_url);
    const sourceUrl = safeUrl(item.source_url);
    const organiserUrl = safeUrl(item.organiser_url);
    const secondaryUrl = safeUrl(item.secondary_url);
    const secondary = organiserUrl && organiserUrl !== applyUrl
      ? '<a class="major-secondary-link" href="' + escapeHtml(organiserUrl) + '" target="_blank" rel="noopener noreferrer">Organiser / guidelines ↗</a>'
      : secondaryUrl && secondaryUrl !== applyUrl
        ? '<a class="major-secondary-link" href="' + escapeHtml(secondaryUrl) + '" target="_blank" rel="noopener noreferrer">More source detail ↗</a>'
        : sourceUrl && sourceUrl !== applyUrl
          ? '<a class="major-secondary-link" href="' + escapeHtml(sourceUrl) + '" target="_blank" rel="noopener noreferrer">Source evidence ↗</a>'
          : "";
    const highlightTags = (item.highlights || []).slice(0, 4).map(tag => "<span>" + escapeHtml(tag) + "</span>").join("");
    const warning = isUnstop(item)
      ? '<div class="major-eligibility-warning"><b>!</b><span>Unstop is the listing platform, not necessarily the organiser. Recheck the current rules on the organiser page before applying.</span></div>'
      : "";
    const details = compact ? "" :
      '<details><summary>Key dates, source notes & fine print</summary>' +
      (item.milestones || []).map(milestone => '<p><strong>' + escapeHtml(formatDate(milestone.date) || milestone.date) + '</strong> — ' + escapeHtml(milestone.label) + '</p>').join("") +
      (item.notes ? '<p>' + escapeHtml(item.notes) + '</p>' : "") +
      '</details>';
    const eligibility = compact
      ? ""
      : '<div class="major-detail-grid"><div class="major-detail"><b>WHO CAN APPLY</b><p>' + escapeHtml(item.eligibility || "Check the source for eligibility.") + '</p></div><div class="major-detail"><b>MODE / LOCATION</b><p>' + escapeHtml(item.mode || "See the original listing.") + '</p></div></div>';
    const benefit = item.benefit
      ? '<div class="major-benefit"><b>VALUE / BENEFIT</b><p>' + escapeHtml(item.benefit) + '</p></div>' : "";
    const sourceType = isUnstop(item) ? "PLATFORM-LISTED" : "ORGANISER / GOVERNMENT";
    return '<article class="major-card ' + (compact ? 'is-compact' : '') + '" data-major-item="' + escapeHtml(item.id) + '">' +
      '<div class="major-card-top"><span class="major-source-badge ' + badgeClass(item) + '">' + escapeHtml(item.source_badge || stateLabel(state)) + '</span><span class="major-status ' + escapeHtml(state) + '">' + stateLabel(state) + '</span></div>' +
      '<div class="major-category">' + escapeHtml(item.category_label || item.category || "OPPORTUNITY") + '</div>' +
      '<h3>' + escapeHtml(item.title) + '</h3>' +
      '<p class="major-organization">' + escapeHtml(item.organization) + '</p>' +
      '<p class="major-description">' + escapeHtml(item.description) + '</p>' +
      '<div class="major-deadline"><span><small>' + (state === "upcoming" && item.start_date ? "APPLICATIONS OPEN" : "KEY DEADLINE") + '</small><strong>' + escapeHtml(item.deadline_label || (item.deadline_date ? formatDate(item.deadline_date) : "Date not announced")) + '</strong></span><b class="major-countdown ' + remaining.className + '">' + remaining.text + '</b></div>' +
      eligibility + benefit +
      '<div class="major-highlights">' + highlightTags + '</div>' +
      warning + details +
      '<div class="major-card-actions">' +
      (applyUrl ? '<a class="button button-primary" href="' + escapeHtml(applyUrl) + '" target="_blank" rel="noopener noreferrer">' + (isUnstop(item) ? 'View listing' : 'Open opportunity') + ' <span>↗</span></a>' : "") +
      secondary +
      '</div>' +
      '<div class="major-card-foot"><span class="source-type">' + sourceType + '</span><span>CHECKED ' + escapeHtml(formatDate(item.checked_at) || item.checked_at || "DATE NOT RECORDED") + '</span></div>' +
      '</article>';
  };

  const preview = document.querySelector("[data-major-preview]");
  const pageList = document.querySelector("[data-major-list]");
  const search = document.querySelector("[data-major-search]");
  const category = document.querySelector("[data-major-category]");
  const status = document.querySelector("[data-major-status]");
  const source = document.querySelector("[data-major-source]");
  const resultCount = document.querySelector("[data-major-results]");
  const totalNode = document.querySelector("[data-major-total]");
  const openNode = document.querySelector("[data-major-open]");
  const unstopNode = document.querySelector("[data-major-unstop]");
  if (!preview && !pageList) return;

  fetch(DATA_URL, {cache:"no-store"})
    .then(response => {
      if (!response.ok) throw new Error("Major opportunity data is unavailable");
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data.items)) throw new Error("Major opportunity data is not an array");
      const items = data.items.slice().sort((a,b) => Number(a.rank || 999) - Number(b.rank || 999));
      const stateFor = item => currentState(item);
      if (totalNode) totalNode.textContent = String(items.length).padStart(2,"0");
      if (openNode) openNode.textContent = String(items.filter(item => ["open","upcoming"].includes(stateFor(item))).length).padStart(2,"0");
      if (unstopNode) unstopNode.textContent = String(items.filter(isUnstop).length).padStart(2,"0");

      if (preview) {
        const featured = items.filter(item => ["open","upcoming"].includes(stateFor(item))).sort((a,b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || Number(a.rank || 999) - Number(b.rank || 999)).slice(0,3);
        preview.innerHTML = featured.length
          ? featured.map(item => renderCard(item, true)).join("")
          : '<div class="major-empty"><b>No current featured picks</b><p>Check the full radar for upcoming calls and source updates.</p></div>';
      }

      if (pageList) {
        const renderPage = () => {
          const query = String(search?.value || "").trim().toLowerCase();
          const selectedCategory = category?.value || "all";
          const selectedStatus = status?.value || "current";
          const selectedSource = source?.value || "all";
          const visible = items.filter(item => {
            const state = stateFor(item);
            const haystack = [item.title,item.organization,item.description,item.eligibility,item.benefit,item.mode,item.category_label,...(item.highlights||[])].join(" ").toLowerCase();
            const matchesQuery = !query || haystack.includes(query);
            const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
            const matchesStatus = selectedStatus === "all" || (selectedStatus === "current" ? ["open","upcoming"].includes(state) : state === selectedStatus);
            const matchesSource = selectedSource === "all" || item.source_quality === selectedSource;
            return matchesQuery && matchesCategory && matchesStatus && matchesSource;
          });
          if (resultCount) resultCount.textContent = String(visible.length).padStart(2,"0") + " PICKS";
          pageList.innerHTML = visible.length
            ? visible.map(item => renderCard(item,false)).join("")
            : '<div class="major-empty"><b>No matching opportunities</b><p>Change a filter or search a broader term. The radar keeps closed records out of the default Open + upcoming view.</p></div>';
        };
        if (search) search.addEventListener("input", renderPage);
        [category,status,source].forEach(control => control?.addEventListener("change",renderPage));
        renderPage();
      }
    })
    .catch(() => {
      if (preview) preview.innerHTML = '<div class="major-empty"><b>Opportunity radar unavailable</b><p>Refresh the page or visit the repository to inspect the curated source data.</p></div>';
      if (pageList) pageList.innerHTML = '<div class="major-empty"><b>Could not load the opportunity radar</b><p>Please refresh the page. If the problem continues, report it in the StudentBuilder repository.</p><a href="https://github.com/Ambkeshwargupta/Studentbuilder/tree/main/data" target="_blank" rel="noopener noreferrer">Open source data ↗</a></div>';
      if (resultCount) resultCount.textContent = "DATA OFFLINE";
    });

  document.addEventListener("keydown", event => {
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (event.key === "/" && !["input","textarea","select"].includes(tag) && !event.metaKey && !event.ctrlKey) {
      if (search) { event.preventDefault(); search.focus(); }
    }
  });
})();