from sqlalchemy import select

from .models import Job, Startup, User


def get_user(db, user_id: str) -> User | None:
    return db.get(User, user_id)


def get_startup(db, startup_id: str) -> Startup | None:
    return db.get(Startup, startup_id)


def active_jobs(db, startup_id: str) -> list[Job]:
    return list(
        db.scalars(
            select(Job)
            .where(Job.startup_id == startup_id, Job.is_active.is_(True))
            .order_by(Job.first_seen.desc(), Job.title)
        )
    )


def active_jobs_by_startup(db) -> dict[str, list[Job]]:
    grouped: dict[str, list[Job]] = {}
    for job in db.scalars(
        select(Job).where(Job.is_active.is_(True)).order_by(Job.first_seen.desc())
    ):
        grouped.setdefault(job.startup_id, []).append(job)
    return grouped


def startup_dict(startup: Startup) -> dict:
    return {
        "id": startup.id,
        "name": startup.name,
        "domain": startup.domain,
        "city": startup.city,
        "sector": startup.sector,
        "stage": startup.stage,
        "careers_url": startup.careers_url,
        "founder_name": startup.founder_name,
        "founder_role": startup.founder_role,
        "founder_linkedin": startup.founder_linkedin,
        "founder_bio": startup.founder_bio,
        "why_picked": startup.why_picked,
        "tech": startup.tech or [],
        "hiring_email_published": startup.hiring_email_published,
        "mx_ok": startup.mx_ok,
        "mx_host": startup.mx_host,
        "mx_checked_at": startup.mx_checked_at,
        "last_verified": startup.last_verified,
        "last_sync_status": startup.last_sync_status,
    }


def job_dict(job: Job) -> dict:
    return {
        "id": job.id,
        "title": job.title,
        "location": job.location,
        "level": job.level,
        "workplace": job.workplace,
        "apply_url": job.apply_url,
        "posted_at": job.posted_at,
        "first_seen": job.first_seen,
    }


def profile_of(user: User) -> dict:
    return {"name": user.name, "email": user.email, **(user.profile or {})}
