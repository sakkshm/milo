import { Link } from "react-router-dom";

export default function Tracker() {
  return (
    <div className="page-head">
      <p className="eyebrow">Tracker</p>
      <h1>Every note, one place.</h1>
      <p className="lede">The tracker is built in the next phase.</p>
      <Link className="button small" to="/matches">
        Back to matches
      </Link>
    </div>
  );
}
