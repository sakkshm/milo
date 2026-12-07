import html
import re
import time
from datetime import datetime, timedelta, timezone

import httpx

TIMEOUT = httpx.Timeout(25.0, connect=10.0)
HEADERS = {
    "User-Agent": "MiloAssignment/1.0 (startup job data; contact: hello@example.com)",
    "Accept": "application/json",
}

CITY_ALIASES = {
    "bengaluru": "Bengaluru",
    "bangalore": "Bengaluru",
    "banagalore": "Bengaluru",
    "mumbai": "Mumbai",
    "new delhi": "Delhi NCR",
    "delhi": "Delhi NCR",
    "gurugram": "Delhi NCR",
    "gurgaon": "Delhi NCR",
    "noida": "Delhi NCR",
    "faridabad": "Delhi NCR",
    "ghaziabad": "Delhi NCR",
    "hyderabad": "Hyderabad",
    "pune": "Pune",
    "chennai": "Chennai",
    "kolkata": "Kolkata",
    "ahmedabad": "Ahmedabad",
    "jaipur": "Jaipur",
    "kochi": "Kochi",
    "cochin": "Kochi",
    "indore": "Indore",
    "chandigarh": "Chandigarh",
    "coimbatore": "Coimbatore",
    "bhubaneswar": "Bhubaneswar",
    "nagpur": "Nagpur",
    "thiruvananthapuram": "Thiruvananthapuram",
    "trivandrum": "Thiruvananthapuram",
}

INDIA_HINTS = list(CITY_ALIASES) + [
    "india",
    "remote",
    "anywhere",
    "worldwide",
    "asia",
]

TECH_TERMS = [
    ("Python", ["python"]),
    ("Java", ["java"]),
    ("JavaScript", ["javascript"]),
    ("TypeScript", ["typescript"]),
    ("React", ["react.js", "reactjs", "react"]),
    ("Next.js", ["next.js", "nextjs"]),
    ("Node.js", ["node.js", "nodejs"]),
    ("FastAPI", ["fastapi"]),
    ("Django", ["django"]),
    ("Flask", ["flask"]),
    ("Spring Boot", ["spring boot", "springboot"]),
    ("Kotlin", ["kotlin"]),
    ("Swift", ["swift"]),
    ("Flutter", ["flutter"]),
    ("React Native", ["react native"]),
    ("Ruby", ["ruby on rails", "ruby"]),
    ("PHP", ["php"]),
    ("Laravel", ["laravel"]),
    ("C++", ["c++"]),
    ("C#", ["c#"]),
    (".NET", [".net", "dotnet"]),
    ("Rust", ["rust"]),
    ("Scala", ["scala"]),
    ("Elixir", ["elixir"]),
    ("GraphQL", ["graphql"]),
    ("gRPC", ["grpc"]),
    ("PostgreSQL", ["postgresql", "postgres"]),
    ("MySQL", ["mysql"]),
    ("MongoDB", ["mongodb", "mongo"]),
    ("Redis", ["redis"]),
    ("Kafka", ["kafka"]),
    ("RabbitMQ", ["rabbitmq"]),
    ("Elasticsearch", ["elasticsearch", "elastic search"]),
    ("AWS", ["amazon web services", "aws"]),
    ("GCP", ["google cloud", "gcp"]),
    ("Azure", ["azure"]),
    ("Docker", ["docker"]),
    ("Kubernetes", ["kubernetes", "k8s"]),
    ("Terraform", ["terraform"]),
    ("Linux", ["linux"]),
    ("Git", ["git"]),
    ("Spark", ["apache spark", "spark"]),
    ("Airflow", ["airflow"]),
    ("Snowflake", ["snowflake"]),
    ("dbt", ["dbt"]),
    ("TensorFlow", ["tensorflow"]),
    ("PyTorch", ["pytorch"]),
    ("scikit-learn", ["scikit-learn", "sklearn"]),
    ("Pandas", ["pandas"]),
    ("NumPy", ["numpy"]),
    ("LLM", ["large language model", "llm"]),
    ("NLP", ["natural language processing", "nlp"]),
    ("Computer Vision", ["computer vision"]),
    ("Machine Learning", ["machine learning"]),
    ("Android", ["android"]),
    ("iOS", ["ios"]),
    ("HTML", ["html"]),
    ("CSS", ["css"]),
    ("Tailwind", ["tailwind"]),
    ("Figma", ["figma"]),
    ("SQL", ["sql"]),
    ("Microservices", ["microservices", "micro-services"]),
    ("Distributed Systems", ["distributed systems"]),
    ("Go", ["golang", "go lang"]),
]

