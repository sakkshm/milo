import re

ADJACENT_SECTORS = {
    "fintech": {"saas", "consumer"},
    "saas": {"fintech", "ai/infra", "consumer"},
    "ai/infra": {"saas", "consumer"},
    "consumer": {"fintech", "saas", "ai/infra"},
}

LEVELS_BY_EXPERIENCE = {
    "intern": {"intern", "fresher"},
    "fresher": {"intern", "fresher", "early"},
    "1-3": {"fresher", "early"},
    "3+": {"early", "senior"},
}


def experience_levels(experience: str | None) -> set[str]:
    text = (experience or "").lower()
    if "intern" in text:
        return LEVELS_BY_EXPERIENCE["intern"]
    if "fresher" in text or "0-1" in text:
        return LEVELS_BY_EXPERIENCE["fresher"]
    if "1-3" in text:
        return LEVELS_BY_EXPERIENCE["1-3"]
    if "3+" in text or "senior" in text:
        return LEVELS_BY_EXPERIENCE["3+"]
    return LEVELS_BY_EXPERIENCE["fresher"]


def _contains(term: str, text: str) -> bool:
    if not term:
        return False
    pattern = r"(?<![a-z0-9+#.])" + re.escape(term.lower()) + r"(?![a-z0-9+#.])"
    return re.search(pattern, text.lower()) is not None


def stack_matches(profile: dict, startup: dict, jobs: list[dict]) -> list[str]:
    haystack = " ".join(
        [str(t) for t in (startup.get("tech") or [])] + [j["title"] for j in jobs]
    )
    matches = []
    for skill in profile.get("skills") or []:
        if _contains(skill, haystack) and skill not in matches:
            matches.append(skill)
    return matches


def sector_points(profile: dict, startup: dict) -> tuple[int, str | None]:
    sector = (startup.get("sector") or "").lower()
    interests = [str(i).lower() for i in profile.get("interests") or []]
    if not sector:
        return 0, None
    if sector in interests:
        return 30, "exact"
    for interest in interests:
        if sector in ADJACENT_SECTORS.get(interest, set()):
            return 15, "adjacent"
    return 0, None


def city_points(profile: dict, startup: dict, jobs: list[dict]) -> tuple[int, str | None]:
    cities = [str(c).lower() for c in profile.get("cities") or []]
    startup_city = (startup.get("city") or "").lower()
    if startup_city and startup_city in cities:
        return 10, "city"
    if any(j.get("workplace") == "remote" for j in jobs):
        return 10, "remote"
    if any(j.get("workplace") == "hybrid" for j in jobs):
        return 5, "hybrid"
    return 0, None


def score_startup(profile: dict, startup: dict, jobs: list[dict]) -> dict:
    matches = stack_matches(profile, startup, jobs)
    stack = min(30, 10 * len(matches))

    sector, sector_kind = sector_points(profile, startup)
    levels = experience_levels(profile.get("experience"))
    fitting = [j for j in jobs if j.get("level") in levels]
    hiring = 20 if len(fitting) >= 2 else 12 if fitting else 0
    city, city_kind = city_points(profile, startup, jobs)

    stages = [str(s).lower() for s in profile.get("stages") or []]
    stage = 10 if (startup.get("stage") or "").lower() in stages else 5

    reasons = []
    if matches:
        reasons.append("Stack: " + ", ".join(matches[:3]))
    if sector_kind == "exact":
        reasons.append(startup.get("sector", ""))
    elif sector_kind == "adjacent":
        reasons.append(f"Adjacent sector: {startup.get('sector', '')}")
    if fitting:
        reasons.append(f"{len(fitting)} matching roles")
    elif jobs:
        reasons.append(f"{len(jobs)} open roles")
    if city_kind == "city":
        reasons.append(startup.get("city", ""))
    elif city_kind == "remote":
        reasons.append("Remote roles")
    elif city_kind == "hybrid":
        reasons.append("Hybrid roles")
    if startup.get("stage"):
        reasons.append(startup["stage"])

    return {
        "score": stack + sector + hiring + city + stage,
        "breakdown": {
            "stack": stack,
            "sector": sector,
            "hiring": hiring,
            "city": city,
            "stage": stage,
        },
        "reasons": [r for r in reasons if r],
        "open_roles": len(jobs),
        "relevant_roles": len(fitting),
        "stack_matches": matches,
    }
