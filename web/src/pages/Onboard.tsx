import {
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { saveProfile } from "../lib/api";
import { extractPdfText } from "../lib/pdf";
import {
  CITIES,
  EXPERIENCE,
  SECTORS,
  SKILLS,
  STAGES,
  TARGET_ROLES,
  getStoredProfile,
  setStoredProfile,
  setUserId,
} from "../lib/profile";
import {
  emptyForm,
  toPayload,
  validateForm,
  type FormErrors,
  type FormState,
} from "../lib/validate";

function factsFromText(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const name = (lines[0] ?? "").replace(/[^A-Za-z .'-]/g, "").trim();
  const email =
    text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0] ?? "";
  const github =
    text.match(/https?:\/\/(?:www\.)?github\.com\/[^\s)>\]]+/i)?.[0] ?? "";
  const linkedin =
    text.match(/https?:\/\/(?:www\.)?linkedin\.com\/[^\s)>\]]+/i)?.[0] ?? "";
  const urls = text.match(/https?:\/\/[^\s)>\]]+/gi) ?? [];
  const portfolio =
    urls.find(
      (url) =>
        url !== github && url !== linkedin && !/medium\.com|substack\.com/i.test(url),
    ) ?? "";
  const lowered = text.toLowerCase();
  const skills = SKILLS.filter((skill) => {
    const needle = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9+#])${needle}(?![a-z0-9+#])`).test(lowered);
  });
  return { name, email, github, linkedin, portfolio, skills };
}