TECH_PATTERNS = [
    (name, re.compile(r"\b(" + "|".join(re.escape(a) for a in aliases) + r")\b", re.I))
    for name, aliases in TECH_TERMS
]


def strip_html(value: str | None) -> str:
    if not value:
        return ""
    text = re.sub(r"<[^>]+>", " ", value)
    return html.unescape(re.sub(r"\s+", " ", text)).strip()


def parse_dt(value) -> datetime | None:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return datetime.fromtimestamp(value / 1000, tz=timezone.utc)
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed
    except ValueError:
        return None


def level_from_title(title: str) -> str:
    text = title.lower()
    if "intern" in text:
        return "intern"
    if any(word in text for word in ("trainee", "graduate", "fresher", "apprentice", "junior")):
        return "fresher"
    if any(
        word in text
        for word in ("senior", "staff", "principal", "lead", "head", "director", "vp", "architect")
    ):
        return "senior"
    return "early"


def workplace_from(text: str) -> str:
    lowered = text.lower()
    if "hybrid" in lowered:
        return "hybrid"
    if any(word in lowered for word in ("remote", "work from home", "wfh")):
        return "remote"
    return "onsite"


def canonical_city(location: str) -> str:
    lowered = (location or "").lower()
    for alias, city in CITY_ALIASES.items():
        if alias in lowered:
            return city
    if "remote" in lowered:
        return "Remote"
    return location.strip() or "Unknown"


def is_india_or_remote(location: str) -> bool:
    if not location:
        return True
    lowered = location.lower()
    if re.search(r",\s*in\s*$", lowered):
        return True
    return any(hint in lowered for hint in INDIA_HINTS)


def is_test_posting(title: str) -> bool:
    t = title.strip().lower()
    if t in {"test", "testing", "test job"}:
        return True
    if t.startswith(("dummy ", "sample ")):
        return True
    if t.startswith("test ") and not any(
        k in t for k in ("engineer", "analyst", "manager", "lead", "specialist", "automation", "qa")
    ):
        return True
    return False


def extract_tech(texts: list[str]) -> list[str]:
    blob = " ".join(t for t in texts if t)
    return [name for name, pattern in TECH_PATTERNS if pattern.search(blob)]


def make_job(
    provider: str,
    external_id: str,
    title: str,
    location: str,
    apply_url: str,
    posted_at,
    description: str,
    raw: dict,
) -> dict:
    return {
        "external_id": str(external_id),
        "title": title.strip(),
        "location": location.strip(),
        "level": level_from_title(title),
        "workplace": workplace_from(f"{title} {location}"),
        "apply_url": apply_url,
        "posted_at": parse_dt(posted_at),
        "description": strip_html(description),
        "raw": raw,
        "provider": provider,
        "city": canonical_city(location),
    }


def fetch_greenhouse(client: httpx.Client, slug: str) -> list[dict]:
    url = f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true"
    data = client.get(url).json()
    jobs = []
    for item in data.get("jobs", []):
        location = (item.get("location") or {}).get("name", "")
        jobs.append(
            make_job(
                "greenhouse",
                item["id"],
                item.get("title", ""),
                location,
                item.get("absolute_url", ""),
                item.get("updated_at") or item.get("first_published"),
                item.get("content", ""),
                item,
            )
        )
    return jobs


def fetch_lever(client: httpx.Client, slug: str) -> list[dict]:
    url = f"https://api.lever.co/v0/postings/{slug}?mode=json"
    data = client.get(url).json()
    jobs = []
    for item in data:
        categories = item.get("categories") or {}
        location = categories.get("location") or ""
        jobs.append(
            make_job(
                "lever",
                item["id"],
                item.get("text", ""),
                location,
                item.get("hostedUrl", ""),
                item.get("createdAt"),
                item.get("descriptionPlain") or item.get("description", ""),
                item,
            )
        )
    return jobs


def fetch_ashby(client: httpx.Client, slug: str) -> list[dict]:
    url = (
        f"https://api.ashbyhq.com/posting-api/job-board/{slug}"
        "?includeCompensation=true"
    )
    data = client.get(url).json()
    jobs = []
    for item in data.get("jobs", []):
        jobs.append(
            make_job(
                "ashby",
                item["id"],
                item.get("title", ""),
                item.get("location", "") or "",
                item.get("applyUrl", ""),
                item.get("publishedAt"),
                item.get("descriptionHtml") or item.get("descriptionPlain", ""),
                item,
            )
        )
    return jobs


