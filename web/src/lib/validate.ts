import type { ProfilePayload } from "./profile";

export type FormState = {
  name: string;
  email: string;
  resume_text: string;
  education: string;
  companies: string;
  skills: string[];
  interests: string[];
  target_role: string;
  experience: string;
  cities: string[];
  stages: string[];
  github: string;
  portfolio: string;
  linkedin: string;
};

export type FormErrors = Partial<Record<keyof FormState, string>>;

export function emptyForm(): FormState {
  return {
    name: "",
    email: "",
    resume_text: "",
    education: "",
    companies: "",
    skills: [],
    interests: [],
    target_role: "",
    experience: "",
    cities: [],
    stages: [],
    github: "",
    portfolio: "",
    linkedin: "",
  };
}

export function validateForm(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!form.name.trim()) errors.name = "Add your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = "Add a valid email.";
  }
  if (form.resume_text.trim().length < 100) {
    errors.resume_text = "Add at least 100 characters of resume text.";
  }
  if (form.skills.length < 2) errors.skills = "Pick at least two skills.";
  if (!form.target_role) errors.target_role = "Pick a target role.";
  if (!form.experience) errors.experience = "Pick your experience.";
  if (form.cities.length < 1) errors.cities = "Pick at least one city.";
  if (form.interests.length < 1) errors.interests = "Pick at least one sector.";
  return errors;
}

export function toPayload(form: FormState): ProfilePayload {
  return {
    name: form.name.trim(),
    email: form.email.trim(),
    resume_text: form.resume_text,
    profile: {
      education: form.education.trim(),
      companies: form.companies
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
      skills: form.skills,
      interests: form.interests,
      target_role: form.target_role,
      experience: form.experience,
      cities: form.cities,
      stages: form.stages,
      links: {
        github: form.github.trim(),
        portfolio: form.portfolio.trim(),
        linkedin: form.linkedin.trim(),
      },
    },
  };
}
