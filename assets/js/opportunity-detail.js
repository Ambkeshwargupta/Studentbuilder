(() => {
  const $ = selector => document.querySelector(selector);
  const SB = window.StudentBuilder;
  if (!SB) return;
  const loading = $("[data-detail-loading]");
  const error = $("[data-detail-error]");
  const content = $("[data-detail-content]");
  const relatedSection = $("[data-related-section]");
  const relatedList = $("[data-related-list]");
  const params = new URLSearchParams(location.search);
  const id = params.get("id") || "";
  const setText = (selector, value) => { const node=$(selector); if(node) node.textContent=value; };
  const asList = value => Array.isArray(value) ? value : (typeof value === "string" && value.trim() ? [value] : []);
  const blockText = (selector, value) => {
    const node=$(selector); if(!node) return;
    node.textContent = value || "Not stated in the current source record.";
  };
  const fact = (label,value) => '<div class="sb-fact-row"><span>'+SB.escapeHtml(label)+'</span><b>'+SB.escapeHtml(value || "Not stated")+'</b></div>';
  const sourceLabel = record => record.sourceKind === "verified" ? "Human-checked listing" : record.sourceKind === "official" ? "Official programme source" : "Third-party platform listing";
  const render = record => {
    const status = record.status || "unknown";
    document.title = (record.title || "Opportunity") + " — StudentBuilder";
    setText("[data-detail-breadcrumb]",record.title || "Opportunity");
    setText("[data-detail-source-badge]",sourceLabel(record));
    setText("[data-detail-status]",SB.statusLabel(status));
    const logoNode=$("[data-detail-monogram]");
    if(logoNode) logoNode.innerHTML=record.logoUrl?'<img src="'+SB.escapeHtml(record.logoUrl)+'" alt="" width="54" height="54" loading="lazy" decoding="async">':SB.escapeHtml(SB.monogram(record.organization || record.title));
    setText("[data-detail-organisation]",record.organization || "Organisation not stated");
    setText("[data-detail-title]",record.title || "Opportunity details");
    setText("[data-detail-description]",record.descriptionText || "The current source record does not include a description. Open the source page for full programme details.");
    setText("[data-detail-organisation-about]",record.organization_about || record.organization_description || record.organiser_about || record.organiser_description || "An organisation profile was not included in this source record. Visit the linked organiser page for its official background and programme information.");
    const category = SB.labelFor(record.category);
    const meta = [category,record.locationText,record.geography==="international"?"International eligibility":record.geography==="india"?"India eligible":""].filter(Boolean);
    const metaNode=$("[data-detail-meta]");
    if(metaNode) metaNode.innerHTML=meta.map(v=>'<span>'+SB.escapeHtml(v)+'</span>').join("");
    const apply=$("[data-detail-apply]");
    if(apply) {
      if(record.applicationUrl && status!=="closed") {
        apply.href=record.applicationUrl;
        apply.hidden=false;
        apply.textContent=record.sourceKind==="platform"?"View platform listing ↗":"Continue to application ↗";
      } else if(record.sourceUrl) {
        apply.href=record.sourceUrl;
        apply.hidden=false;
        apply.textContent=status==="closed"?"View source / check for updates ↗":"Open source page ↗";
      } else apply.hidden=true;
    }
    const save=$("[data-detail-save]");
    if(save) {
      save.dataset.saveOpportunity=record.key;
      const updateSave=()=>{const saved=SB.isSaved(record.key);save.classList.toggle("is-saved",saved);save.setAttribute("aria-pressed",String(saved));save.textContent=saved?"♥ Saved":"♡ Save opportunity";};
      updateSave();
      save.addEventListener("click",()=>{SB.toggleSaved(record.key);updateSave();});
    }
    const responsibilities = asList(record.responsibilities || record.role_responsibilities || record.what_youll_do || record.responsibility);
    const responsibilitySection=$("[data-detail-responsibilities-section]");
    const responsibilityNode=$("[data-detail-responsibilities]");
    if(responsibilities.length && responsibilitySection && responsibilityNode) {
      responsibilitySection.hidden=false;
      responsibilityNode.innerHTML='<ul class="sb-detail-bullet-list">'+responsibilities.map(v=>'<li>'+SB.escapeHtml(v)+'</li>').join("")+'</ul>';
    }
    const eligibilityParts = [];
    if(record.eligibilityText) eligibilityParts.push('<p>'+SB.escapeHtml(record.eligibilityText)+'</p>');
    if(Array.isArray(record.student_levels) && record.student_levels.length) eligibilityParts.push('<p><b>Student levels:</b> '+SB.escapeHtml(record.student_levels.join(", "))+'</p>');
    if(Array.isArray(record.branches) && record.branches.length) eligibilityParts.push('<p><b>Eligible disciplines:</b> '+SB.escapeHtml(record.branches.join(", "))+'</p>');
    if(Array.isArray(record.eligibility_countries) && record.eligibility_countries.length) eligibilityParts.push('<p><b>Eligible countries:</b> '+SB.escapeHtml(record.eligibility_countries.join(", "))+'</p>');
    const eligibilityNode=$("[data-detail-eligibility]");
    if(eligibilityNode) eligibilityNode.innerHTML=eligibilityParts.length?eligibilityParts.join(""):'<p>Eligibility is not stated in the current source record. Confirm the requirements on the linked organiser or listing page.</p>';
    const benefitNode=$("[data-detail-benefits]");
    if(benefitNode) benefitNode.innerHTML=record.benefitText?'<p>'+SB.escapeHtml(record.benefitText)+'</p>':'<p>Compensation, stipend or rewards are not stated in the current source record.</p>';
    const timeline=$("[data-detail-timeline]");
    if(timeline) {
      const milestones=asList(record.milestoneList);
      if(milestones.length) timeline.innerHTML=milestones.map(m=>{
        const date=typeof m==="string"?"":(m.date||"");
        const label=typeof m==="string"?m:(m.label||"Important date");
        return '<div class="sb-timeline-item"><time>'+SB.escapeHtml(SB.formatDate(date)||"DATE NOT STATED")+'</time><p>'+SB.escapeHtml(label)+'</p></div>';
      }).join("");
      else timeline.innerHTML=record.deadlineDate?'<div class="sb-timeline-item"><time>'+SB.escapeHtml(SB.formatDate(record.deadlineDate))+'</time><p>Application deadline</p></div>':'<p>No dated milestones have been supplied in the current source record.</p>';
    }
    const applicationNode=$("[data-detail-application]");
    const process=asList(record.application_process || record.application_steps || record.application_method);
    if(applicationNode) applicationNode.innerHTML=process.length?'<ul class="sb-detail-bullet-list">'+process.map(v=>'<li>'+SB.escapeHtml(v)+'</li>').join("")+'</ul>':'<p>Open the linked application page and follow the organiser’s instructions. Confirm the current cycle, eligibility and closing date before submitting.</p>';
    const sourceNode=$("[data-detail-source]");
    if(sourceNode) {
      const links=[];
      if(record.sourceUrl) links.push('<a href="'+SB.escapeHtml(record.sourceUrl)+'" target="_blank" rel="noopener noreferrer">View original source ↗</a>');
      if(record.organiserUrl && record.organiserUrl!==record.sourceUrl) links.push('<a href="'+SB.escapeHtml(record.organiserUrl)+'" target="_blank" rel="noopener noreferrer">Visit organiser ↗</a>');
      const note=record.sourceKind==="platform"?"This opportunity was discovered on a third-party listing platform. The platform is not necessarily the organiser; recheck current terms with the organiser before applying.":record.sourceKind==="official"?"This record is linked to an official programme, institution or organiser source. It is not presented as a human-verified listing in the public index.":"This record passed the StudentBuilder human review process against its source page.";
      sourceNode.innerHTML='<p><b>'+SB.escapeHtml(record.sourceLabel || sourceLabel(record))+'</b></p><p>'+SB.escapeHtml(note)+'</p><p>'+SB.escapeHtml(record.checkedAt?"Source checked "+SB.formatDate(record.checkedAt):"Source check date not recorded")+'</p><div class="sb-detail-source-links">'+links.join("")+'</div>';
    }
    const facts=$("[data-detail-facts]");
    if(facts) facts.innerHTML=[
      fact("Application status",SB.statusLabel(status)),
      fact("Category",category),
      fact("Location / mode",record.locationText),
      fact("Deadline",record.deadlineLabel),
      fact("Benefit / reward",record.benefitText),
      fact("Source checked",SB.formatDate(record.checkedAt))
    ].join("");
    if(relatedSection && relatedList) {
      const related=window.__sbRecords.filter(item=>item.key!==record.key && item.category===record.category && ["open","upcoming"].includes(item.status)).slice(0,3);
      if(related.length) {
        relatedList.innerHTML=related.map(item=>SB.renderCard(item,{compact:true})).join("");
        relatedSection.hidden=false;
        relatedList.addEventListener("click",event=>{
          const button=event.target.closest("[data-save-opportunity]");
          if(!button) return;
          SB.toggleSaved(button.dataset.saveOpportunity);
          const saved=SB.isSaved(button.dataset.saveOpportunity);
          button.classList.toggle("is-saved",saved);
          button.setAttribute("aria-pressed",String(saved));
          button.innerHTML=saved?"♥<span>Saved</span>":"♡<span>Save</span>";
        });
      }
    }
    if(loading) loading.hidden=true;
    if(content) content.hidden=false;
  };
  SB.loadRecords().then(data=>{
    window.__sbRecords=data.records;
    const record=data.records.find(item=>item.key===id || item.id===id);
    if(!record) {
      if(loading) loading.hidden=true;
      if(error) { error.hidden=false;error.innerHTML='<h1>Opportunity not found</h1><p>This opportunity is no longer available in the current source records. It may have expired or been removed from the index.</p><a class="sb-primary-button" href="opportunities.html">Browse current opportunities ↗</a>'; }
      return;
    }
    render(record);
  }).catch(()=>{
    if(loading) loading.hidden=true;
    if(error) { error.hidden=false;error.innerHTML='<h1>Opportunity details unavailable</h1><p>We could not load the source records. Refresh the page or return to the marketplace.</p><a class="sb-primary-button" href="opportunities.html">Back to opportunities ↗</a>'; }
  });
})();