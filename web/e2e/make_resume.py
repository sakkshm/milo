"""Generate web/e2e/fixtures/resume.pdf once for the onboarding test."""

from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

OUT = Path(__file__).parent / "fixtures" / "resume.pdf"

LINES = [
    "Asha Rao",
    "asha@example.com",
    "https://github.com/asha",
    "https://asha.dev",
    "",
    "B.Tech Computer Science. Backend engineer based in Bengaluru.",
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
