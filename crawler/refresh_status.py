#!/usr/bin/env python3
"""Conservatively flag stale or date-expired verified records for human re-check.

For the verified feed, stale or expired listings are held for human review. For the editorial Major Radar, an exact past deadline is marked closed pending an organiser re-check.
"""
from __future__ import annotations
import json, re
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT=Path(__file__).resolve().parents[1]
VERIFIED=ROOT/"data/discovered/verified.json"
MAJOR=ROOT/"data/major-opportunities.json"
ALERTS=ROOT/"data/discovered/status-alerts.json"
STATUS=ROOT/"data/discovered/crawler-status.json"
TODAY=datetime.now(ZoneInfo("Asia/Kolkata")).date()

def read(path,default):
    try: return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError: return default

def write(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

def parse_exact_date(value):
    if not value: return None
    text=str(value).strip()
    # Accept only unambiguous numeric dates; leave natural-language dates to reviewers.
    for fmt in ("%Y-%m-%d","%d-%m-%Y","%d/%m/%Y"):
        try: return datetime.strptime(text[:10],fmt).date()
        except ValueError: pass
    return None

def refresh_major_radar(today: date, ran: str) -> dict:
    """Flag entries whose explicit numeric deadline has passed."""
    data=read(MAJOR,{})
    if not isinstance(data,dict) or not isinstance(data.get("items"),list):
        raise SystemExit("major-opportunities.json must contain an items array")
    checked=expired=0
    for item in data["items"]:
        if not isinstance(item,dict):
            continue
        checked+=1
        deadline=parse_exact_date(item.get("deadline_date"))
        if deadline and deadline < today:
            if item.get("status") != "closed":
                item["previous_status"]=item.get("status")
                item["status"]="closed"
                item["status_reason"]="The published numeric deadline has passed. Confirm with the organiser whether the call closed or was extended before restoring it."
                item["status_updated_at"]=ran
            expired+=1
        elif item.get("status")=="closed" and str(item.get("status_reason","")).startswith("The published numeric deadline has passed"):
            item["needs_recheck"]=True
    data["deadline_check_at"]=ran
    data["deadline_check_timezone"]="Asia/Kolkata"
    data["deadline_check_summary"]={"checked":checked,"deadline_passed":expired}
    write(MAJOR,data)
    return {"checked":checked,"deadline_passed":expired}

def main():
    ran=datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00","Z")
    records=read(VERIFIED,[])
    if not isinstance(records,list): raise SystemExit("verified.json must contain an array")
    old_alerts=read(ALERTS,[])
    if not isinstance(old_alerts,list): old_alerts=[]
    old_alerts_by_id={str(a.get("record_id")):a for a in old_alerts if isinstance(a,dict)}
    active_alerts={}
    checked=flagged=0
    for row in records:
        if not isinstance(row,dict) or row.get("status")!="verified":
            continue
        app_status=str(row.get("application_status","")).lower()
        if app_status not in ("open","upcoming","review_required"):
            continue
        checked+=1
        deadline=parse_exact_date(row.get("closing_date") or row.get("application_deadline"))
        reason=None
        if deadline and deadline < TODAY:
            reason=f"The explicit deadline ({deadline.isoformat()}) has passed; confirm whether the organiser extended or closed the call."
        else:
            last=row.get("last_checked_at") or row.get("verified_at")
            try:
                checked_at=datetime.fromisoformat(str(last).replace("Z","+00:00"))
                if datetime.now(timezone.utc)-checked_at.astimezone(timezone.utc)>timedelta(days=14):
                    reason="The official source has not been human-rechecked in more than 14 days."
            except (ValueError,TypeError):
                reason="No parseable last_checked_at timestamp is recorded."
        if reason:
            if app_status!="review_required":
                row["previous_application_status"]=app_status
                row["application_status"]="review_required"
                row["review_required_at"]=ran
            row["review_required_reason"]=reason
            key=str(row.get("id") or row.get("source_url"))
            active_alerts[key]={
                "record_id":row.get("id"),"title":row.get("title"),
                "source_url":row.get("source_url"),"reason":reason,
                "flagged_at":row.get("review_required_at",ran),
                "application_status":"review_required",
            }
            flagged+=1
        elif app_status=="review_required":
            # Keep the hold until a human explicitly restores open/upcoming.
            key=str(row.get("id") or row.get("source_url"))
            active_alerts[key]=old_alerts_by_id.get(key,{
                "record_id":row.get("id"),"title":row.get("title"),
                "source_url":row.get("source_url"),
                "reason":row.get("review_required_reason") or "Human review is required.",
                "flagged_at":row.get("review_required_at",ran),
                "application_status":"review_required",
            })
    alerts=list(active_alerts.values())[-500:]
    major_summary=refresh_major_radar(TODAY,ran)
    write(VERIFIED,records)
    write(ALERTS,alerts)
    summary={"ran_at":ran,"checked_verified_records":checked,"newly_flagged_or_still_flagged":flagged,"active_alerts":len(alerts),"major_radar":major_summary,"note":"Expired or stale records are hidden from public results until a human re-verifies them."}
    status=read(STATUS,{})
    status=status if isinstance(status,dict) else {}
    status.update({"schema_version":1,"updated_at":ran,"status_refresh":summary,"status_alerts":alerts})
    write(STATUS,status)
    summary_file=__import__("os").environ.get("GITHUB_STEP_SUMMARY")
    if summary_file:
        with open(summary_file,"a",encoding="utf-8") as f:
            f.write("## Verified listing freshness check\n\n")
            f.write(f"- Verified records checked: **{checked}**\n- Flagged for human re-check: **{flagged}**\n- Major Radar checked: **{major_summary['checked']}** · numeric deadlines passed: **{major_summary['deadline_passed']}**\n- Active alerts: **{len(alerts)}**\n")
            f.write("\nA passed Major Radar deadline is marked closed pending an organiser re-check; no extension is assumed.\n")
    print(json.dumps(summary))
    return 0

if __name__=="__main__":
    raise SystemExit(main())
