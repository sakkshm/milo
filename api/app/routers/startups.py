from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..compose import draft_for, validate_draft
from ..db import get_db
from ..models import User
from ..repo import active_jobs, get_startup, job_dict, profile_of, startup_dict
from ..schemas import DraftValidateIn
from ..scoring import experience_levels, score_startup, stack_matches

router = APIRouter(prefix="/api", tags=["startups"])


def _context(db: Session, user_id: str, startup_id: str):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "Profile not found")
    startup = get_startup(db, startup_id)
    if startup is None:
        raise HTTPException(404, "Startup not found")
    jobs = active_jobs(db, startup_id)
    return user, startup, jobs


def _ranked_roles(profile: dict, startup: dict, jobs: list) -> list:
    levels = experience_levels(profile.get("experience"))
    skills = [str(s) for s in profile.get("skills") or []]

    def rank(job):
        in_title = any(skill.lower() in job.title.lower() for skill in skills)
        return (job.level not in levels, not in_title, job.title.lower())

    return sorted(jobs, key=rank)


@router.get("/startups/{startup_id}")
def dossier(startup_id: str, user_id: str, db: Session = Depends(get_db)):
    user, startup, jobs = _context(db, user_id, startup_id)
    profile = profile_of(user)
    startup_view = startup_dict(startup)
    job_views = [job_dict(j) for j in jobs]
    scored = score_startup(profile, startup_view, job_views)
    ranked = _ranked_roles(profile, startup_view, jobs)

    return {
        **startup_view,
        "score": scored["score"],
        "breakdown": scored["breakdown"],
        "reasons": scored["reasons"],
        "open_roles": scored["open_roles"],
        "stack_matches": stack_matches(profile, startup_view, job_views),
        "top_roles": [job_dict(j) for j in ranked[:5]],
        "jobs": [job_dict(j) for j in ranked[:20]],
        "email": {
            "pattern_guess": f"first@{startup.domain}",
            "mx_ok": startup.mx_ok,
            "mx_host": startup.mx_host,
            "mx_checked_at": startup.mx_checked_at,
            "published": startup.hiring_email_published,
            "test_mode": True,
            "note": "The founder address is not used in test mode. Send only to your own email.",
        },
    }


@router.get("/startups/{startup_id}/draft")
def draft(
    startup_id: str,
    user_id: str,
    tone: str = "direct",
    db: Session = Depends(get_db),
):
    if tone not in {"direct", "warm", "formal"}:
        raise HTTPException(422, "Unknown tone")
    user, startup, jobs = _context(db, user_id, startup_id)
    profile = profile_of(user)
    return draft_for(profile, startup_dict(startup), [job_dict(j) for j in jobs], tone)


@router.post("/drafts/validate")
def validate(payload: DraftValidateIn, db: Session = Depends(get_db)):
    user, startup, jobs = _context(db, payload.user_id, payload.startup_id)
    profile = profile_of(user)
    return validate_draft(
        profile, startup_dict(startup), [job_dict(j) for j in jobs], payload.body
    )
