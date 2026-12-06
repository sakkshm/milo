import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import GmailLink from "../components/GmailLink";
import WordMeter from "../components/WordMeter";
import {
  getDossier,
  getDraft,
  patchOutreach,
  saveOutreach,
  validateDraft,
  type Dossier,
  type Validation,
} from "../lib/api";
import { getStoredProfile, getUserId } from "../lib/profile";

type Tab = "initial" | "followup1" | "followup2";

const TABS: { id: Tab; label: string }[] = [
  { id: "initial", label: "Initial" },
  { id: "followup1", label: "Follow-up 1" },
  { id: "followup2", label: "Follow-up 2" },
];

const TONES = ["direct", "warm", "formal"] as const;

function bumpBody(dossier: Dossier, base: string, extra: string): string {
  const first = (dossier.founder_name || "there").split(" ")[0];
  const name = getStoredProfile()?.name ?? "";
  return (
    `Hi ${first},\n\nFollowing up${extra} on the ${base} role at ${dossier.name}. ` +
    `${dossier.reasons.find((r) => r.startsWith("Stack:")) ?? ""}\n\n` +
    `Open to a 10 minute chat? My resume and work are linked below.\n\nThanks,\n${name}`
  );
}

export default function Compose() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const userId = getUserId();
  const profile = getStoredProfile();
  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [tab, setTab] = useState<Tab>("initial");
  const [tone, setTone] = useState<(typeof TONES)[number]>("direct");
  const [subjects, setSubjects] = useState<Record<Tab, string>>({
    initial: "",
    followup1: "",
    followup2: "",
  });
  const [bodies, setBodies] = useState<Record<Tab, string>>({
    initial: "",
    followup1: "",
    followup2: "",
  });
  const [validation, setValidation] = useState<Validation | null>(null);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [sent, setSent] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!userId || !id) {
      navigate("/login", { replace: true });
      return;
    }
    let active = true;
    getDossier(userId, id)
      .then((data) => {
        if (active) setDossier(data);
      })
      .catch((err: unknown) => {
        if (active)
          setError(err instanceof Error ? err.message : "Could not load dossier.");
      });
    return () => {
      active = false;
    };
  }, [id, userId, navigate]);

  useEffect(() => {
    if (!userId || !id || !dossier) return;
    let active = true;
    getDraft(userId, id, tone)
      .then((draft) => {
        if (!active) return;
        setSubjects((prev) => ({
          ...prev,
          initial: draft.subject,
          followup1: prev.followup1 || `Re: ${draft.subject}`,
          followup2: prev.followup2 || `Re: ${draft.subject}`,
        }));
        setBodies((prev) => ({
          ...prev,
          initial: draft.body,
          followup1: prev.followup1 || bumpBody(dossier, draft.role, ""),
          followup2:
            prev.followup2 || bumpBody(dossier, draft.role, " once more"),
        }));
      })
      .catch((err: unknown) => {
        if (active)
          setError(err instanceof Error ? err.message : "Could not load draft.");
      });
    return () => {
      active = false;
    };
  }, [userId, id, tone, dossier]);

  const body = bodies[tab];
  const subject = subjects[tab];

  useEffect(() => {
    if (!userId || !id || !body) {
      setValidation(null);
      return;
    }
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      validateDraft(userId, id, body)
        .then(setValidation)
        .catch(() => setValidation(null));
    }, 250);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [userId, id, body]);

  if (error) {
    return (
      <div className="page-head">
        <p className="error">{error}</p>
        <Link className="button small" to="/matches">
          Back to matches
        </Link>
      </div>
    );
  }

  if (!dossier) return <p className="muted">Loading composer...</p>;

  const wordCount = body ? body.split(/\s+/).filter(Boolean).length : 0;

  async function handleSave() {
    if (!userId || !id) return;
    setError("");
    try {
      const res = await saveOutreach({
        user_id: userId,
        startup_id: id,
        subject,
        body,
        tone,
        status: "to_contact",
      });
      setSavedId(res.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save draft.");
    }
  }

  async function handleConfirmSent() {
    if (!userId || !id) return;
    try {
      let rowId = savedId;
      if (!rowId) {
        const res = await saveOutreach({
          user_id: userId,
          startup_id: id,
          subject,
          body,
          tone,
          status: "to_contact",
        });
        rowId = res.id;
        setSavedId(rowId);
      }
      if (tab === "initial") {
        await patchOutreach(rowId, { status: "contacted" });
      } else {
        await patchOutreach(rowId, { status: "contacted", followup: true });
      }
      setSent(true);
      setConfirming(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark as sent.");
    }
  }

  return (
    <div className="compose">
      <Link className="back" to={`/startup/${dossier.id}`}>
        Back to dossier
      </Link>
      <header className="page-head">
        <p className="eyebrow">
          Write to {dossier.founder_name} at {dossier.name}
        </p>
        <h1>Write a grounded note.</h1>
      </header>

      <div className="tabs" role="tablist" aria-label="Email version">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`tab${tab === t.id ? " is-active" : ""}`}
            onClick={() => {
              setTab(t.id);
              setConfirming(false);
              setSent(false);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="tone-row" role="group" aria-label="Tone">
        <span className="label">Tone</span>
        {TONES.map((t) => (
          <button
            key={t}
            type="button"
            className={`chip-toggle${tone === t ? " is-active" : ""}`}
            aria-pressed={tone === t}
            onClick={() => setTone(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <label className="field">
        <span className="label">Subject</span>
        <input
          data-testid="compose-subject"
          value={subject}
          onChange={(event) =>
            setSubjects((prev) => ({ ...prev, [tab]: event.target.value }))
          }
        />
      </label>

      <label className="field">
        <div className="label-row">
          <span className="label">Body</span>
          <WordMeter count={wordCount} />
        </div>
        <textarea
          data-testid="compose-body"
          rows={14}
          value={body}
          onChange={(event) =>
            setBodies((prev) => ({ ...prev, [tab]: event.target.value }))
          }
        />
      </label>

      {validation && (
        <div className="lint" aria-live="polite">
          {!validation.ok && validation.blocked_tokens.length > 0 && (
            <p className="error" data-testid="blocked-tokens">
              Ungrounded: {validation.blocked_tokens.join(", ")}
            </p>
          )}
          {!validation.ok && validation.spam_hits.length > 0 && (
            <p className="error" data-testid="spam-hits">
              Spam phrasing: {validation.spam_hits.join(", ")}
            </p>
          )}
          {validation.ok && (
            <p className="lint-ok" data-testid="lint-ok">
              Grounded. No invented facts or spam phrasing.
            </p>
          )}
        </div>
      )}

      <div className="compose-actions">
        <button type="button" className="button small ghost" onClick={handleSave}>
          Save draft
        </button>
        {savedId && !confirming && !sent && (
          <span className="muted">Draft saved.</span>
        )}
      </div>

      <section className="panel">
        <h2>Test send</h2>
        <GmailLink
          to={profile?.email ?? ""}
          founder={dossier.founder_name}
          startup={dossier.name}
          subject={subject}
          body={body}
        />
        {!confirming && !sent && (
          <button
            type="button"
            className="button small"
            data-testid="confirm-opened"
            onClick={() => setConfirming(true)}
          >
            I opened the test send
          </button>
        )}
        {confirming && (
          <div className="confirm-row">
            <p>Did the draft open in your email app addressed to yourself?</p>
            <button
              type="button"
              className="button small"
              data-testid="confirm-sent"
              onClick={handleConfirmSent}
            >
              Yes, mark as contacted
            </button>
            <button
              type="button"
              className="button small ghost"
              onClick={() => setConfirming(false)}
            >
              Not yet
            </button>
          </div>
        )}
        {sent && (
          <p className="lint-ok">
            Marked as contacted. <Link to="/tracker">See the tracker</Link>.
          </p>
        )}
      </section>
    </div>
  );
}
