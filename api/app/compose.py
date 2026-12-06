import re

from .ats import TECH_PATTERNS
from .scoring import experience_levels

COMMON_WORDS = {
    "i", "my", "me", "we", "our", "the", "a", "an", "and", "at", "in", "for",
    "on", "with", "to", "of", "is", "are", "this", "that", "you", "your", "hi",
    "hello", "thanks", "thank", "open", "quick", "note", "role", "work",
    "linked", "below", "resume", "candidate", "experience", "based", "studied",
    "built", "following", "because", "shows", "up", "directly", "writing",
    "express", "interest", "reach", "while", "wanted", "about", "minute",
    "chat", "be", "have", "has", "been", "from", "as", "by", "it", "its",
    "not", "or", "if", "can", "will", "would", "like", "more", "most", "also",
    "very", "well", "just", "do", "does", "did", "so", "than", "then", "there",
    "their", "they", "them", "what", "when", "where", "which", "who", "why",
    "how", "all", "any", "each", "other", "some", "such", "only", "own",
    "same", "too", "now", "into", "over", "after", "before", "between",
    "under", "again", "further", "once", "here", "glad", "walk", "through",
    "recent", "projects", "detail", "share", "happy", "applying", "keen",
    "writing", "opportunities", "my", "name", "would", "could", "should",
    "am", "looking", "join", "team", "help", "build", "building", "working",
    "part", "stack", "fits", "fit", "problem", "problems",
}

SPAM_PHRASES = [
    "synergy",
    "rockstar",
    "ninja",
    "kindly revert",
    "hope this finds you well",
    "circle back",
    "touch base",
    "best regards",
]

TONE_OPENERS = {
    "direct": "I am {name}, applying for {target_role} roles.",
    "warm": "I am {name}, and I am keen to work on {target_role} problems.",
    "formal": "My name is {name}, and I am writing about {target_role} opportunities.",
}


def _first_link(links: dict) -> str:
    for key in ("github", "portfolio", "linkedin"):
        value = (links or {}).get(key)
        if value:
            return str(value)
    return ""


def _stack_fit(title: str, skills: list[str]) -> bool:
    lowered = title.lower()
    return any(skill.lower() in lowered for skill in skills)


def choose_role(profile: dict, startup: dict, jobs: list[dict]) -> dict | None:
    if not jobs:
        return None
    levels = experience_levels(profile.get("experience"))
    skills = [str(s) for s in profile.get("skills") or []]
    fitting = [j for j in jobs if j.get("level") in levels]
    pool = fitting or jobs
    ordered = sorted(pool, key=lambda j: (not _stack_fit(j["title"], skills), j["title"]))
    return ordered[0]


def draft_for(profile: dict, startup: dict, jobs: list[dict], tone: str = "direct") -> dict:
    role = choose_role(profile, startup, jobs)
    role_title = role["title"] if role else (profile.get("target_role") or "open")
    startup_name = startup.get("name") or "the team"
    founder_first = (startup.get("founder_name") or "there").split()[0]

    opener = TONE_OPENERS.get(tone, TONE_OPENERS["direct"]).format(
        name=profile.get("name") or "there",
        target_role=profile.get("target_role") or "engineering",
    )
    line_one = opener
    if profile.get("experience"):
        line_one += f" Experience: {profile['experience']}."
    cities = profile.get("cities") or []
    if cities:
        line_one += f" Based in {cities[0]}."
    if profile.get("education"):
        line_one += f" I studied {profile['education']}."
    companies = profile.get("companies") or []
    if companies:
        line_one += f" I work at {companies[0]}."
    link = _first_link(profile.get("links") or {})
    if link:
        line_one += f" My work is at {link}."

    skills = [str(s) for s in profile.get("skills") or []]
    shared = [s for s in skills if s.lower() in role_title.lower()]
    tech = [str(t) for t in startup.get("tech") or []]
    if shared:
        connection = f"I have built with {shared[0]}, which fits your {role_title} work."
    elif tech:
        connection = f"I have worked with {tech[0]}, which is part of your stack."
    elif startup.get("why_picked"):
        connection = f"I have been following {startup_name}. {startup['why_picked']}"
    else:
        connection = f"I would like to contribute to your {role_title} work."

    ask = (
        f"Open to a 10 minute chat about the {role_title} role at {startup_name}? "
        "My resume and work are linked below. "
        "I would be glad to walk through my recent projects."
    )
    body = (
        f"Hi {founder_first},\n\n{line_one}\n\n{connection}\n\n"
        f"{ask}\n\nThanks,\n{profile.get('name') or ''}"
    ).strip()
    subject = f"Quick note on the {role_title} role at {startup_name}"
    return {
        "subject": subject,
        "body": body,
        "connection_line": connection,
        "role": role_title,
        "word_count": len(body.split()),
    }


def _tokens(text: str) -> list[str]:
    raw = re.findall(r"[A-Za-z0-9][A-Za-z0-9.+#]*", text)
    return [token.rstrip(".") for token in raw if token.rstrip(".")]


def _fact_tokens(profile: dict, startup: dict, jobs: list[dict]) -> set[str]:
    texts = [
        str(profile.get("name") or ""),
        str(profile.get("email") or ""),
        str(profile.get("education") or ""),
        str(profile.get("target_role") or ""),
        str(profile.get("experience") or ""),
        " ".join(str(v) for v in (profile.get("skills") or [])),
        " ".join(str(v) for v in (profile.get("interests") or [])),
        " ".join(str(v) for v in (profile.get("companies") or [])),
        " ".join(str(v) for v in (profile.get("cities") or [])),
        " ".join(str(v) for v in (profile.get("stages") or [])),
        " ".join(str(v) for v in (profile.get("links") or {}).values()),
        str(startup.get("name") or ""),
        str(startup.get("founder_name") or ""),
        str(startup.get("founder_role") or ""),
        str(startup.get("city") or ""),
        str(startup.get("sector") or ""),
        str(startup.get("stage") or ""),
        str(startup.get("why_picked") or ""),
        str(startup.get("founder_bio") or ""),
        " ".join(str(t) for t in (startup.get("tech") or [])),
        " ".join(j["title"] for j in jobs),
        " ".join(j.get("location", "") for j in jobs),
    ]
    allowed = set()
    for text in texts:
        allowed.update(token.lower() for token in _tokens(text))
    allowed.update(COMMON_WORDS)
    allowed.add("10")
    return allowed


def validate_draft(profile: dict, startup: dict, jobs: list[dict], body: str) -> dict:
    stripped = re.sub(r"https?://\S+", " ", body or "")
    allowed = _fact_tokens(profile, startup, jobs)

    blocked = []
    for token in _tokens(stripped):
        lowered = token.lower()
        if lowered in allowed:
            continue
        if token[0].isupper() or token[0].isdigit():
            blocked.append(token)
    blocked = sorted({t for t in blocked}, key=str.lower)

    lowered_body = (body or "").lower()
    spam_hits = [phrase for phrase in SPAM_PHRASES if phrase in lowered_body]

    technical = []
    for name, pattern in TECH_PATTERNS:
        if pattern.search(body or "") and name.lower() not in allowed:
            technical.append(name)

    word_count = len((body or "").split())
    if word_count < 65:
        word_status = "short"
    elif word_count > 110:
        word_status = "long"
    else:
        word_status = "ok"

    blocked = sorted(set(blocked + technical), key=str.lower)
    return {
        "word_count": word_count,
        "word_status": word_status,
        "blocked_tokens": blocked,
        "spam_hits": spam_hits,
        "ok": not blocked and not spam_hits,
    }
