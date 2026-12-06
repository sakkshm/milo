import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import MatchCard from "../components/MatchCard";
import { getMatches, type MatchFilters, type MatchRow } from "../lib/api";
import {
  CITIES,
  SECTORS,
  STAGES,
  getStoredProfile,
  getUserId,
} from "../lib/profile";

export default function Matches() {
  const navigate = useNavigate();
  const userId = getUserId();
  const profile = getStoredProfile();
  const [filters, setFilters] = useState<MatchFilters>({ sort: "score" });
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [focused, setFocused] = useState(0);

  useEffect(() => {
    if (!userId) {
      navigate("/login", { replace: true });
      return;
    }
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      getMatches(userId, filters)
        .then((data) => {
          if (!active) return;
          setMatches(data.matches);
          setCount(data.count);
          setError("");
          setFocused(0);
        })
        .catch((err: unknown) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : "Could not load matches.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [userId, filters, navigate]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "j") {
        setFocused((index) => Math.min(index + 1, matches.length - 1));
      } else if (event.key === "k") {
        setFocused((index) => Math.max(index - 1, 0));
      } else if (event.key === "Enter" && matches[focused]) {
        navigate(`/startup/${matches[focused].startup_id}`);
      } else if (event.key === "c" && matches[focused]) {
        navigate(`/compose/${matches[focused].startup_id}`);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [matches, focused, navigate]);

  useEffect(() => {
    const cards = document.querySelectorAll<HTMLElement>(".match-card");
    cards[focused]?.scrollIntoView({ block: "nearest" });
  }, [focused]);

  function setFilter(key: keyof MatchFilters, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setFocused(0);
  }

  return (
    <div className="matches">
      <header className="page-head">
        <p className="eyebrow">{count} matches</p>
        <h1>Startups worth a note.</h1>
        <p className="lede">
          Ranked by your stack, sector, hiring, city, and stage.
          {profile ? ` Tuned for ${profile.name}.` : ""} Use j and k to move,
          Enter to open, c to write.
        </p>
      </header>

      <div className="filters" role="search">
        <label className="field search">
          <span className="label">Search</span>
          <input
            value={filters.q ?? ""}
            onChange={(event) => setFilter("q", event.target.value)}
            placeholder="Startup, founder, city"
          />
        </label>
        <label className="field">
          <span className="label">City</span>
          <select
            value={filters.city ?? ""}
            onChange={(event) => setFilter("city", event.target.value)}
          >
            <option value="">All cities</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Sector</span>
          <select
            value={filters.sector ?? ""}
            onChange={(event) => setFilter("sector", event.target.value)}
          >
            <option value="">All sectors</option>
            {SECTORS.map((sector) => (
              <option key={sector} value={sector}>
                {sector}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Stage</span>
          <select
            value={filters.stage ?? ""}
            onChange={(event) => setFilter("stage", event.target.value)}
          >
            <option value="">All stages</option>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Workplace</span>
          <select
            value={filters.workplace ?? ""}
            onChange={(event) => setFilter("workplace", event.target.value)}
          >
            <option value="">Any</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </select>
        </label>
        <label className="field">
          <span className="label">Sort</span>
          <select
            value={filters.sort ?? "score"}
            onChange={(event) => setFilter("sort", event.target.value)}
          >
            <option value="score">Score</option>
            <option value="roles">Open roles</option>
            <option value="name">Name</option>
          </select>
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      {loading && matches.length === 0 && (
        <p className="muted">Loading matches...</p>
      )}

      {!loading && matches.length === 0 && !error && (
        <div className="empty">
          <h2>No startups match these filters.</h2>
          <p>
            Clear the city or sector filter, or add another interest on your
            profile.
          </p>
          <button
            type="button"
            className="button small"
            onClick={() => setFilters({ sort: "score" })}
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="match-list">
        {matches.map((row, index) => (
          <MatchCard
            key={row.startup_id}
            row={row}
            focused={index === focused}
            onOpen={() => navigate(`/startup/${row.startup_id}`)}
            onCompose={() => navigate(`/compose/${row.startup_id}`)}
          />
        ))}
      </div>
    </div>
  );
}
