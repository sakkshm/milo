from app.compose import draft_for, validate_draft

PROFILE = {
    "name": "Asha Rao",
    "email": "asha@example.com",
    "education": "B.Tech Computer Science",
    "companies": ["Acme Labs"],
    "skills": ["Python", "FastAPI"],
    "interests": ["Fintech"],
    "target_role": "Backend/Systems",
    "experience": "Fresher 0-1y",
    "cities": ["Bengaluru"],
    "stages": ["Series A"],
    "links": {"github": "https://github.com/asha", "portfolio": "", "linkedin": ""},
}

STARTUP = {
    "name": "Sarvam AI",
    "founder_name": "Vivek Raghavan",
    "sector": "AI/Infra",
    "city": "Bengaluru",
    "stage": "Series A",
    "tech": ["Python", "FastAPI"],
    "why_picked": "Builds Indian-language foundation models.",
}

JOBS = [
    {
        "title": "Software Engineer, Backend",
        "level": "early",
        "workplace": "onsite",
        "location": "Bengaluru",
    },
    {
        "title": "Engineering Manager",
        "level": "senior",
        "workplace": "onsite",
        "location": "Bengaluru",
    },
]


def test_draft_is_grounded_and_deterministic():
    draft = draft_for(PROFILE, STARTUP, JOBS, "direct")
    assert draft["role"] == "Software Engineer, Backend"
    assert draft["subject"] == "Quick note on the Software Engineer, Backend role at Sarvam AI"
    assert "Hi Vivek," in draft["body"]
    assert "Python" in draft["body"]
    assert "vivek@example.com" not in draft["body"]
    assert draft["word_count"] == len(draft["body"].split())

    check = validate_draft(PROFILE, STARTUP, JOBS, draft["body"])
    assert check["ok"] is True
    assert check["blocked_tokens"] == []
    assert check["spam_hits"] == []

    assert draft_for(PROFILE, STARTUP, JOBS, "direct") == draft


def test_unknown_capitalised_token_is_blocked():
    check = validate_draft(
        PROFILE, STARTUP, JOBS, "I led Project Falcon and grew revenue 42 percent."
    )
    assert "Falcon" in check["blocked_tokens"]
    assert "42" in check["blocked_tokens"]
    assert check["ok"] is False


def test_spam_phrase_is_caught():
    check = validate_draft(PROFILE, STARTUP, JOBS, "I am a rockstar with synergy.")
    assert "rockstar" in check["spam_hits"]
    assert "synergy" in check["spam_hits"]


def test_word_status_bands():
    assert validate_draft(PROFILE, STARTUP, JOBS, "short note")["word_status"] == "short"
    long_body = "word " * 120
    assert validate_draft(PROFILE, STARTUP, JOBS, long_body)["word_status"] == "long"
