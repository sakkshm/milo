import { Link, useParams } from "react-router-dom";

export default function Compose() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="page-head">
      <p className="eyebrow">Composer</p>
      <h1>Write a grounded note.</h1>
      <p className="lede">
        The composer for this startup is built in the next phase.
      </p>
      <Link className="button small" to={`/startup/${id}`}>
        Back to dossier
      </Link>
    </div>
  );
}
