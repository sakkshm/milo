"""Generate web/e2e/fixtures/resume.pdf once for the onboarding test."""

from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

OUT = Path(__file__).parent / "fixtures" / "resume.pdf"

LINES = [
    "Asha Rao",
    "asha@example.com",
    "linkedin.com/in/asha",
    "asha.dev",
    "",
    "Education",
    "VIT Vellore   Vellore, India",
    "B.Tech Computer Science 2022 - 2026",
    "Experience",
    "Acme Labs   Bengaluru, India",
    "Backend Intern   May 2026 - Jul 2026",
    "Built a FastAPI service with PostgreSQL and Docker for a fintech client.",
    "Skills: Python, FastAPI, PostgreSQL, Docker, Redis.",
    "Looking for backend and systems roles at Indian startups.",
]


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    pdf = canvas.Canvas(str(OUT), pagesize=A4)
    text = pdf.beginText(72, 760)
    text.setFont("Helvetica", 12)
    for line in LINES:
        text.textLine(line)
    pdf.drawText(text)
    pdf.save()
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
