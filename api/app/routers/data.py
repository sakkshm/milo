from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Job, Startup

router = APIRouter(prefix="/api", tags=["data"])


@router.get("/data/status")
def data_status(db: Session = Depends(get_db)):
    startup_count = db.scalar(select(func.count()).select_from(Startup)) or 0
    active_jobs = (
        db.scalar(select(func.count()).select_from(Job).where(Job.is_active.is_(True)))
        or 0
    )

    per_provider = [
        {"provider": provider or "unknown", "active": count}
        for provider, count in db.execute(
            select(Job.provider, func.count())
            .where(Job.is_active.is_(True))
            .group_by(Job.provider)
            .order_by(func.count().desc())
        )
    ]

    counts = dict(
        db.execute(
            select(Job.startup_id, func.count())
            .where(Job.is_active.is_(True))
            .group_by(Job.startup_id)
        ).all()
    )

    boards = []
    mx_audit = []
    last_sync = None
    for startup in db.scalars(select(Startup).order_by(Startup.name)):
        boards.append(
            {
                "startup": startup.name,
                "provider": startup.board_type,
                "active_roles": counts.get(startup.id, 0),
                "last_verified": startup.last_verified,
                "status": startup.last_sync_status,
            }
        )
        mx_audit.append(
            {
                "domain": startup.domain,
                "mx_ok": startup.mx_ok,
                "mx_host": startup.mx_host,
                "published": startup.hiring_email_published,
                "checked_at": startup.mx_checked_at,
            }
        )
        if startup.last_verified and (last_sync is None or startup.last_verified > last_sync):
            last_sync = startup.last_verified

    return {
        "startups": startup_count,
        "active_jobs": active_jobs,
        "per_provider": per_provider,
        "boards": boards,
        "last_sync": last_sync,
        "mx_audit": mx_audit,
        "note": "MX and published inbox checks only. SMTP RCPT probing trialed 2026-12-07 against Google/Outlook hosts: both accept-then-filter (250 for a known-bogus address), so no per-address signal. See methodology.",
    }
