import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy.dialects.postgresql import insert

from .ats import extract_tech, fetch_board, is_india_or_remote, is_test_posting
from .db import SessionLocal
from .models import Job, Startup

SEED_PATH = Path(__file__).resolve().parent.parent / "seed" / "startups.json"


def job_id(startup_id: str, external_id: str) -> str:
    return hashlib.sha1(f"{startup_id}:{external_id}".encode()).hexdigest()[:32]


def load_seed() -> list[dict]:
    return json.loads(SEED_PATH.read_text())


def boards_for(row: dict) -> list[tuple[str, str]]:
    if row.get("boards"):
        return [(b["board_type"], b["board_slug"]) for b in row["boards"]]
    return [(row["board_type"], row["board_slug"])]


def upsert_startup(db, row: dict) -> None:
    values = {
        "id": row["id"],
        "name": row["name"],
        "domain": row["domain"],
        "city": row["city"],
        "sector": row["sector"],
        "stage": row["stage"],
        "careers_url": row["careers_url"],
        "board_type": row["board_type"],
        "board_slug": row["board_slug"],
        "founder_name": row["founder_name"],
        "founder_role": row["founder_role"],
        "founder_linkedin": row.get("founder_linkedin") or None,
        "founder_bio": row.get("founder_bio", ""),
        "why_picked": row.get("why_picked", ""),
        "source_url": row.get("source_url") or None,
    }
    stmt = insert(Startup).values(**values)
    update_cols = {k: v for k, v in values.items() if k != "id"}
    db.execute(stmt.on_conflict_do_update(index_elements=["id"], set_=update_cols))


def sync_startup(db, row: dict) -> tuple[int, list[str]]:
    now = datetime.now(timezone.utc)
    seen_ids: list[str] = []
    tech: list[str] = []
    errors: list[str] = []

    upsert_startup(db, row)
    db.commit()

    for board_type, slug in boards_for(row):
        try:
            fetched = fetch_board(board_type, slug)
        except Exception as exc:  # one bad board must not stop the run
            errors.append(f"{board_type}:{slug}: {exc}")
            print(f"  ERROR {board_type}:{slug} {exc}", file=sys.stderr)
            continue

        kept = [
            job
            for job in fetched
            if is_india_or_remote(job["location"]) and not is_test_posting(job["title"])
        ]
        print(f"  {board_type}:{slug} fetched={len(fetched)} india_or_remote={len(kept)}")

        for job in kept:
            jid = job_id(row["id"], job["external_id"])
            seen_ids.append(jid)
            tech.extend(extract_tech([job["title"], job["description"]]))
            values = {
                "id": jid,
                "startup_id": row["id"],
                "external_id": job["external_id"],
                "title": job["title"],
                "provider": job["provider"],
                "location": job["location"],
                "level": job["level"],
                "workplace": job["workplace"],
                "apply_url": job["apply_url"],
                "posted_at": job["posted_at"],
                "last_seen": now,
                "is_active": True,
                "raw": job["raw"],
            }
            stmt = insert(Job).values(**values)
            update_cols = {
                k: v
                for k, v in values.items()
                if k not in ("id", "startup_id", "external_id")
            }
            db.execute(
                stmt.on_conflict_do_update(
                    index_elements=["startup_id", "external_id"], set_=update_cols
                )
            )
        db.commit()

    # Only deactivate when every board fetched cleanly. A failed fetch
    # leaves seen_ids incomplete, and must not wipe live jobs.
    if not errors:
        stale = db.query(Job).filter(Job.startup_id == row["id"])
        if seen_ids:
            stale = stale.filter(Job.id.notin_(seen_ids))
        stale.update({Job.is_active: False}, synchronize_session=False)

    db.query(Startup).filter(Startup.id == row["id"]).update(
        {
            Startup.tech: sorted(set(tech)),
            Startup.last_verified: now if not errors else None,
            Startup.last_sync_status: ("ok" if not errors else "error")[:32],
        }
    )
    db.commit()
    return len(seen_ids), errors


def main() -> int:
    seed = load_seed()
    total_jobs = 0
    failed_boards = 0

    with SessionLocal() as db:
        for row in seed:
            print(f"{row['name']} ({row['id']})")
            count, errors = sync_startup(db, row)
            total_jobs += count
            failed_boards += len(errors)
            print(f"  kept {count}")

        active = db.query(Job).filter(Job.is_active.is_(True)).count()

    print(f"\nstartups={len(seed)} jobs_synced={total_jobs} active_jobs={active}")
    print(f"failed_boards={failed_boards}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
