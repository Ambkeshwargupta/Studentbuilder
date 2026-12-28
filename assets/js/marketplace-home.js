(() => {
  const mount = document.querySelector("[data-home-featured]");
  if (!mount || !window.StudentBuilder) return;
  const SB = window.StudentBuilder;
  SB.loadRecords().then(data => {
    const current = data.records.filter(item => ["open","upcoming"].includes(item.status));
    const rank = item => item.status === "open" ? 0 : 1;
    current.sort((a,b) => rank(a)-rank(b) || (a.deadlineDate || "9999").localeCompare(b.deadlineDate || "9999") || Number(a.rank || 999)-Number(b.rank || 999));
    const count = document.querySelector("[data-home-live-count]");
    if (count) count.textContent = String(current.length).padStart(2,"0");
    mount.innerHTML = current.length
      ? current.slice(0,4).map(item => SB.renderCard(item,{compact:true})).join("")
      : '<div class="sb-empty-state"><h2>No current opportunities in the live index.</h2><p>Visit the curated radar for upcoming calls and source notes.</p><a class="sb-primary-button" href="major-opportunities.html">Open the Major Opportunity Radar ↗</a></div>';
    if (data.errors.length) {
      const note = document.createElement("p");
      note.className = "sb-home-source-note";
      note.textContent = "Some feeds are temporarily unavailable; this shortlist may be incomplete.";
      mount.appendChild(note);
    }
    mount.addEventListener("click", event => {
      const save = event.target.closest("[data-save-opportunity]");
      if (!save) return;
      SB.toggleSaved(save.dataset.saveOpportunity);
      const saved = SB.isSaved(save.dataset.saveOpportunity);
      save.classList.toggle("is-saved",saved);
      save.setAttribute("aria-pressed",String(saved));
      save.innerHTML = saved ? "♥<span>Saved</span>" : "♡<span>Save</span>";
    });
  }).catch(() => {
    mount.innerHTML = '<div class="sb-empty-state"><h2>Opportunity feed temporarily unavailable.</h2><p>Refresh to reconnect to the source-linked index.</p></div>';
  });
})();