from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Startup, User
from ..repo import active_jobs_by_startup, job_dict, profile_of, startup_dict
from ..schemas import ProfileIn
from ..scoring import score_startup

router = APIRouter(prefix="/api", tags=["profiles"])


@router.post("/profiles")
def save_profile(payload: ProfileIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None:
        user = User(id=str(uuid4()), email=payload.email)
        db.add(user)
    user.name = payload.name.strip()
    user.resume_text = payload.resume_text
    user.profile = payload.profile.model_dump()
    db.commit()
    return {"id": user.id}


@router.get("/profiles/{user_id}/matches")
def matches(
    user_id: str,
    city: str | None = None,
    sector: str | None = None,
    stage: str | None = None,
    workplace: str | None = None,
    sort: str = Query("score", pattern="^(score|roles|name)$"),
    q: str | None = None,
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "Profile not found")

    profile = profile_of(user)
    jobs_by_startup = active_jobs_by_startup(db)
    startups = db.scalars(select(Startup)).all()

    rows = []
    for startup in startups:
        jobs = jobs_by_startup.get(startup.id, [])
        if city and startup.city.lower() != city.lower():
            continue
        if sector and startup.sector.lower() != sector.lower():
            continue
        if stage and startup.stage.lower() != stage.lower():
            continue
        if workplace and not any(j.workplace == workplace for j in jobs):
            continue
        if q:
            haystack = " ".join(
                [startup.name, startup.founder_name, startup.sector, startup.city]
            ).lower()
            if q.lower() not in haystack:
                continue
        scored = score_startup(profile, startup_dict(startup), [job_dict(j) for j in jobs])
        rows.append(
            {
                "startup_id": startup.id,
                "name": startup.name,
                "founder_name": startup.founder_name,
                "founder_role": startup.founder_role,
                "city": startup.city,
                "sector": startup.sector,
                "stage": startup.stage,
                "score": scored["score"],
                "open_roles": scored["open_roles"],
                "reasons": scored["reasons"],
                "last_seen": startup.last_verified,
            }
        )

    if sort == "name":
        rows.sort(key=lambda r: r["name"].lower())
    elif sort == "roles":
        rows.sort(key=lambda r: (-r["open_roles"], -r["score"], r["name"].lower()))
    else:
        rows.sort(key=lambda r: (-r["score"], -r["open_roles"], r["name"].lower()))

    return {"count": len(rows), "matches": rows}
