from app.scoring import experience_levels, score_startup

PROFILE = {
    "name": "Asha Rao",
    "skills": ["Python", "FastAPI", "PostgreSQL"],
    "interests": ["Fintech"],
    "experience": "Fresher 0-1y",
    "cities": ["Bengaluru"],
    "stages": ["Series A"],
}

STARTUP = {
    "name": "Sarvam AI",
    "sector": "Fintech",
    "city": "Bengaluru",
    "stage": "Series A",
    "tech": ["Python", "PostgreSQL", "AWS"],
}

JOBS = [
    {"title": "Backend Engineer", "level": "fresher", "workplace": "onsite"},
    {"title": "Software Engineer", "level": "early", "workplace": "onsite"},
]


def test_full_score_and_reasons():
    result = score_startup(PROFILE, STARTUP, JOBS)
    assert result["breakdown"] == {
        "stack": 20,
        "sector": 30,
        "hiring": 20,
        "city": 10,
        "stage": 10,
    }
    assert result["score"] == 90
    assert "Stack: Python, PostgreSQL" in result["reasons"]
    assert "Fintech" in result["reasons"]
    assert "2 matching roles" in result["reasons"]
    assert "Bengaluru" in result["reasons"]


def test_stack_is_capped_at_thirty():
    profile = {**PROFILE, "skills": ["Python", "FastAPI", "PostgreSQL", "AWS"]}
    result = score_startup(profile, STARTUP, JOBS)
    assert result["breakdown"]["stack"] == 30


def test_adjacent_sector_scores_fifteen():
    profile = {**PROFILE, "interests": ["SaaS"]}
    result = score_startup(profile, STARTUP, JOBS)
    assert result["breakdown"]["sector"] == 15
    assert "Adjacent sector: Fintech" in result["reasons"]


def test_remote_role_gives_city_points():
    profile = {**PROFILE, "cities": ["Pune"]}
    jobs = [{"title": "Backend Engineer", "level": "early", "workplace": "remote"}]
    result = score_startup(profile, STARTUP, jobs)
    assert result["breakdown"]["city"] == 10
    assert "Remote roles" in result["reasons"]


def test_experience_maps_to_levels():
    assert "intern" in experience_levels("Intern")
    assert "fresher" in experience_levels("Fresher 0-1y")
    assert "senior" in experience_levels("3+ yrs")
    assert "fresher" in experience_levels("")
