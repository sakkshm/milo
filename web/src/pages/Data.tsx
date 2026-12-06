import { useEffect, useState } from "react";
import { getDataStatus, type DataStatus } from "../lib/api";

function day(value: string | null) {
  return value ? new Date(value).toLocaleDateString() : "Not yet";
}

export default function Data() {
  const [status, setStatus] = useState<DataStatus | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getDataStatus()
      .then((data) => {
        if (active) setStatus(data);
      })
      .catch((err: unknown) => {
        if (active)
          setError(err instanceof Error ? err.message : "Could not load data.");
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!status) return <p className="muted">Loading data...</p>;

  return (
    <div className="data-page">
      <header className="page-head">
        <p className="eyebrow">Live ATS data</p>
        <h1>Where the jobs come from.</h1>
        <p className="lede">
          {status.startups} startups, {status.active_jobs} active India or
          remote roles. Last sync {day(status.last_sync)}.
        </p>
      </header>

      <section className="panel">
        <h2>Jobs per provider</h2>
        <table>
          <thead>
            <tr>
              <th>Provider</th>
              <th>Active roles</th>
            </tr>
          </thead>
          <tbody>
            {status.per_provider.map((row) => (
              <tr key={row.provider}>
                <td className="cap">{row.provider}</td>
                <td>{row.active}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>Boards</h2>
        <table>
          <thead>
            <tr>
              <th>Startup</th>
              <th>Provider</th>
              <th>Active roles</th>
              <th>Last verified</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {status.boards.map((row) => (
              <tr key={row.startup}>
                <td>{row.startup}</td>
                <td className="cap">{row.provider}</td>
                <td>{row.active_roles}</td>
                <td>{day(row.last_verified)}</td>
                <td>{row.status ?? "unknown"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>MX audit</h2>
        <table>
          <thead>
            <tr>
              <th>Domain</th>
              <th>MX</th>
              <th>Published inbox</th>
              <th>Checked</th>
            </tr>
          </thead>
          <tbody>
            {status.mx_audit.map((row) => (
              <tr key={row.domain}>
                <td>{row.domain}</td>
                <td>
                  {row.mx_ok ? "OK" : "Failed"}
                  {row.mx_host ? ` (${row.mx_host})` : ""}
                </td>
                <td>{row.published || "None found"}</td>
                <td>{day(row.checked_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">{status.note}</p>
      </section>
    </div>
  );
}
