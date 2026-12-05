from datetime import datetime, timedelta, timezone

from app.models import Outreach
from app.routers.outreach import (
    build_csv,
    due_state,
    mark_followup,
    mark_replied,
    mark_sent,
)

NOW = datetime(2026, 12, 6, 12, 0, tzinfo=timezone.utc)


def test_send_sets_day_four_followup():
    row = Outreach(id="x", user_id="u", startup_id="s")
    mark_sent(row, NOW)
    assert row.first_sent_at == NOW
    assert row.next_followup_at == NOW + timedelta(days=4)
    mark_sent(row, NOW + timedelta(days=1))
    assert row.first_sent_at == NOW


def test_followups_advance_and_finish():
    row = Outreach(id="x", user_id="u", startup_id="s")
    mark_followup(row, NOW)
    assert row.followup_count == 1
    assert row.next_followup_at == NOW + timedelta(days=5)
    mark_followup(row, NOW)
    assert row.followup_count == 2
    assert row.next_followup_at is None


def test_reply_clears_followup():
    row = Outreach(id="x", user_id="u", startup_id="s", next_followup_at=NOW)
    mark_replied(row, NOW)
    assert row.reply_at == NOW
    assert row.next_followup_at is None


def test_due_state():
    yesterday = datetime.now(timezone.utc) - timedelta(days=1)
    tomorrow = datetime.now(timezone.utc) + timedelta(days=1)
    assert due_state(yesterday) == "overdue"
    assert due_state(datetime.now(timezone.utc)) == "due"
    assert due_state(tomorrow) == "scheduled"
    assert due_state(None) is None


def test_csv_quotes_and_uses_crlf():
    rows = [
        {
            "startup": "Sarvam AI",
            "founder": "Vivek Raghavan",
            "role": "Backend Engineer",
            "score": 90,
            "status": "contacted",
            "first_sent": "2026-12-06",
            "followup_due": "2026-12-10",
            "notes": 'Hello, "world"\nnext line',
        }
    ]
    body = build_csv(rows)
    assert body.startswith("startup,founder,role,score,status,first_sent,followup_due,notes\r\n")
    assert '"Hello, ""world""\nnext line"' in body
    assert body.endswith("\r\n")
