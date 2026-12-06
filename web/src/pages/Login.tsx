import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { saveProfile } from "../lib/api";
import {
  getStoredProfile,
  setStoredProfile,
  setUserId,
  type ProfilePayload,
} from "../lib/profile";

function blankPayload(name: string, email: string): ProfilePayload {
  return {
    name,
    email,
    resume_text: "",
    profile: {
      education: "",
      companies: [],
      skills: [],
      interests: [],
      target_role: "",
      experience: "",
      cities: [],
      stages: [],
      links: { github: "", portfolio: "", linkedin: "" },
    },
  };
}

export default function Login() {
  const navigate = useNavigate();
  const stored = getStoredProfile();
  const [name, setName] = useState(stored?.name ?? "");
  const [email, setEmail] = useState(stored?.email ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Add your name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Add a valid email.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const payload = stored ?? blankPayload(name.trim(), email.trim());
      payload.name = name.trim();
      payload.email = email.trim();
      const { id } = await saveProfile(payload);
      setUserId(id);
      setStoredProfile(payload);
      navigate("/onboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not log you in.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <header className="page-head">
        <p className="eyebrow">Log in</p>
        <h1>Pick up where you left off.</h1>
        <p className="lede">
          Same email as before and your matches are waiting. New here? You go
          to step 1 next.
        </p>
      </header>

      <form className="form narrow" onSubmit={onSubmit} noValidate>
        <label className="field">
          <span className="label">Name</span>
          <input
            data-testid="login-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
          />
        </label>
        <label className="field">
          <span className="label">Email</span>
          <input
            data-testid="login-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="button" type="submit" disabled={busy}>
            {busy ? "Logging in..." : "Continue"}
          </button>
          <Link className="muted" to="/">
            Back home
          </Link>
        </div>
      </form>
    </div>
  );
}
