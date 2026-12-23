#!/usr/bin/env python3
"""Monitor public opportunity sources and queue page changes for human review."""
from __future__ import annotations
import difflib, hashlib, html, json, os, re, sys, time
import urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any
from discover import normalize_url, robots_allowed

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "sources/monitor.json"
STATE = ROOT / "data/discovered/source-state.json"
QUEUE = ROOT / "data/discovered/queue.json"
LOG = ROOT / "data/discovered/monitor-log.json"
STATUS = ROOT / "data/discovered/crawler-status.json"
UA = "StudentBuilderBot/0.2 (+https://studentbuilder.vercel.app/method.html)"
MAX_BYTES = 2_000_000
MAX_TEXT = 18_000
SIGNALS = re.compile(r"\b(internship|interns?|fellowship|scholarship|research|apply|application|registration|deadline|last date|hackathon|competition|challenge|ambassador|student programme|student program|call for|inviting applications|opening|summer|winter|stipend|grant|bootcamp|campus expert|student builder)\b", re.I)

def now():
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")

def read(path, default):
    try: return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError: return default

def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

class TextParser(HTMLParser):
    DROP = {"script", "style", "noscript", "svg", "nav", "footer", "iframe"}
    def __init__(self):
        super().__init__(convert_charrefs=True); self.depth=0; self.parts=[]; self.title=[]; self.in_title=False
    def handle_starttag(self, tag, attrs):
        tag=tag.lower()
        if tag in self.DROP: self.depth += 1
        elif tag=="title": self.in_title=True
        elif tag in {"p","div","li","h1","h2","h3","section","article","br"} and not self.depth: self.parts.append("\n")
    def handle_endtag(self, tag):
        tag=tag.lower()
        if tag in self.DROP and self.depth: self.depth -= 1
        elif tag=="title": self.in_title=False
    def handle_data(self, data):
        if self.in_title: self.title.append(data)
        if not self.depth: self.parts.append(data)

def parse_page(raw):
    p=TextParser(); p.feed(raw.decode("utf-8","replace"))
    title=re.sub(r"\s+"," ",html.unescape(" ".join(p.title))).strip()[:220]
    text=re.sub(r"\s+"," ",html.unescape(" ".join(p.parts))).strip()[:MAX_TEXT]
    return title,text

def fetch(url, old):
    headers={"User-Agent":UA,"Accept":"text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8"}
    if old.get("etag"): headers["If-None-Match"]=old["etag"]
    if old.get("last_modified"): headers["If-Modified-Since"]=old["last_modified"]
    req=urllib.request.Request(url,headers=headers)
    try:
        with urllib.request.urlopen(req,timeout=18) as r:
            ctype=r.headers.get("Content-Type","").lower()
            if r.status>=400: raise RuntimeError(f"HTTP {r.status}")
            if "pdf" in ctype or url.lower().split("?",1)[0].endswith(".pdf"): raise RuntimeError("PDF skipped by lightweight monitor")
            title,text=parse_page(r.read(MAX_BYTES+1)[:MAX_BYTES])
            if not text: raise RuntimeError("No readable text")
            return title,text,{"etag":r.headers.get("ETag",""),"last_modified":r.headers.get("Last-Modified",""),"content_type":ctype},"checked"
    except urllib.error.HTTPError as e:
        if e.code==304: return "","",{"etag":old.get("etag",""),"last_modified":old.get("last_modified",""),"content_type":old.get("content_type","")},"not_modified"
        raise RuntimeError(f"HTTP {e.code}") from e

def delta_text(old, new):
    a=(old or "").splitlines() or [old or ""]
    b=(new or "").splitlines() or [new or ""]
    m=difflib.SequenceMatcher(a=a,b=b,autojunk=False)
    chunks=[]
    for tag,i1,i2,j1,j2 in m.get_opcodes():
        if tag in ("insert","replace"): chunks.extend(b[j1:j2])
    return (" ".join(chunks).strip() or new)[:2200]

def monitored_sources():
    sources=[x for x in read(SOURCES,[]) if isinstance(x,dict) and x.get("enabled",True)]
    verified=read(ROOT/"data/discovered/verified.json",[])
    seen={str(x.get("id")) for x in sources}
    for rec in verified if isinstance(verified,list) else []:
        url=normalize_url(str(rec.get("source_url") or "")); rid=str(rec.get("id") or "")
        if url and rid and "verified-"+rid not in seen:
            sources.append({"id":"verified-"+rid,"name":rec.get("title","Verified listing"),"organization":rec.get("organization"),"category":rec.get("category","other"),"authority":"verified_listing","url":url,"check_interval_hours":12})
            seen.add("verified-"+rid)
    return sources[:160]

def queue_change(queue, item):
    key="monitor:"+str(item["source_id"])
    for row in queue:
        if row.get("_queue_key")==key:
            attempts=int(row.get("attempts",0)); row.update(item); row.update({"_queue_key":key,"attempts":attempts,"status":"queued","next_retry_at":now(),"last_seen_at":now()})
            return False
    item.update({"_queue_key":key,"status":"queued","attempts":0,"first_seen_at":now(),"last_seen_at":now(),"next_retry_at":now()})
    queue.append(item); return True

