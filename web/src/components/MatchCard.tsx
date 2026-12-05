import { Link } from "react-router-dom";
import type { MatchRow } from "../lib/api";
import ReasonChip from "./ReasonChip";

type Props = {
  row: MatchRow;
  focused: boolean;
  onOpen: () => void;
  onCompose: () => void;
};

export default function MatchCard({ row, focused, onOpen, onCompose }: Props) {
  return (
    <article
      className={`match-card${focused ? " is-focused" : ""}`}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter") onOpen();
      }}
      tabIndex={0}
      aria-label={`${row.name}, match score ${row.score}`}
    >
      <div className="match-top">
        <div className="score">
          <strong>{row.score}</strong>
          <span>match</span>
        </div>
        <div className="match-head">
          <h2>
            <Link
              to={`/startup/${row.startup_id}`}
              onClick={(event) => event.stopPropagation()}
            >
              {row.name}
            </Link>
          </h2>
          <p>
            {row.founder_name}
            {row.founder_role ? `, ${row.founder_role}` : ""}
          </p>
        </div>
        <span className="stage-pill">{row.stage}</span>
      </div>

      <div className="match-meta">
        <span>{row.city}</span>
        <span>{row.sector}</span>
        <span>{row.open_roles} open roles</span>
      </div>

      <ul className="reasons">
        {row.reasons.slice(0, 3).map((reason) => (
          <li key={reason}>
            <ReasonChip>{reason}</ReasonChip>
          </li>
        ))}
      </ul>

      <div className="match-actions">
        <Link
          className="button small"
          to={`/startup/${row.startup_id}`}
          onClick={(event) => event.stopPropagation()}
        >
          View dossier
        </Link>
        <button
          type="button"
          className="button small ghost"
          onClick={(event) => {
            event.stopPropagation();
            onCompose();
          }}
        >
          Write email
        </button>
      </div>
    </article>
  );
}
