export type ProfileBody = {
  education: string;
  companies: string[];
  skills: string[];
  interests: string[];
  target_role: string;
  experience: string;
  cities: string[];
  stages: string[];
  links: { github: string; portfolio: string; linkedin: string };
};

export type ProfilePayload = {
  name: string;
  email: string;
  resume_text: string;
  profile: ProfileBody;
};

export const SKILLS = [
  "Python",
  "JavaScript",
  "TypeScript",
  "Java",
  "Go",
  "C++",
  "SQL",
  "React",
  "Next.js",
  "FastAPI",
  "Django",
  "Flask",
  "Node.js",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Kafka",
  "RabbitMQ",
  "Spark",
  "Airflow",
  "dbt",
  "Pandas",
  "NumPy",
  "Machine Learning",
  "NLP",
  "LLM",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "Azure",
  "Terraform",
  "Linux",
  "gRPC",
  "Elasticsearch",
  "Distributed Systems",
  "Figma",
  "CSS",
  "Tailwind",
];

export const SECTORS = ["Fintech", "SaaS", "AI/Infra", "Consumer"];

export const CITIES = [
  "Bengaluru",
  "Delhi NCR",
  "New Delhi",
  "Noida",
  "Mumbai",
  "Pune",
  "Chennai",
  "Hyderabad",
];

export const STAGES = ["Series A", "Series B+", "Public"];

export const TARGET_ROLES = [
  "Backend/Systems",
  "Frontend",
  "Full Stack",
  "Data/ML",
  "Mobile",
  "DevOps/Infra",
  "Product",
  "Design",
];

export const EXPERIENCE = ["Intern", "Fresher 0-1y", "1-3y", "3+y"];

const KEY = "milo.user_id";
const PROFILE_KEY = "milo.profile";

export function getUserId(): string | null {
  return localStorage.getItem(KEY);
}

export function setUserId(id: string): void {
  localStorage.setItem(KEY, id);
}

export function clearUserId(): void {
  localStorage.removeItem(KEY);
}

export function getStoredProfile(): ProfilePayload | null {
  const raw = localStorage.getItem(PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ProfilePayload;
  } catch {
    return null;
  }
}

export function setStoredProfile(payload: ProfilePayload): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(payload));
}
