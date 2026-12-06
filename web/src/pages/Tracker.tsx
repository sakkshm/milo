import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import StageColumn from "../components/StageColumn";
import {
  listOutreach,
  outreachCsvUrl,
  patchOutreach,
  type OutreachRow,
} from "../lib/api";
import { getUserId } from "../lib/profile";

function day(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "Not yet";
}

function lastAction(row: OutreachRow): string {
  if (row.reply_at) return `Replied ${day(row.reply_at)}`;
  if (row.first_sent) return `Sent ${day(row.first_sent)}`;
  return "Not sent yet";
}

export default function Tracker() {
  const navigate = useNavigate();
  const userId = getUserId();
  const [rows, setRows] = useState<OutreachRow[]>([]);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<OutreachRow | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function refresh() {
    if (!userId) return;
    try {
      const data = await listOutreach(userId);
      setRows(data.rows);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load tracker.");
    }
  }

  useEffect(() => {
    if (!userId) {
      navigate("/login", { replace: true });
      return;
    }
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, navigate]);

  useEffect(() => {
    setNotes(selected?.notes ?? "");
  }, [selected]);

  const due = rows.filter(
    (row) => row.due_state === "overdue" || row.due_state === "due",
  );
  const byStatus = (status: string) => rows.filter((row) => row.status === status);

  async function patch(id: string, payload: { status?: string; notes?: string; followup?: boolean }) {
    setSaving(true);
    try {
      await patchOutreach(id, payload);
      await refresh();
      if (payload.status || payload.followup) setSelected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update.");
    } finally {
      setSaving(false);
    }
  }

  function card(row: OutreachRow) {
    return (
      <article
        key={row.id}
        className="tracker-card"
        onClick={() => setSelected(row)}
        onKeyDown={(event) => {
          if (event.key === "Enter") setSelected(row);
        }}
        tabIndex={0}
      >
        <h3>
          <Link
            to={`/startup/${row.startup_id}`}
            onClick={(event) => event.stopPropagation()}
          >
            {row.startup}
          </Link>
        </h3>
        <p className="muted">
          {row.founder} / {row.role || "No role"} / {row.score}
        </p>
        <p className="muted">
          {lastAction(row)}
          {row.followup_due ? ` / due ${day(row.followup_due)}` : ""}
        </p>
        {row.due_state === "overdue" && (
          <span className="status gap">Overdue</span>
        )}
        {row.due_state === "due" && <span className="status review">Due today</span>}
      </article>
    );
  }

  return (
    <div className="tracker">
      <header className="page-head">
        <p className="eyebrow">{rows.length} threads</p>
        <h1>Every note, one place.</h1>
      </header>

      {error && <p className="error">{error}</p>}

      {due.length > 0 && (
        <p className="banner" data-testid="due-banner">
          {due.length} follow-up{due.length === 1 ? "" : "s"} overdue or due
          today.
        </p>
      )}

      {rows.length === 0 ? (
        <div className="empty">
          <h2>No outreach yet.</h2>
          <p>
            Open a match, write an email, and save the draft to start tracking.
          </p>
          <Link className="button small" to="/matches">
            Back to matches
          </Link>
        </div>
      ) : (
        <div className="tracker-actions">
          <a
            className="button small ghost"
            href={userId ? outreachCsvUrl(userId) : "#"}
            download
            data-testid="csv-download"
          >
            Download CSV
          </a>
        </div>
      )}

      <div className="tracker-grid">
        <StageColumn title="To contact" count={byStatus("to_contact").length}>
          {byStatus("to_contact").map(card)}
        </StageColumn>
        <StageColumn title="Contacted" count={byStatus("contacted").length}>
          {byStatus("contacted").map(card)}
        </StageColumn>
        <StageColumn title="Replied" count={byStatus("replied").length}>
          {byStatus("replied").map(card)}
        </StageColumn>
      </div>

      {selected && (
        <div
          className="drawer-backdrop"
          onClick={() => setSelected(null)}
          role="presentation"
        >
          <aside
            className="drawer"
            role="dialog"
            aria-label={`${selected.startup} details`}
            onClick={(event) => event.stopPropagation()}
          >
            <h2>{selected.startup}</h2>
            <p className="muted">
              {selected.founder} / {selected.role || "No role"} / score{" "}
              {selected.score}
            </p>
            <dl className="facts">
              <div>
                <dt>Status</dt>
                <dd>{selected.status}</dd>
              </div>
              <div>
                <dt>Last action</dt>
                <dd>{lastAction(selected)}</dd>
              </div>
              <div>
                <dt>Follow-ups</dt>
                <dd>{selected.followup_count}</dd>
              </div>
              <div>
                <dt>Reply date</dt>
                <dd>{day(selected.reply_at)}</dd>
              </div>
            </dl>

            <label className="field">
              <span className="label">Notes</span>
              <textarea
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </label>
            <div className="drawer-actions">
              <button
                type="button"
                className="button small ghost"
                disabled={saving}
                onClick={() => void patch(selected.id, { notes })}
              >
                Save notes
              </button>
              <button
                type="button"
                className="button small ghost"
                disabled={saving}
                onClick={() => void patch(selected.id, { followup: true })}
              >
                Log follow-up
              </button>
            </div>
            <div className="drawer-actions">
              {(["to_contact", "contacted", "replied"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`chip-toggle${selected.status === status ? " is-active" : ""}`}
                  disabled={saving}
                  onClick={() => void patch(selected.id, { status })}
                >
                  {status.replace("_", " ")}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="button small ghost"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
