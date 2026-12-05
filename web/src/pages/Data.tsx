import { Link } from "react-router-dom";

export default function Data() {
  return (
    <div className="page-head">
      <p className="eyebrow">Data</p>
      <h1>Where the jobs come from.</h1>
      <p className="lede">The data page is built in the next phase.</p>
      <Link className="button small" to="/matches">
        Back to matches
      </Link>
    </div>
  );
}