def fetch_workable(client: httpx.Client, slug: str) -> list[dict]:
    url = f"https://apply.workable.com/api/v1/widget/accounts/{slug}"
    data = client.get(url).json()
    jobs = []
    for item in data.get("jobs", []):
        location = ", ".join(
            part for part in [item.get("city"), item.get("country")] if part
        )
        if item.get("telecommuting"):
            location = f"Remote, {location}".strip(", ")
        url_value = item.get("url") or item.get("shortlink") or ""
        jobs.append(
            make_job(
                "workable",
                item["id"],
                item.get("title", ""),
                location,
                url_value,
                item.get("published_on") or item.get("created_at"),
                item.get("description", ""),
                item,
            )
        )
    return jobs


def parse_workday_posted(value: str | None) -> datetime | None:
    if not value:
        return None
    now = datetime.now(timezone.utc)
    text = value.strip().lower()
    if text.startswith("posted today"):
        return now
    if text.startswith("posted yesterday"):
        return now - timedelta(days=1)
    match = re.search(r"posted (\d+)\+? days? ago", text)
    if match:
        return now - timedelta(days=int(match.group(1)))
    return None


def fetch_workday(client: httpx.Client, slug: str) -> list[dict]:
    # slug format: "tenant/wdN/board", e.g. "browserstack/wd3/external".
    tenant, wdnum, board = slug.split("/")
    origin = f"https://{tenant}.{wdnum}.myworkdayjobs.com"
    url = f"{origin}/wday/cxs/{tenant}/{board}/jobs"
    jobs = []
    offset = 0
    while True:
        data = None
        for attempt in range(3):
            res = client.post(
                url,
                json={"appliedFacets": {}, "limit": 20, "offset": offset, "searchText": ""},
            )
            if res.status_code == 200:
                try:
                    data = res.json()
                    break
                except ValueError:
                    pass
            time.sleep(5 * (attempt + 1))
        if data is None:
            raise RuntimeError(f"Workday board {slug} unreachable after retries")
        content = data.get("jobPostings", [])
        for item in content:
            bullets = item.get("bulletFields") or []
            external_id = bullets[0] if bullets else item.get("externalPath", "")
            location = item.get("locationsText", "") or ""
            jobs.append(
                make_job(
                    "workday",
                    external_id,
                    item.get("title", ""),
                    location,
                    f"{origin}/en-US/{board}{item.get('externalPath', '')}",
                    parse_workday_posted(item.get("postedOn")),
                    item.get("title", ""),
                    item,
                )
            )
        offset += len(content)
        if not content or offset >= (data.get("total") or 0):
            break
    return jobs


def fetch_smartrecruiters(client: httpx.Client, slug: str) -> list[dict]:
    jobs = []
    offset = 0
    while True:
        url = (
            f"https://api.smartrecruiters.com/v1/companies/{slug}/postings"
            f"?limit=100&offset={offset}"
        )
        data = client.get(url).json()
        content = data.get("content", [])
        for item in content:
            location_obj = item.get("location") or {}
            location = ", ".join(
                part
                for part in [location_obj.get("city"), location_obj.get("country")]
                if part
            )
            if location_obj.get("remote"):
                location = f"Remote, {location}".strip(", ")
            department = (item.get("department") or {}).get("label", "")
            jobs.append(
                make_job(
                    "smartrecruiters",
                    item["id"],
                    item.get("name", ""),
                    location,
                    f"https://jobs.smartrecruiters.com/{slug}/{item['id']}",
                    item.get("releasedDate"),
                    f"{item.get('name', '')} {department}",
                    item,
                )
            )
        offset += len(content)
        if not content or offset >= data.get("totalFound", 0):
            break
    return jobs


FETCHERS = {
    "greenhouse": fetch_greenhouse,
    "lever": fetch_lever,
    "ashby": fetch_ashby,
    "workable": fetch_workable,
    "smartrecruiters": fetch_smartrecruiters,
    "workday": fetch_workday,
}


def fetch_board(board_type: str, slug: str) -> list[dict]:
    fetcher = FETCHERS.get(board_type)
    if not fetcher:
        raise ValueError(f"Unsupported board type: {board_type}")
    with httpx.Client(timeout=TIMEOUT, headers=HEADERS, follow_redirects=True) as client:
        return fetcher(client, slug)
