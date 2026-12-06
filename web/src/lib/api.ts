import type { ProfilePayload } from "./profile";

export type MatchRow = {
  startup_id: string;
  name: string;
  founder_name: string;
  founder_role: string;
  city: string;
  sector: string;
  stage: string;
  score: number;
  open_roles: number;
  reasons: string[];
  last_seen: string | null;
};

export type MatchesResponse = {
  count: number;
  matches: MatchRow[];
};

export type Job = {
  id: string;
  title: string;
  location: string;
  level: string;
  workplace: string;
  apply_url: string;
  posted_at: string | null;
  first_seen: string;
};

export type Dossier = {
  id: string;
  name: string;
  domain: string;
  city: string;
  sector: string;
  stage: string;
  careers_url: string;
  founder_name: string;
  founder_role: string;
  founder_linkedin: string | null;
  founder_bio: string;
  why_picked: string;
  tech: string[];
  hiring_email_published: string | null;
  mx_ok: boolean | null;
  mx_host: string | null;
  mx_checked_at: string | null;
  last_verified: string | null;
  last_sync_status: string | null;
  score: number;
  breakdown: Record<string, number>;
  reasons: string[];
  open_roles: number;
  stack_matches: string[];
  top_roles: Job[];
  jobs: Job[];
  email: {
    pattern_guess: string;
    mx_ok: boolean | null;
    mx_host: string | null;
    mx_checked_at: string | null;
    published: string | null;
    test_mode: boolean;
    note: string;
  };
};

export type MatchFilters = {
  q?: string;
  city?: string;
  sector?: string;
  stage?: string;
  workplace?: string;
  sort?: string;
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      if (body && body.detail) {
        detail =
          typeof body.detail === "string"
            ? body.detail
            : JSON.stringify(body.detail);
      }
    } catch {
      // keep the status text
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export function saveProfile(payload: ProfilePayload): Promise<{ id: string }> {
  return request("/api/profiles", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getMatches(
  userId: string,
  filters: MatchFilters,
): Promise<MatchesResponse> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return request(
    `/api/profiles/${userId}/matches${query ? `?${query}` : ""}`,
  );
}

export function getDossier(userId: string, startupId: string): Promise<Dossier> {
  return request(
    `/api/startups/${startupId}?user_id=${encodeURIComponent(userId)}`,
  );
}

export type Draft = {
  subject: string;
  body: string;
  connection_line: string;
  role: string;
  word_count: number;
};

export type Validation = {
  word_count: number;
  word_status: string;
  blocked_tokens: string[];
  spam_hits: string[];
  ok: boolean;
};

export type OutreachRow = {
  id: string;
  startup_id: string;
  startup: string;
  founder: string;
  role: string;
  score: number;
  status: string;
  tone: string;
  subject: string | null;
  body: string | null;
  first_sent: string | null;
  followup_due: string | null;
  followup_count: number;
  reply_at: string | null;
  notes: string | null;
  due_state: string | null;
};

export type DataStatus = {
  startups: number;
  active_jobs: number;
  per_provider: { provider: string; active: number }[];
  boards: {
    startup: string;
    provider: string;
    active_roles: number;
    last_verified: string | null;
    status: string | null;
  }[];
  last_sync: string | null;
  mx_audit: {
    domain: string;
    mx_ok: boolean | null;
    mx_host: string | null;
    published: string | null;
    checked_at: string | null;
  }[];
  note: string;
};

export function getDraft(
  userId: string,
  startupId: string,
  tone: string,
): Promise<Draft> {
  return request(
    `/api/startups/${startupId}/draft?user_id=${encodeURIComponent(userId)}&tone=${encodeURIComponent(tone)}`,
  );
}

export function validateDraft(
  userId: string,
  startupId: string,
  body: string,
): Promise<Validation> {
  return request("/api/drafts/validate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ user_id: userId, startup_id: startupId, body }),
  });
}

export function saveOutreach(payload: {
  user_id: string;
  startup_id: string;
  subject: string;
  body: string;
  tone: string;
  status: string;
}): Promise<{ id: string }> {
  return request("/api/outreach", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function patchOutreach(
  id: string,
  payload: { status?: string; notes?: string; followup?: boolean },
): Promise<{ id: string }> {
  return request(`/api/outreach/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function listOutreach(userId: string): Promise<{ rows: OutreachRow[] }> {
  return request(`/api/users/${userId}/outreach`);
}

export function outreachCsvUrl(userId: string): string {
  return `/api/users/${userId}/outreach.csv`;
}

export function getDataStatus(): Promise<DataStatus> {
  return request("/api/data/status");
}
