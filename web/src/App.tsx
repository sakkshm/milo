import { useEffect, useState } from "react";

type Status = "checking" | "ok" | "down";

export default function App() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setStatus(data.status === "ok" ? "ok" : "down"))
      .catch(() => setStatus("down"));
  }, []);

  return (
    <div className="app">
      <header className="top">
        <a className="brand" href="/">
          Milo
        </a>
        <nav className="nav" aria-label="Main">
          <span>Matches</span>
          <span>Tracker</span>
          <span>Data</span>
        </nav>
      </header>

      <main className="hero">
        <p className="eyebrow">Cold email for Indian startup jobs</p>
        <h1>Find the founder. Write the note. Track the reply.</h1>
        <p className="lede">
          Add your resume, see real startups with live roles, and send a short
          email grounded in your own work.
        </p>
        <div className="actions">
          <button type="button" disabled>
            Upload resume
          </button>
          <span className="note">Phase 0 shell</span>
        </div>
      </main>

      <footer className="foot">
        <span data-testid="api-status">
          {status === "checking"
            ? "Checking API"
            : status === "ok"
              ? "API connected"
              : "API unavailable"}
        </span>
      </footer>
    </div>
  );
}
