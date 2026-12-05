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
