const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface FetchOptions extends RequestInit {
  token?: string | null;
}

async function apiFetch<T = any>(
  path: string,
  opts: FetchOptions = {}
): Promise<T> {
  const { token, headers: extraHeaders, ...rest } = opts;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(extraHeaders as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API}${path}`, { headers, ...rest });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `API error ${res.status}`);
  }
  if (res.status === 204) return {} as T;
  return res.json();
}

// ── Auth ──
export const authApi = {
  register: (data: any) =>
    apiFetch("/api/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify(data) }),
  me: (token: string) => apiFetch("/api/auth/me", { token }),
  updateMe: (token: string, data: any) =>
    apiFetch("/api/auth/me", { method: "PUT", body: JSON.stringify(data), token }),
};

// ── Institutions ──
export const institutionApi = {
  list: () => apiFetch("/api/institutions"),
};

// ── Companies ──
export const companyApi = {
  list: () => apiFetch("/api/companies"),
};

// ── Campaigns ──
export const campaignApi = {
  list: (token: string, status?: string) =>
    apiFetch(`/api/campaigns${status ? `?status=${status}` : ""}`, { token }),
  get: (token: string, id: number) => apiFetch(`/api/campaigns/${id}`, { token }),
  create: (token: string, data: any) =>
    apiFetch("/api/campaigns", { method: "POST", body: JSON.stringify(data), token }),
  update: (token: string, id: number, data: any) =>
    apiFetch(`/api/campaigns/${id}`, { method: "PUT", body: JSON.stringify(data), token }),
  delete: (token: string, id: number) =>
    apiFetch(`/api/campaigns/${id}`, { method: "DELETE", token }),
};

// ── Blocks / Pipeline ──
export const blockApi = {
  types: () => apiFetch("/api/block-types"),
  list: (token: string, campaignId: number) =>
    apiFetch(`/api/campaigns/${campaignId}/blocks`, { token }),
  add: (token: string, campaignId: number, data: any) =>
    apiFetch(`/api/campaigns/${campaignId}/blocks`, { method: "POST", body: JSON.stringify(data), token }),
  update: (token: string, blockId: number, data: any) =>
    apiFetch(`/api/blocks/${blockId}`, { method: "PUT", body: JSON.stringify(data), token }),
  delete: (token: string, blockId: number) =>
    apiFetch(`/api/blocks/${blockId}`, { method: "DELETE", token }),
  reorder: (token: string, campaignId: number, blockIds: number[]) =>
    apiFetch(`/api/campaigns/${campaignId}/blocks/reorder`, {
      method: "POST", body: JSON.stringify({ block_ids: blockIds }), token,
    }),
  applyPreset: (token: string, campaignId: number, presetName: string) =>
    apiFetch(`/api/campaigns/${campaignId}/blocks/preset`, {
      method: "POST", body: JSON.stringify({ preset_name: presetName }), token,
    }),
  presets: () => apiFetch("/api/presets"),
};

// ── Applications ──
export const applicationApi = {
  apply: (token: string, campaignId: number) =>
    apiFetch(`/api/campaigns/${campaignId}/apply`, { method: "POST", token }),
  listForCampaign: (token: string, campaignId: number) =>
    apiFetch(`/api/campaigns/${campaignId}/applications`, { token }),
  myApplications: (token: string) => apiFetch("/api/my-applications", { token }),
  score: (token: string, appId: number, data: any) =>
    apiFetch(`/api/applications/${appId}/score`, { method: "POST", body: JSON.stringify(data), token }),
  getScores: (token: string, appId: number) =>
    apiFetch(`/api/applications/${appId}/scores`, { token }),
  updateStatus: (token: string, appId: number, newStatus: string) =>
    apiFetch(`/api/applications/${appId}/status?new_status=${newStatus}`, { method: "PUT", token }),
};

// ── Leaderboard ──
export const leaderboardApi = {
  get: (token: string, campaignId: number) =>
    apiFetch(`/api/campaigns/${campaignId}/leaderboard`, { token }),
};

// ── Assessments ──
export const assessmentApi = {
  create: (token: string, data: any) =>
    apiFetch("/api/assessments", { method: "POST", body: JSON.stringify(data), token }),
  aiGenerate: (token: string, data: { title: string; campaign_id: number; num_questions?: number; difficulty?: string; assessment_type?: string; duration_minutes?: number }) =>
    apiFetch("/api/assessments/ai-generate", { method: "POST", body: JSON.stringify(data), token }),
  listForCampaign: (token: string, campaignId: number) =>
    apiFetch(`/api/campaigns/${campaignId}/assessments`, { token }),
  get: (token: string, id: number) => apiFetch(`/api/assessments/${id}`, { token }),
  submit: (token: string, id: number, data: any) =>
    apiFetch(`/api/assessments/${id}/submit`, { method: "POST", body: JSON.stringify(data), token }),
  submissions: (token: string, id: number) =>
    apiFetch(`/api/assessments/${id}/submissions`, { token }),
};

// ── Interviews ──
export const interviewApi = {
  createSlot: (token: string, data: any) =>
    apiFetch("/api/interview-slots", { method: "POST", body: JSON.stringify(data), token }),
  listSlots: (token: string, campaignId: number) =>
    apiFetch(`/api/campaigns/${campaignId}/interview-slots`, { token }),
  book: (token: string, slotId: number) =>
    apiFetch(`/api/interview-slots/${slotId}/book`, { method: "POST", token }),
  cancelBooking: (token: string, bookingId: number) =>
    apiFetch(`/api/interview-bookings/${bookingId}`, { method: "DELETE", token }),
};

// ── Student ──
export const studentApi = {
  profile: (token: string) => apiFetch("/api/student/profile", { token }),
  updateProfile: (token: string, data: any) =>
    apiFetch("/api/student/profile", { method: "PUT", body: JSON.stringify(data), token }),
  recommendations: (token: string) => apiFetch("/api/student/recommendations", { token }),
  prediction: (token: string) => apiFetch("/api/student/prediction", { token }),
  assessments: (token: string) => apiFetch("/api/student/assessments", { token }),
  interviewSlots: (token: string) => apiFetch("/api/student/interview-slots", { token }),
  uploadResume: async (token: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API}/api/student/resume-upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || `Upload failed ${res.status}`);
    }
    return res.json();
  },
  skillGap: (token: string, campaignId: number) =>
    apiFetch(`/api/student/skill-gap/${campaignId}`, { token }),
  resumeAnalysis: (token: string) =>
    apiFetch("/api/student/resume-analysis", { token }),
};

// ── Notifications ──
export const notificationApi = {
  list: (token: string, unreadOnly?: boolean) =>
    apiFetch(`/api/notifications${unreadOnly ? "?unread_only=true" : ""}`, { token }),
  markRead: (token: string, id: number) =>
    apiFetch(`/api/notifications/${id}/read`, { method: "PUT", token }),
  markAllRead: (token: string) =>
    apiFetch("/api/notifications/read-all", { method: "PUT", token }),
};

// ── Analytics ──
export const analyticsApi = {
  overview: (token: string) => apiFetch("/api/analytics/overview", { token }),
  departments: (token: string) => apiFetch("/api/analytics/departments", { token }),
  campaign: (token: string, id: number) => apiFetch(`/api/analytics/campaign/${id}`, { token }),
};

// ── Admin ──
export const adminApi = {
  users: (token: string, role?: string) =>
    apiFetch(`/api/admin/users${role ? `?role=${role}` : ""}`, { token }),
  updateUser: (token: string, userId: number, data: any) =>
    apiFetch(`/api/admin/users/${userId}`, { method: "PUT", body: JSON.stringify(data), token }),
  auditLogs: (token: string, limit?: number) =>
    apiFetch(`/api/admin/audit-logs${limit ? `?limit=${limit}` : ""}`, { token }),
  stats: (token: string) => apiFetch("/api/admin/stats", { token }),
  // Institution CRUD
  createInstitution: (token: string, data: any) =>
    apiFetch("/api/admin/institutions", { method: "POST", body: JSON.stringify(data), token }),
  updateInstitution: (token: string, id: number, data: any) =>
    apiFetch(`/api/admin/institutions/${id}`, { method: "PUT", body: JSON.stringify(data), token }),
  deleteInstitution: (token: string, id: number) =>
    apiFetch(`/api/admin/institutions/${id}`, { method: "DELETE", token }),
  // Company CRUD
  createCompany: (token: string, data: any) =>
    apiFetch("/api/admin/companies", { method: "POST", body: JSON.stringify(data), token }),
  updateCompany: (token: string, id: number, data: any) =>
    apiFetch(`/api/admin/companies/${id}`, { method: "PUT", body: JSON.stringify(data), token }),
  deleteCompany: (token: string, id: number) =>
    apiFetch(`/api/admin/companies/${id}`, { method: "DELETE", token }),
};

export const feedbackApi = {
  submit: (token: string, data: { rating: number; category: string; message: string }) =>
    apiFetch("/api/feedback", { method: "POST", body: JSON.stringify(data), token }),
  list: (token: string) => apiFetch("/api/feedback", { token }),
  stats: (token: string) => apiFetch("/api/feedback/stats", { token }),
};

// ── Recruiter Extras ──
export const recruiterApi = {
  generateJd: (token: string, data: { role_title: string; company_name: string; skills?: string; package?: string; extra_notes?: string }) =>
    apiFetch("/api/recruiter/generate-jd", { method: "POST", body: JSON.stringify(data), token }),
  candidateScores: (token: string, campaignId: number) =>
    apiFetch(`/api/recruiter/campaigns/${campaignId}/candidate-scores`, { token }),
  interviewFeedback: (token: string, data: any) =>
    apiFetch("/api/recruiter/interview-feedback", { method: "POST", body: JSON.stringify(data), token }),
  analytics: (token: string) => apiFetch("/api/recruiter/analytics", { token }),
  bulkSelect: (token: string, campaignId: number, data: { application_ids: number[]; status: string }) =>
    apiFetch(`/api/recruiter/campaigns/${campaignId}/bulk-select`, { method: "POST", body: JSON.stringify(data), token }),
};