def main():
    started=now(); state=read(STATE,{}); queue=read(QUEUE,[])
    verified_path=ROOT/"data/discovered/verified.json"
    alerts_path=ROOT/"data/discovered/status-alerts.json"
    verified=read(verified_path,[])
    old_alerts=read(alerts_path,[])
    if not isinstance(state,dict) or not isinstance(queue,list) or not isinstance(verified,list):
        raise SystemExit("Invalid monitor state, queue or verified JSON")
    old_alert_map={str(a.get("record_id")):a for a in old_alerts if isinstance(a,dict)}
    active_alerts={}
    for published in verified:
        if isinstance(published,dict) and str(published.get("application_status","")).lower()=="review_required":
            key=str(published.get("id") or published.get("source_url"))
            active_alerts[key]=old_alert_map.get(key,{
                "record_id":published.get("id"),"title":published.get("title"),
                "source_url":published.get("source_url"),
                "reason":published.get("review_required_reason") or "Human review is required.",
                "flagged_at":published.get("review_required_at"),"application_status":"review_required"
            })
    sources=monitored_sources(); checked=healthy=unchanged=changed=failed=queued=0
    errors=[]; rows=[]; previous_host=""
    for src in sources:
        url=normalize_url(str(src.get("url") or "")); sid=str(src.get("id") or "")
        if not url or not sid: continue
        old=state.get(sid,{})
        try:
            interval=max(4,min(int(src.get("check_interval_hours",12)),168))
            if old.get("last_checked_at"):
                last=datetime.fromisoformat(str(old["last_checked_at"]).replace("Z","+00:00"))
                if datetime.now(timezone.utc)-last < timedelta(hours=interval):
                    if old.get("status")=="error" and any(term in str(old.get("last_error","")).lower() for term in ("robots.txt","no readable text","pdf skipped")):
                        old["status"]="manual_check_only"
                        state[sid]=old
                    rows.append({"id":sid,"name":src.get("name",sid),"authority":src.get("authority","unknown"),"status":old.get("status","healthy"),"last_checked_at":old.get("last_checked_at"),"last_changed_at":old.get("last_changed_at"),"last_error":old.get("last_error")})
                    continue
            checked+=1
            host=urllib.parse.urlsplit(url).netloc.lower()
            if host==previous_host: time.sleep(0.7)
            previous_host=host
            if not robots_allowed(url):
                # Respect access policy. Keep the source visible as manual-check-only
                # instead of repeatedly treating a policy block as a transport outage.
                reason="robots.txt disallows crawling or its policy could not be confirmed; use the official page manually."
                old.update({"last_checked_at":started,"status":"manual_check_only","last_error":reason})
                state[sid]=old
                rows.append({"id":sid,"name":src.get("name",sid),"authority":src.get("authority","unknown"),"status":"manual_check_only","last_checked_at":started,"last_changed_at":old.get("last_changed_at"),"last_error":reason})
                continue
            title,text,headers,result=fetch(url,old)
            if result=="not_modified":
                old.update({"last_checked_at":started,"status":"healthy","last_error":None}); state[sid]=old; unchanged+=1
            else:
                # Keep only a hash and response metadata in the public repo, not copied page text.
                digest=hashlib.sha256(text.encode()).hexdigest()
                previous_hash=str(old.get("content_hash") or "")
                changed_now=bool(previous_hash and previous_hash!=digest)
                row={"source_id":sid,"name":src.get("name",sid),"organization":src.get("organization"),"category":src.get("category","other"),"authority":src.get("authority","unknown"),"url":url,"content_hash":digest,"etag":headers["etag"],"last_modified":headers["last_modified"],"content_type":headers["content_type"],"last_checked_at":started,"status":"healthy","last_error":None,"last_changed_at":old.get("last_changed_at")}
                if changed_now:
                    delta=text[:2200]; row["last_changed_at"]=started; changed+=1
                    verified_id=str(src.get("verified_record_id") or "")
                    if verified_id:
                        for published in verified:
                            if str(published.get("id") or "")==verified_id and published.get("status")=="verified" and str(published.get("application_status","")).lower() in ("open","upcoming"):
                                reason="The monitored publisher page changed. Re-check the exact current opportunity, application status and deadline before restoring it."
                                published["previous_application_status"]=published.get("application_status")
                                published["application_status"]="review_required"
                                published["review_required_at"]=started
                                published["review_required_reason"]=reason
                                active_alerts[verified_id]={"record_id":verified_id,"title":published.get("title"),"source_url":published.get("source_url"),"reason":reason,"flagged_at":started,"application_status":"review_required"}
                    if SIGNALS.search(delta) or SIGNALS.search(text[:3000]):
                        item={"url":url,"title":title or src.get("name","Source update"),"snippets":[delta],"published_at":None,"providers":["OfficialSourceMonitor"],"queries":[f"Changed page: {src.get('name',sid)}"],"query_category":src.get("category","other"),"force_recheck":True,"source_id":sid,"source_authority":src.get("authority","unknown"),"change_hash":digest,"previous_change_hash":old.get("content_hash"),"change_detected_at":started,"change_summary":delta[:800],"authority_note":"A change signal, not proof of an open opportunity. Verify original organiser page and every field."}
                        if queue_change(queue,item): queued+=1
                elif not previous_hash and src.get("seed_initial_scan", True):
                    # Baseline each official page once so current calls are not missed before the first page change.
                    item={"url":url,"title":title or src.get("name","Source baseline"),"snippets":[text[:2200]],"published_at":None,"providers":["OfficialSourceMonitorBaseline"],"queries":[f"Initial baseline scan: {src.get('name',sid)}"],"query_category":src.get("category","other"),"force_recheck":True,"initial_scan":True,"source_id":sid,"source_authority":src.get("authority","unknown"),"change_hash":digest,"previous_change_hash":None,"change_detected_at":started,"change_summary":"Initial baseline scan: extract only a specific active student opportunity explicitly described on this page.","authority_note":"Initial scan of a monitored source. This is a lead only; verify the exact programme cycle and organiser page."}
                    if queue_change(queue,item): queued+=1
                else: unchanged+=1
                state[sid]=row
            healthy+=1; cur=state[sid]
            rows.append({"id":sid,"name":src.get("name",sid),"authority":src.get("authority","unknown"),"status":cur.get("status","healthy"),"last_checked_at":cur.get("last_checked_at"),"last_changed_at":cur.get("last_changed_at")})
        except Exception as e:
            err=f"{sid}: {type(e).__name__}: {str(e)[:160]}"
            manual_only=any(term in str(e).lower() for term in ("no readable text","pdf source skipped","robots.txt"))
            status_value="manual_check_only" if manual_only else "error"
            if not manual_only:
                errors.append(err)
            old.update({"last_checked_at":started,"status":status_value,"last_error":err}); state[sid]=old
            rows.append({"id":sid,"name":src.get("name",sid),"authority":src.get("authority","unknown"),"status":status_value,"last_checked_at":started,"last_changed_at":old.get("last_changed_at"),"last_error":err})
    # Report current known source health, including pages not due in this six-hour window.
    healthy=sum(1 for item in rows if item.get("status")=="healthy")
    failed=sum(1 for item in rows if item.get("status")=="error")
    manual_only=sum(1 for item in rows if item.get("status")=="manual_check_only")
    counts={"total":len(queue),"queued":sum(x.get("status")=="queued" for x in queue),"retry_wait":sum(x.get("status")=="retry_wait" for x in queue),"manual_review":sum(x.get("status")=="manual_review" for x in queue)}
    summary={"ran_at":started,"configured_sources":len(sources),"checked":checked,"healthy":healthy,"manual_check_only":manual_only,"unchanged":unchanged,"changed":changed,"failed":failed,"new_queue_items":queued,"queue_total":len(queue),"errors":errors[:40],"source_rows":rows[:160]}
    history=read(LOG,[]); history=history if isinstance(history,list) else []; history.insert(0,summary)
    active_alerts=list(active_alerts.values())[-500:]
    write(STATE,state); write(QUEUE,queue); write(LOG,history[:45])
    write(verified_path,verified); write(alerts_path,active_alerts)
    status=read(STATUS,{}); status=status if isinstance(status,dict) else {}
    active_source_alerts=[
        {"type":"source_error","source_id":row.get("id"),"source_name":row.get("name"),
         "message":row.get("last_error") or f"Source check failed for {row.get('name', row.get('id'))}.",
         "last_checked_at":row.get("last_checked_at"),"at":started}
        for row in rows if row.get("status")=="error"
    ]
    status.update({"schema_version":1,"updated_at":started,"source_monitor":{"ran_at":started,"configured_sources":len(sources),"checked":checked,"healthy":healthy,"unchanged":unchanged,"changed":changed,"failed":failed,"manual_check_only":manual_only,"new_queue_items":queued,"source_rows":rows[:160]},"queue":counts,"source_summary":{"configured":len(sources),"checked":checked,"healthy":healthy,"changed":changed,"failed":failed,"manual_check_only":manual_only},"alerts":active_source_alerts[:40],"status_alerts":active_alerts})
    write(STATUS,status)
    summary_file=os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_file:
        with open(summary_file,"a",encoding="utf-8") as f:
            f.write("## StudentBuilder source monitoring\n\n")
            f.write(f"- Sources configured: **{len(sources)}**\n- Checked: **{checked}**\n- Healthy: **{healthy}** · manual-check-only: **{manual_only}** · unchanged: **{unchanged}** · changed: **{changed}**\n- Failed: **{failed}** · new queue entries: **{queued}**\n- Outstanding queue: **{len(queue)}**\n")
            if errors: f.write("\n### Source errors\n\n"+"\n".join("- "+x for x in errors[:20])+"\n")
            f.write("\nAll detections remain review leads; nothing is published automatically.\n")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"],"a",encoding="utf-8") as f: f.write(f"has_errors={'true' if failed else 'false'}\n")
    print(json.dumps({k:v for k,v in summary.items() if k!="source_rows"}))
    return 1 if checked and failed==checked else 0

if __name__=="__main__":
    sys.exit(main())
