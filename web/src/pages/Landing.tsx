import { Relay } from "@lucasmarkes/hairline/react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDataStatus } from "../lib/api";
import { getUserId } from "../lib/profile";

type ProviderStat = { provider: string; active: number };

export default function Landing() {
  const [stats, setStats] = useState<{
    startups: number;
    jobs: number;
    providers: ProviderStat[];
  } | null>(null);
  const loggedIn = getUserId() !== null;

  useEffect(() => {
    let active = true;
    getDataStatus()
      .then((data) => {
        if (active)
          setStats({
            startups: data.startups,
            jobs: data.active_jobs,
            providers: data.per_provider,
          });
      })
      .catch(() => {
        if (active) setStats(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const maxJobs = stats?.providers[0]?.active ?? 1;

  return (
    <div className="landing">
      <div className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow">Cold email for Indian startup jobs</p>
          <h1>Find the founder. Write the note. Track the reply.</h1>
          <p className="lede">
            Add your resume, see real startups with live roles, and send a
            short email grounded in your own work.
            {stats
              ? ` ${stats.startups} startups, ${stats.jobs} open roles right now.`
              : ""}
          </p>
          <div className="landing-actions">
            {loggedIn ? (
              <Link className="button" to="/matches">
                Continue to matches
              </Link>
            ) : (
              <>
                <Link className="button" to="/login">
                  Log in to start
                </Link>
                <Link className="button ghost" to="/data">
                  See the data
                </Link>
              </>
            )}
          </div>
        </div>

        <figure className="hero-figure" aria-label="Milo lights the path from founder to note to reply">
          <Relay play intensity={0.7} label="Milo lights the path from founder to note to reply" />
          <figcaption>
            Founder <span aria-hidden="true">→</span> note <span aria-hidden="true">→</span> reply. Each hop lights up.
          </figcaption>
        </figure>
      </div>

      {stats && stats.providers.length > 0 && (
        <section className="provider-bars" aria-label="Live roles per provider">
          <p className="eyebrow small">Live from {stats.providers.length} providers</p>
          {stats.providers.map((row) => (
            <div className="bar-row" key={row.provider}>
              <span className="bar-name">{row.provider}</span>
              <span className="bar-track">
                <span
                  className="bar-fill"
                  style={{ width: `${Math.max(2, (row.active / maxJobs) * 100)}%` }}
                />
              </span>
              <span className="bar-count">{row.active}</span>
            </div>
          ))}
        </section>
      )}

      <ol className="steps">
        <li>
          <span className="step-n" aria-hidden="true">1</span>
          <div>
            <strong>Add background</strong>
            <p>Drop your resume PDF. Facts are pulled out in your browser.</p>
          </div>
        </li>
        <li>
          <span className="step-n" aria-hidden="true">2</span>
          <div>
            <strong>Meet matches</strong>
            <p>Ranked startups with live roles and the founder to write to.</p>
          </div>
        </li>
        <li>
          <span className="step-n" aria-hidden="true">3</span>
          <div>
            <strong>Send and track</strong>
            <p>A short grounded email, test-sent to yourself, then tracked.</p>
          </div>
        </li>
      </ol>
    </div>
  );
}
