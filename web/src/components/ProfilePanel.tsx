import type { ProfilePayload } from "../lib/profile";

export default function ProfilePanel({
  payload,
}: {
  payload: ProfilePayload | null;
}) {
  if (!payload) {
    return (
      <aside className="panel">
        <h3>Your profile</h3>
        <p className="muted">
          No saved profile in this browser. <a href="/">Add your resume</a>.
        </p>
      </aside>
    );
  }

  const { profile } = payload;
  const links = Object.entries(profile.links).filter(([, value]) => value);

  return (
    <aside className="panel">
      <h3>Your profile</h3>
      <p className="panel-name">{payload.name}</p>
      <p className="muted">{payload.email}</p>
      <dl className="facts">
        <div>
          <dt>Target</dt>
          <dd>{profile.target_role || "Not set"}</dd>
        </div>
        <div>
          <dt>Experience</dt>
          <dd>{profile.experience || "Not set"}</dd>
        </div>
        <div>
          <dt>Cities</dt>
          <dd>{profile.cities.join(", ") || "Not set"}</dd>
        </div>
        <div>
          <dt>Skills</dt>
          <dd>{profile.skills.join(", ") || "Not set"}</dd>
        </div>
      </dl>
      {links.length > 0 && (
        <ul className="panel-links">
          {links.map(([label, url]) => (
            <li key={label}>
              <a href={url} target="_blank" rel="noreferrer">
                {label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
