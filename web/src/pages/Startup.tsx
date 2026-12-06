import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProfilePanel from "../components/ProfilePanel";
import ReasonChip from "../components/ReasonChip";
import { getDossier, type Dossier } from "../lib/api";
import { getStoredProfile, getUserId } from "../lib/profile";

type FitRow = {
  label: string;
  you: string;
  them: string;
  status: "match" | "gap" | "review";
};

function day(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "Not yet";
}

function fitRows(dossier: Dossier, skills: string[], interests: string[], cities: string[], stages: string[]): FitRow[] {
  const remote = dossier.jobs.some((job) => job.workplace === "remote");
  const has = (list: string[], value: string) =>
    list.some((item) => item.toLowerCase() === value.toLowerCase());
  return [
    {
      label: "Stack",
      you: skills.join(", ") || "Not set",
      them: dossier.tech.slice(0, 6).join(", ") || "Not listed",
      status: dossier.stack_matches.length > 0 ? "match" : "gap",
    },
    {
      label: "Sector",
      you: interests.join(", ") || "Not set",
      them: dossier.sector,
      status: has(interests, dossier.sector) ? "match" : "gap",
    },
    {
      label: "City",
      you: cities.join(", ") || "Not set",
      them: dossier.city,
      status: has(cities, dossier.city) || remote ? "match" : "gap",
    },
    {
      label: "Stage",
      you: stages.join(", ") || "Not set",
      them: dossier.stage,
      status: has(stages, dossier.stage) ? "match" : "gap",
    },
    {
      label: "Role",
      you: "Target role",
      them: dossier.top_roles[0]?.title ?? "No open roles",
      status: "review",
    },
  ];
}

export default function Startup() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const userId = getUserId();
  const profile = getStoredProfile();
  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);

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
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load this startup.");
        }
      });
    return () => {
      active = false;
    };
  }, [id, userId, navigate]);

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

  if (!dossier) {
    return <p className="muted">Loading dossier...</p>;
  }

  const body = profile?.profile;
  const rows = fitRows(
    dossier,
    body?.skills ?? [],
    body?.interests ?? [],
    body?.cities ?? [],
    body?.stages ?? [],
  );
  const visibleJobs = showAll ? dossier.jobs : dossier.jobs.slice(0, 20);

  return (
    <div className="dossier">
      <Link className="back" to="/matches">
        Back to matches
      </Link>

      <header className="dossier-head">
        <div>
          <p className="eyebrow">
            {dossier.sector} / {dossier.stage}
          </p>
          <h1>{dossier.name}</h1>
          <p className="lede">
            {dossier.founder_name}
            {dossier.founder_role ? `, ${dossier.founder_role}` : ""}.{" "}
            {dossier.city}. Verified {day(dossier.last_verified)}.
          </p>
        </div>
        <div className="dossier-score">
          <strong>{dossier.score}</strong>
          <span>match</span>
        </div>
      </header>

      <div className="dossier-actions">
        <Link className="button" to={`/compose/${dossier.id}`}>
          Write email
        </Link>
        <a className="button ghost" href={dossier.careers_url} target="_blank" rel="noreferrer">
          Careers page
        </a>
      </div>

      <div className="dossier-grid">
        <div className="dossier-main">
          <section className="panel">
            <h2>Why this startup</h2>
            <p>{dossier.why_picked || "No sourced summary yet."}</p>
            {dossier.founder_bio && (
              <p className="muted">Founder note: {dossier.founder_bio}</p>
            )}
            <div className="chips">
              {dossier.reasons.map((reason) => (
                <ReasonChip key={reason}>{reason}</ReasonChip>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2>Why you fit</h2>
            <table className="fit-table">
              <thead>
                <tr>
                  <th>Fact</th>
                  <th>You</th>
                  <th>Startup</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>{row.you}</td>
                    <td>{row.them}</td>
                    <td>
                      <span className={`status ${row.status}`}>
                        {row.status === "match"
                          ? "Match"
                          : row.status === "gap"
                            ? "Gap"
                            : "Review"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Open roles</h2>
              <span className="muted">{dossier.open_roles} active</span>
            </div>
            {visibleJobs.length === 0 ? (
              <p className="muted">No active India or remote roles right now.</p>
            ) : (
              <table className="role-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Level</th>
                    <th>Workplace</th>
                    <th>First seen</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {visibleJobs.map((job) => (
                    <tr key={job.id}>
                      <td>{job.title}</td>
                      <td className="cap">{job.level}</td>
                      <td className="cap">{job.workplace}</td>
                      <td>{day(job.first_seen)}</td>
                      <td>
                        <a href={job.apply_url} target="_blank" rel="noreferrer">
                          Apply
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!showAll && dossier.jobs.length > 20 && (
              <button
                type="button"
                className="button small ghost"
                onClick={() => setShowAll(true)}
              >
                Load more roles
              </button>
            )}
          </section>

          <section className="panel">
            <h2>Email transparency</h2>
            <dl className="facts">
              <div>
                <dt>Pattern guess</dt>
                <dd>{dossier.email.pattern_guess}</dd>
              </div>
              <div>
                <dt>MX</dt>
                <dd>
                  {dossier.email.mx_ok ? "OK" : "Failed"}
                  {dossier.email.mx_host ? ` (${dossier.email.mx_host})` : ""}
                </dd>
              </div>
              <div>
                <dt>Published inbox</dt>
                <dd>{dossier.email.published || "None found"}</dd>
              </div>
              <div>
                <dt>Checked</dt>
                <dd>{day(dossier.email.mx_checked_at)}</dd>
              </div>
            </dl>
            <p className="muted">{dossier.email.note}</p>
          </section>
        </div>

        <ProfilePanel payload={profile} />
      </div>
    </div>
  );
}
