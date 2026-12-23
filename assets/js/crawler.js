(() => {
  const STATUS_URL = "https://raw.githubusercontent.com/Ambkeshwargupta/Studentbuilder/main/data/discovered/crawler-status.json";
  const $ = selector => document.querySelector(selector);
  const fmtDate = value => {
    if (!value) return "Not recorded";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("en-IN", {dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"});
  };
  const node = (tag, className, text) => {
    const el=document.createElement(tag);
    if(className) el.className=className;
    if(text!==undefined) el.textContent=String(text);
    return el;
  };
  const metric = (label,value,note) => {
    const card=node("article","metric-card");
    card.append(node("span","",label),node("b","",value ?? "—"),node("small","",note));
    return card;
  };
  function renderRuns(data) {
    const root=$("#pipeline-runs"); root.replaceChildren();
    const m=data.source_monitor||{}, d=data.discovery||{}, s=data.status_refresh||{};
    const runs=[];
    if(data.source_monitor) runs.push({kind:"SOURCE MONITOR",at:m.ran_at,title:"Public pages checked",detail:(m.healthy??0)+" healthy · "+(m.failed??0)+" failed",value:(m.changed??0)+" changed"});
    if(data.discovery) runs.push({kind:"DISCOVERY",at:d.ran_at,title:"Search and queue worker",detail:(d.queries_requested??0)+" queries · "+(d.ai_extractions??0)+" extractions",value:(d.new_review_leads??0)+" leads"});
    if(data.status_refresh) runs.push({kind:"FRESHNESS",at:s.ran_at,title:"Verified listing review",detail:(s.checked_verified_records??0)+" checked · "+(s.active_alerts??0)+" alerts",value:(s.newly_flagged_or_still_flagged??0)+" flagged"});
    if(!runs.length){root.append(node("p","loading-note","No completed runs have been recorded yet."));return;}
    runs.forEach(item=>{
      const row=node("div","run-row"), info=node("div","run-info");
      info.append(node("b","",item.title),node("small","",fmtDate(item.at)+" · "+item.detail));
      row.append(node("span","run-kind",item.kind),info,node("span","run-value",item.value)); root.append(row);
    });
  }
  function renderAlerts(data) {
    const root=$("#pipeline-alerts"); root.replaceChildren();
    const items=[];
    (data.alerts||[]).forEach(a=>items.push({label:"SOURCE MONITOR",title:a.type||"Source warning",detail:a.message}));
    (data.status_alerts||[]).forEach(a=>items.push({label:"LISTING FRESHNESS",title:a.title||"Listing requires review",detail:a.reason}));
    if(!items.length){root.append(node("p","alert-empty","No active alerts are recorded in the latest status snapshot. This does not guarantee full internet coverage."));return;}
    items.slice(0,12).forEach(item=>{
      const el=node("article","alert-item");
      el.append(node("span","alert-label",item.label),node("b","",item.title),node("p","",item.detail||"Review the latest workflow run."));
      root.append(el);
    });
  }
  function renderSources(data) {
    const root=$("#pipeline-sources"); root.replaceChildren();
    const rows=[...(data.source_monitor?.source_rows||[])];
    rows.sort((a,b)=>(a.status==="error"?-1:0)-(b.status==="error"?-1:0)||String(b.last_changed_at||"").localeCompare(String(a.last_changed_at||"")));
    $("#source-health-count").textContent=rows.length+" SOURCES";
    if(!rows.length){const tr=node("tr"),td=node("td","loading-note","No monitored source checks have been recorded yet.");td.colSpan=4;tr.append(td);root.append(tr);return;}
    rows.forEach(item=>{
      const tr=node("tr"),td=node("td");
      const status=item.status||"unknown";
      const statusLabel=status==="manual_check_only"?"manual check":status;
      const statusClass=status==="healthy"?"ok":status==="error"?"error":status==="manual_check_only"?"manual":"unknown";
      tr.append(node("td","",item.name||item.id),node("td","",item.authority||"—"),node("td","",fmtDate(item.last_checked_at)));
      td.append(node("span","health-badge "+statusClass,statusLabel));
      tr.append(td);root.append(tr);
    });
  }
  async function load() {
    const refresh=$("#pipeline-refresh");
    refresh.disabled=true; refresh.textContent="Checking…";
    try {
      const response=await fetch(STATUS_URL+"?t="+Date.now(),{cache:"no-store"});
      if(!response.ok) throw new Error("Status endpoint returned "+response.status);
      const data=await response.json();
      const monitor=data.source_monitor||{}, queue=data.queue||{}, discovery=data.discovery||{};
      const sources=monitor.configured_sources??data.source_summary?.configured??0;
      const healthy=monitor.healthy??data.source_summary?.healthy??0;
      const changed=monitor.changed??0, leads=discovery.pending_total??0;
      const alerts=(data.alerts||[]).length+(data.status_alerts||[]).length;
      const metrics=$("#pipeline-metrics");
      metrics.replaceChildren(
        metric("MONITORED SOURCES",sources,"Curated pages + verified listings"),
        metric("HEALTHY SOURCES",healthy,(monitor.failed??0)+" failed · "+(monitor.manual_check_only??data.source_summary?.manual_check_only??0)+" manual-check-only"),
        metric("PAGE CHANGES",changed,"Latest monitor run"),
        metric("OUTSTANDING QUEUE",queue.total??0,(queue.queued??0)+" ready · "+(queue.retry_wait??0)+" in backoff"),
        metric("HUMAN REVIEW LEADS",leads,"Awaiting human verification"),
        metric("STATUS ALERTS",alerts,"Source or listing attention required")
      );
      $("#pipeline-updated").textContent="Updated "+fmtDate(data.updated_at);
      renderRuns(data); renderAlerts(data); renderSources(data);
    } catch(error) {
      $("#pipeline-updated").textContent="Status unavailable";
      $("#pipeline-metrics").replaceChildren(metric("STATUS","Unavailable","The latest snapshot could not be loaded."));
      $("#pipeline-runs").replaceChildren(node("p","loading-note","Check GitHub Actions and the crawler-status.json file."));
      $("#pipeline-alerts").replaceChildren(node("p","alert-empty",error.message));
      $("#pipeline-sources").replaceChildren();
    } finally {
      refresh.disabled=false; refresh.textContent="Refresh status ↻";
    }
  }
  document.addEventListener("DOMContentLoaded",()=>{
    $("#pipeline-refresh")?.addEventListener("click",load);
    load();
  });
})();
