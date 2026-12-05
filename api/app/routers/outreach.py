import csv
import io
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..compose import choose_role
from ..db import get_db
from ..models import Outreach, Startup, User
from ..repo import active_jobs, job_dict, profile_of, startup_dict
from ..schemas import OutreachIn, OutreachPatch
from ..scoring import score_startup

router = APIRouter(prefix="/api", tags=["outreach"])


def mark_sent(row: Outreach, now: datetime) -> None:
    if row.first_sent_at is None:
        row.first_sent_at = now
        row.next_followup_at = now + timedelta(days=4)


def mark_followup(row: Outreach, now: datetime) -> None:
    row.followup_count = (row.followup_count or 0) + 1
    row.next_followup_at = now + timedelta(days=5) if row.followup_count == 1 else None


def mark_replied(row: Outreach, now: datetime) -> None:
    row.reply_at = now
    row.next_followup_at = None


def due_state(value: datetime | None) -> str | None:
    if value is None:
        return None
    today = datetime.now(timezone.utc).date()
    due = value.date()
    if due < today:
        return "overdue"
    if due == today:
        return "due"
    return "scheduled"


def build_csv(rows: list[dict]) -> str:
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\r\n")
    writer.writerow(
        ["startup", "founder", "role", "score", "status", "first_sent", "followup_due", "notes"]
    )
    for row in rows:
        writer.writerow(
            [
                row["startup"],
                row["founder"],
                row["role"],
                row["score"],
                row["status"],
                row["first_sent"],
                row["followup_due"],
                row["notes"] or "",
            ]
        )
    return buffer.getvalue()


def _outreach_view(db: Session, user, rows: list[Outreach]) -> list[dict]:
    profile = profile_of(user)
    output = []
    for row in rows:
        startup = db.get(Startup, row.startup_id)
        if startup is None:
            continue
        jobs = active_jobs(db, startup.id)
        view = startup_dict(startup)
        role = choose_role(profile, view, [job_dict(j) for j in jobs])
        scored = score_startup(profile, view, [job_dict(j) for j in jobs])
        output.append(
            {
                "id": row.id,
                "startup_id": startup.id,
                "startup": startup.name,
                "founder": startup.founder_name,
                "role": role["title"] if role else "",
                "score": scored["score"],
                "status": row.status,
                "tone": row.tone,
                "subject": row.subject,
                "body": row.body,
                "first_sent": row.first_sent_at,
                "followup_due": row.next_followup_at,
                "followup_count": row.followup_count,
                "reply_at": row.reply_at,
                "notes": row.notes,
                "due_state": due_state(row.next_followup_at),
            }
        )
    return output


@router.post("/outreach")
def save_outreach(payload: OutreachIn, db: Session = Depends(get_db)):
    user = db.get(User, payload.user_id)
    if user is None:
        raise HTTPException(404, "Profile not found")
    startup = db.get(Startup, payload.startup_id)
    if startup is None:
        raise HTTPException(404, "Startup not found")

    row = db.scalar(
        select(Outreach).where(
            Outreach.user_id == payload.user_id,
            Outreach.startup_id == payload.startup_id,
        )
    )
    if row is None:
        row = Outreach(
            id=str(uuid4()), user_id=payload.user_id, startup_id=payload.startup_id
        )
        db.add(row)

    row.subject = payload.subject
    row.body = payload.body
    row.tone = payload.tone
    row.status = payload.status
    now = datetime.now(timezone.utc)
    if payload.status == "contacted":
        mark_sent(row, now)
    elif payload.status == "replied":
        mark_replied(row, now)

    db.commit()
    return {
        "id": row.id,
        "status": row.status,
        "first_sent_at": row.first_sent_at,
        "next_followup_at": row.next_followup_at,
        "followup_count": row.followup_count,
        "reply_at": row.reply_at,
    }


@router.patch("/outreach/{outreach_id}")
def update_outreach(
    outreach_id: str, payload: OutreachPatch, db: Session = Depends(get_db)
):
    row = db.get(Outreach, outreach_id)
    if row is None:
        raise HTTPException(404, "Outreach row not found")

    now = datetime.now(timezone.utc)
    if payload.status is not None:
        row.status = payload.status
        if payload.status == "contacted":
            mark_sent(row, now)
        elif payload.status == "replied":
            mark_replied(row, now)
    if payload.notes is not None:
        row.notes = payload.notes
    if payload.followup:
        mark_followup(row, now)

    db.commit()
    return {
        "id": row.id,
        "status": row.status,
        "first_sent_at": row.first_sent_at,
        "next_followup_at": row.next_followup_at,
        "followup_count": row.followup_count,
        "reply_at": row.reply_at,
        "notes": row.notes,
    }


@router.get("/users/{user_id}/outreach")
def list_outreach(user_id: str, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "Profile not found")
    rows = list(
        db.scalars(
            select(Outreach)
            .where(Outreach.user_id == user_id)
            .order_by(Outreach.updated_at.desc())
        )
    )
    return {"rows": _outreach_view(db, user, rows)}


@router.get("/users/{user_id}/outreach.csv")
def outreach_csv(user_id: str, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "Profile not found")
    rows = list(db.scalars(select(Outreach).where(Outreach.user_id == user_id)))
    view = _outreach_view(db, user, rows)
    body = build_csv(
        [
            {
                "startup": row["startup"],
                "founder": row["founder"],
                "role": row["role"],
                "score": row["score"],
                "status": row["status"],
                "first_sent": row["first_sent"].date().isoformat()
                if row["first_sent"]
                else "",
                "followup_due": row["followup_due"].date().isoformat()
                if row["followup_due"]
                else "",
                "notes": row["notes"],
            }
            for row in view
        ]
    )
    return Response(
        content=body,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="milo-outreach.csv"'},
    )
