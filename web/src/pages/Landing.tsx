import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDataStatus } from "../lib/api";
import { getUserId } from "../lib/profile";

export default function Landing() {
  const [stats, setStats] = useState<{ startups: number; jobs: number } | null>(
    null,
  );
  const loggedIn = getUserId() !== null;

  useEffect(() => {
    let active = true;
    getDataStatus()
      .then((data) => {
        if (active)
          setStats({ startups: data.startups, jobs: data.active_jobs });
      })
      .catch(() => {
        if (active) setStats(null);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="landing">
      <p className="eyebrow">Cold email for Indian startup jobs</p>
      <h1>Find the founder. Write the note. Track the reply.</h1>
      <p className="lede">
        Add your resume, see real startups with live roles, and send a short
        email grounded in your own work.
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

      <div className="steps">
        <div className="step">
          <strong>1. Add background</strong>
          <p>Drop your resume PDF. Facts are pulled out in your browser.</p>
        </div>
        <div className="step">
          <strong>2. Meet matches</strong>
          <p>Ranked startups with live roles and the founder to write to.</p>
        </div>
        <div className="step">
          <strong>3. Send and track</strong>
          <p>A short grounded email, test-sent to yourself, then tracked.</p>
        </div>
      </div>
    </div>
  );
}
