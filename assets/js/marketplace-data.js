(() => {
  const STORAGE_KEY = "studentbuilder:saved-opportunities:v1";
  const INDIA_TZ = "Asia/Kolkata";

  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
  const clean = value => value == null ? "" : String(value).trim();
  const safeUrl = value => {
    try {
      const url = new URL(clean(value));
      return ["https:","http:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  };
  const todayInIndia = () => new Intl.DateTimeFormat("en-CA", {
    timeZone: INDIA_TZ, year:"numeric", month:"2-digit", day:"2-digit"
  }).format(new Date());
  const formatDate = value => {
    const match = clean(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return clean(value);
    const [,y,m,d] = match;
    return new Intl.DateTimeFormat("en-IN", {
      day:"numeric", month:"short", year:"numeric", timeZone:"UTC"
    }).format(new Date(Date.UTC(Number(y), Number(m)-1, Number(d), 12)));
  };
  const dayDelta = value => {
    const match = clean(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const today = todayInIndia();
    return Math.round((Date.parse(value + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
  };
  const categoryAliases = {
    "corporate-challenges":"competitions",
    "corporate_challenges":"competitions",
    "student-benefits":"learning",
    "student_benefits":"learning",
    "open-source":"opensource",
    "student-leadership":"leadership"
  };
  const normalizeCategory = value => {
    const raw = clean(value).toLowerCase().replace(/\s+/g,"-");
    return categoryAliases[raw] || raw || "other";
  };
  const labelFor = value => clean(value).replace(/[-_]/g," ").replace(/\b\w/g, c => c.toUpperCase());
  const normalizeMode = value => {
    const raw = clean(value).toLowerCase();
    if (!raw) return "unspecified";
    if ((/online|remote|virtual/.test(raw) && /in-person|onsite|on-site|offline|on campus/.test(raw)) || /hybrid/.test(raw)) return "hybrid";
    if (/remote|online|virtual/.test(raw)) return "remote";
    if (/on-site|onsite|on campus|in-person|campus-based|offline/.test(raw)) return "onsite";
    return "unspecified";
  };
  const normalizeGeography = (item, locationText) => {
    const raw = (clean(item.country_scope) + " " + clean(locationText) + " " + (item.eligibility_countries || []).join(" ")).toLowerCase();
    if (/international|global|worldwide|all countries/.test(raw)) return "international";
    if (/india|indian|all-india|india-wide/.test(raw)) return "india";
    return "unspecified";
  };
  const currentStatus = item => {
    const deadline = item.deadline_date || item.application_deadline || item.application_deadline_date;
    const delta = dayDelta(deadline);
    if (delta !== null && delta < 0) return "closed";
    const original = clean(item.application_status || item.status).toLowerCase();
    if (original === "closed" || original === "expired") return "closed";
    if (original === "upcoming") return "upcoming";
    if (original === "open") return "open";
    return "unknown";
  };
  const safeId = item => clean(item.id || item.record_id || item.source_url || item.application_url || item.title);
  const normalizeVerified = item => {
    const id = safeId(item);
    const locationText = clean(item.location || item.mode || (item.country_scope === "international" ? "International" : ""));
    const deadline = clean(item.application_deadline || item.application_deadline_date || item.deadline_date);
    return {
      ...item,
      id,
      logoUrl:safeUrl(item.logo_url || item.organization_logo_url || item.logo),
      key:"verified:" + id,
      origin:"verified",
      sourceKind:"verified",
      sourceBadge:"Human-checked",
      sourceLabel:clean(item.source_label || item.source_name || "Original organiser source"),
      category:normalizeCategory(item.category),
      status:currentStatus(item),
      modeText:clean(item.mode || item.location),
      locationText,
      mode:normalizeMode(item.mode || item.location),
      geography:normalizeGeography(item, locationText),
      deadlineDate:deadline,
      deadlineLabel:formatDate(deadline) || clean(item.deadline_label) || "Not announced",
      checkedAt:clean(item.last_checked_at || item.verified_at || item.checked_at),
      applicationUrl:safeUrl(item.application_url),
      sourceUrl:safeUrl(item.source_url),
      organiserUrl:safeUrl(item.organiser_url),
      benefitText:clean(item.stipend_or_benefit || item.benefit || item.rewards),
      eligibilityText:clean(item.eligibility || item.eligibility_summary),
      descriptionText:clean(item.description || item.summary),
      responsibilitiesList:Array.isArray(item.responsibilities) ? item.responsibilities : [],
      milestoneList:Array.isArray(item.milestones) ? item.milestones : [],
      typeText:clean(item.programme_type || item.opportunity_type || item.type || item.category),
      searchText:[item.title,item.organization,item.description,item.eligibility,item.location,item.mode,item.category,item.programme_type,...(item.student_levels||[]),...(item.branches||[])].map(clean).join(" ").toLowerCase()
    };
  };
  const normalizeEditorial = item => {
    const id = safeId(item);
    const locationText = clean(item.mode || item.location || (item.country_scope === "international" ? "Global" : ""));
    const deadline = clean(item.deadline_date);
    const sourceKind = item.source_quality === "unstop_listing" ? "platform" : "official";
    const record = {
      ...item,
      id,
      logoUrl:safeUrl(item.logo_url || item.organization_logo_url || item.logo),
      key:"major:" + id,
      origin:"editorial",
      sourceKind,
      sourceBadge:sourceKind === "platform" ? "Platform listing" : "Official source",
      sourceLabel:clean(item.source_label || item.source_badge || (sourceKind === "platform" ? "Third-party platform listing" : "Official programme source")),
      category:normalizeCategory(item.category),
      status:currentStatus(item),
      modeText:locationText,
      locationText,
      mode:normalizeMode(locationText),
      geography:normalizeGeography(item, locationText),
      deadlineDate:deadline,
      deadlineLabel:clean(item.deadline_label) || formatDate(deadline) || "Not announced",
      checkedAt:clean(item.checked_at || item.last_checked_at),
      applicationUrl:safeUrl(item.application_url),
      sourceUrl:safeUrl(item.source_url),
      organiserUrl:safeUrl(item.organiser_url),
      benefitText:clean(item.benefit || item.stipend_or_benefit),
      eligibilityText:clean(item.eligibility),
      descriptionText:clean(item.description),
      responsibilitiesList:Array.isArray(item.responsibilities) ? item.responsibilities : [],
      milestoneList:Array.isArray(item.milestones) ? item.milestones : [],
      typeText:clean(item.programme_type || item.opportunity_type || item.category),
      searchText:[item.title,item.organization,item.description,item.eligibility,item.benefit,item.mode,item.category,item.category_label,...(item.highlights||[])].map(clean).join(" ").toLowerCase()
    };
    return record;
  };
  const recordUrlKey = record => {
    const url = record.sourceUrl || record.applicationUrl;
    return url ? url.toLowerCase().replace(/\/$/,"").split("#")[0] : record.key;
  };
  async function fetchJson(url) {
    const response = await fetch(url, {cache:"no-store", headers:{"Accept":"application/json"}});
    if (!response.ok) throw new Error(url + " returned " + response.status);
    return response.json();
  }
  async function loadRecords() {
    const [verifiedResult, editorialResult] = await Promise.allSettled([
      fetchJson("/api/opportunities"),
      fetchJson("data/major-opportunities.json")
    ]);
    const errors = [];
    let verifiedRaw = [];
    let editorialRaw = [];
    if (verifiedResult.status === "fulfilled") {
      if (!Array.isArray(verifiedResult.value)) errors.push("The public index returned an unexpected format.");
      else verifiedRaw = verifiedResult.value;
    } else errors.push("The human-checked public index could not be reached.");
    if (editorialResult.status === "fulfilled") {
      if (!Array.isArray(editorialResult.value.items)) errors.push("The curated radar returned an unexpected format.");
      else editorialRaw = editorialResult.value.items;
    } else errors.push("The curated opportunity radar could not be reached.");
    if (verifiedResult.status === "rejected" && editorialResult.status === "rejected") {
      throw new Error("Both opportunity sources are temporarily unavailable.");
    }
    const map = new Map();
    verifiedRaw
      .filter(item => item && item.status === "verified" && ["open","upcoming"].includes(clean(item.application_status).toLowerCase()) && safeUrl(item.source_url))
      .map(normalizeVerified)
      .forEach(record => map.set(recordUrlKey(record), record));
    editorialRaw.filter(Boolean).map(normalizeEditorial).forEach(record => {
      const key = recordUrlKey(record);
      const existing = map.get(key);
      if (!existing || existing.origin !== "verified") map.set(key, record);
    });
    const records = [...map.values()];
    return {records, errors, verifiedCount:verifiedRaw.length, editorialCount:editorialRaw.length};
  }
  function readSaved() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return new Set(Array.isArray(parsed) ? parsed.filter(v => typeof v === "string") : []);
    } catch { return new Set(); }
  }
  function writeSaved(saved) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...saved])); } catch { /* Storage can be disabled in private browsing. */ }
    document.querySelectorAll("[data-saved-count]").forEach(node => node.textContent = String(saved.size));
  }
  const isSaved = key => readSaved().has(key);
  document.querySelectorAll("[data-saved-count]").forEach(node => { node.textContent = String(readSaved().size); });
  const toggleSaved = key => {
    const saved = readSaved();
    if (saved.has(key)) saved.delete(key); else saved.add(key);
    writeSaved(saved);
    return saved.has(key);
  };
  const monogram = value => {
    const words = clean(value).split(/\s+/).filter(Boolean);
    return (words.length > 1 ? words.slice(0,2).map(w => w[0]).join("") : clean(value).slice(0,2)).toUpperCase() || "SB";
  };
  const statusLabel = value => ({open:"Open now",upcoming:"Upcoming",closed:"Closed"}[value] || "Status not confirmed");
  const sourceClass = value => ({verified:"verified",official:"official",platform:"platform"}[value] || "unknown");
  function renderCard(record, options = {}) {
    const compact = Boolean(options.compact);
    const saved = isSaved(record.key);
    const detailHref = "opportunity.html?id=" + encodeURIComponent(record.key);
    const sourceBadge = record.sourceBadge || "Source-linked";
    const status = record.status || "unknown";
    const deadline = record.deadlineLabel || "Not announced";
    const location = record.locationText || "Location not stated";
    const benefit = record.benefitText || "Not stated";
    const eligibility = record.eligibilityText || "Check source";
    const orgMark = record.logoUrl
      ? '<img src="' + escapeHtml(record.logoUrl) + '" alt="" width="42" height="42" loading="lazy" decoding="async">'
      : escapeHtml(monogram(record.organization || record.title));
    const tags = [
      record.category ? labelFor(record.category) : "",
      record.geography === "international" ? "International" : record.geography === "india" ? "India eligible" : "",
      Array.isArray(record.highlights) ? record.highlights.slice(0,2).join(" · ") : ""
    ].filter(Boolean).slice(0,3);
    return `
      <article class="sb-listing-card ${compact ? "is-compact" : ""}">
        <div class="sb-listing-top">
          <div class="sb-org-mark" aria-hidden="true">${orgMark}</div>
          <div class="sb-listing-heading">
            <div class="sb-badge-row"><span class="sb-source-badge ${sourceClass(record.sourceKind)}">${escapeHtml(sourceBadge)}</span><span class="sb-status-badge ${escapeHtml(status)}">${escapeHtml(statusLabel(status))}</span></div>
            <h3><a href="${escapeHtml(detailHref)}">${escapeHtml(record.title || "Untitled opportunity")}</a></h3>
            <p class="sb-listing-org">${escapeHtml(record.organization || "Organisation not stated")}</p>
          </div>
          <button type="button" class="sb-save-button ${saved ? "is-saved" : ""}" data-save-opportunity="${escapeHtml(record.key)}" aria-pressed="${String(saved)}" aria-label="${saved ? "Remove saved opportunity" : "Save opportunity"}">${saved ? "♥" : "♡"}<span>${saved ? "Saved" : "Save"}</span></button>
        </div>
        <p class="sb-listing-description">${escapeHtml(record.descriptionText || "Open the source for the current programme details.")}</p>
        <div class="sb-listing-facts">
          <div><span>DEADLINE</span><b>${escapeHtml(deadline)}</b></div>
          <div><span>LOCATION / MODE</span><b>${escapeHtml(location)}</b></div>
          <div><span>BENEFIT / REWARD</span><b>${escapeHtml(benefit)}</b></div>
          <div><span>ELIGIBILITY</span><b>${escapeHtml(eligibility)}</b></div>
        </div>
        <div class="sb-listing-bottom">
          <div class="sb-listing-tags">${tags.map(tag => "<span>" + escapeHtml(tag) + "</span>").join("")}</div>
          <div class="sb-listing-links">
            <a class="sb-link-button" href="${escapeHtml(detailHref)}">View details <span>↗</span></a>
            ${record.applicationUrl && status !== "closed" ? '<a class="sb-primary-button sb-card-apply" href="' + escapeHtml(record.applicationUrl) + '" target="_blank" rel="noopener noreferrer">Apply / view <span>↗</span></a>' : ""}
            ${record.sourceUrl ? '<a class="sb-source-link" href="' + escapeHtml(record.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Source ↗</a>' : ""}
          </div>
        </div>
        <div class="sb-listing-foot"><span>${escapeHtml(record.sourceLabel || sourceBadge)}</span><span>${record.checkedAt ? "SOURCE CHECKED " + escapeHtml(formatDate(record.checkedAt)) : "CHECK DATE NOT RECORDED"}</span></div>
      </article>`;
  }
  window.StudentBuilder = {
    STORAGE_KEY, escapeHtml, clean, safeUrl, formatDate, dayDelta, todayInIndia,
    normalizeCategory, labelFor, normalizeMode, normalizeGeography, loadRecords,
    readSaved, writeSaved, isSaved, toggleSaved, monogram, statusLabel,
    sourceClass, renderCard
  };
})();