function ChipGroup({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="chip-picker" role="group" aria-label={label}>
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              className={`chip-toggle${active ? " is-active" : ""}`}
              aria-pressed={active}
              onClick={() => onToggle(option)}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Onboard() {
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(() => {
    const base = emptyForm();
    const stored = getStoredProfile();
    if (stored) {
      base.name = stored.name;
      base.email = stored.email;
    }
    return base;
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [fileError, setFileError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function toggle(
    key: "skills" | "interests" | "cities" | "stages",
    value: string,
  ) {
    setForm((prev) => {
      const list = prev[key];
      return {
        ...prev,
        [key]: list.includes(value)
          ? list.filter((item) => item !== value)
          : [...list, value],
      };
    });
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setFileError("Choose a PDF file, or paste your resume text below.");
      return;
    }
    setFileError("");
    setPdfBusy(true);
    try {
      const text = await extractPdfText(file);
      if (!text.trim()) {
        throw new Error(
          "No text found in this PDF. Paste your resume text instead.",
        );
      }
      const facts = factsFromText(text);
      setForm((prev) => ({
        ...prev,
        resume_text: text,
        name: prev.name || facts.name,
        email: prev.email || facts.email,
        github: prev.github || facts.github,
        portfolio: prev.portfolio || facts.portfolio,
        linkedin: prev.linkedin || facts.linkedin,
        skills: Array.from(new Set([...prev.skills, ...facts.skills])),
      }));
      setErrors((prev) => ({
        ...prev,
        resume_text: undefined,
        name: undefined,
        email: undefined,
        skills: undefined,
      }));
    } catch (error) {
      setFileError(
        error instanceof Error ? error.message : "Could not read that PDF.",
      );
    } finally {
      setPdfBusy(false);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    void handleFile(event.dataTransfer.files[0]);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validateForm(form);
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSubmitError("");
    setBusy(true);
    try {
      const payload = toPayload(form);
      const { id } = await saveProfile(payload);
      setUserId(id);
      setStoredProfile(payload);
      navigate("/matches");
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Could not save your profile.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="onboard">
      <header className="page-head">
        <p className="eyebrow">Step 1 of 3</p>
        <h1>Start with your resume.</h1>
        <p className="lede">
          We read your PDF in the browser, pull the facts, and match you with
          Indian startups that have live roles. Everything stays editable.
        </p>
      </header>

      <form className="form" onSubmit={onSubmit} noValidate>
        <section className="form-section">
          <h2>Resume</h2>
          <div
            className="dropzone"
            role="button"
            tabIndex={0}
            onClick={() => fileInput.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInput.current?.click();
              }
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={onDrop}
          >
            <strong>{pdfBusy ? "Reading PDF..." : "Drop your resume PDF"}</strong>
            <span className="muted">or click to choose a file</span>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,.pdf"
              data-testid="resume-file"
              hidden
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
          </div>
          {fileError && <p className="error">{fileError}</p>}

          <label className="field">
            <span className="label">Resume text</span>
            <textarea
              data-testid="resume-text"
              rows={9}
              value={form.resume_text}
              onChange={(event) => update("resume_text", event.target.value)}
              placeholder="Paste your resume text here if you do not have a PDF."
            />
          </label>
          {errors.resume_text && (
            <p className="error">{errors.resume_text}</p>
          )}
        </section>

        <section className="form-section">
          <h2>About you</h2>
          <div className="grid-2">
            <label className="field">
              <span className="label">Name</span>
              <input
                data-testid="name"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                autoComplete="name"
              />
              {errors.name && <p className="error">{errors.name}</p>}
            </label>
            <label className="field">
              <span className="label">Email</span>
              <input
                data-testid="email"
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                autoComplete="email"
              />
              {errors.email && <p className="error">{errors.email}</p>}
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span className="label">Education</span>
              <input
                value={form.education}
                onChange={(event) => update("education", event.target.value)}
                placeholder="B.Tech Computer Science, VIT"
              />
            </label>
            <label className="field">
              <span className="label">Companies (comma separated)</span>
              <input
                value={form.companies}
                onChange={(event) => update("companies", event.target.value)}
                placeholder="Acme Labs, Intern"
              />
            </label>
          </div>
        </section>

        <section className="form-section">
          <h2>Skills</h2>
          <ChipGroup
            label="Pick the skills you can defend in an interview (at least two)"
            options={SKILLS}
            selected={form.skills}
            onToggle={(value) => toggle("skills", value)}
          />
          {errors.skills && <p className="error">{errors.skills}</p>}
        </section>

        <section className="form-section">
          <h2>What you want</h2>
          <div className="grid-2">
            <label className="field">
              <span className="label">Target role</span>
              <select
                value={form.target_role}
                onChange={(event) => update("target_role", event.target.value)}
              >
                <option value="">Pick a role</option>
                {TARGET_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              {errors.target_role && (
                <p className="error">{errors.target_role}</p>
              )}
            </label>
            <label className="field">
              <span className="label">Experience</span>
              <select
                value={form.experience}
                onChange={(event) => update("experience", event.target.value)}
              >
                <option value="">Pick experience</option>
                {EXPERIENCE.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
              {errors.experience && (
                <p className="error">{errors.experience}</p>
              )}
            </label>
          </div>
          <ChipGroup
            label="Cities"
            options={CITIES}
            selected={form.cities}
            onToggle={(value) => toggle("cities", value)}
          />
          {errors.cities && <p className="error">{errors.cities}</p>}
          <ChipGroup
            label="Sectors you care about"
            options={SECTORS}
            selected={form.interests}
            onToggle={(value) => toggle("interests", value)}
          />
          {errors.interests && <p className="error">{errors.interests}</p>}
          <ChipGroup
            label="Company stages"
            options={STAGES}
            selected={form.stages}
            onToggle={(value) => toggle("stages", value)}
          />
        </section>

        <section className="form-section">
          <h2>Links</h2>
          <div className="grid-3">
            <label className="field">
              <span className="label">GitHub</span>
              <input
                value={form.github}
                onChange={(event) => update("github", event.target.value)}
                placeholder="https://github.com/you"
              />
            </label>
            <label className="field">
              <span className="label">Portfolio</span>
              <input
                value={form.portfolio}
                onChange={(event) => update("portfolio", event.target.value)}
                placeholder="https://you.dev"
              />
            </label>
            <label className="field">
              <span className="label">LinkedIn</span>
              <input
                value={form.linkedin}
                onChange={(event) => update("linkedin", event.target.value)}
                placeholder="https://linkedin.com/in/you"
              />
            </label>
          </div>
        </section>

        {submitError && <p className="error">{submitError}</p>}

        <div className="form-actions">
          <button className="button" type="submit" disabled={busy}>
            {busy ? "Saving..." : "See matches"}
          </button>
          <span className="muted">No account, no upload to a server for parsing.</span>
        </div>
      </form>
    </div>
  );
}
