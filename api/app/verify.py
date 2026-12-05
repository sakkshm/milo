import re
from datetime import datetime, timezone

import dns.resolver
import httpx

from .db import SessionLocal
from .models import Startup

TIMEOUT = httpx.Timeout(10.0)
HEADERS = {
    "User-Agent": "MiloAssignment/1.0 (email verification; contact: hello@example.com)",
}
EMAIL_RE = re.compile(r"mailto:([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})", re.I)
WANTED = ("jobs", "careers", "founders", "hello")


def mx_lookup(domain: str) -> tuple[bool, str | None]:
    try:
        answers = dns.resolver.resolve(domain, "MX", lifetime=8)
    except Exception:
        return False, None
    best = sorted(answers, key=lambda r: r.preference)[0]
    return True, str(best.exchange).rstrip(".")


def find_published_email(client: httpx.Client, domain: str) -> str | None:
    for path in ("careers", "contact"):
        try:
            res = client.get(f"https://{domain}/{path}")
            if res.status_code >= 400:
                continue
        except Exception:
            continue
        for email in EMAIL_RE.findall(res.text):
            local = email.split("@", 1)[0].lower()
            if local in WANTED:
                return email.lower()
    return None


def main() -> int:
    checked = 0
    mx_ok_count = 0
    published = 0
    now = datetime.now(timezone.utc)

    with SessionLocal() as db, httpx.Client(
        timeout=TIMEOUT, headers=HEADERS, follow_redirects=True
    ) as client:
        startups = db.query(Startup).order_by(Startup.id).all()
        for startup in startups:
            ok, host = mx_lookup(startup.domain)
            email = find_published_email(client, startup.domain)
            startup.mx_ok = ok
            startup.mx_host = host
            startup.mx_checked_at = now
            startup.hiring_email_published = email
            checked += 1
            mx_ok_count += int(ok)
            published += int(bool(email))
            print(f"{startup.id:20} mx={'ok' if ok else 'fail':4} host={host} email={email}")
            db.commit()

    print(f"\nchecked={checked} mx_ok={mx_ok_count} published_email={published}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
