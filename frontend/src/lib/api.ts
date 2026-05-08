import { useAuthStore } from "@/stores/auth";

export const API_BASE_URL = (import.meta as unknown as { env: Record<string, string> }).env.VITE_API_URL ?? "http://localhost:8000";

export type ClaimStatus = "draft" | "processing" | "review" | "complete";
export type ProcessingStatus = "pending" | "processing" | "completed" | "failed";
export type FileType = "damage_photo" | "police_report" | "medical_record" | "estimate" | "other";

export interface User {
  id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  company_name?: string | null;
  is_active: boolean;
  is_verified: boolean;
}

export interface Claim {
  id: string;
  claim_number: string;
  insured_name: string;
  date_of_loss?: string | null;
  policy_number?: string | null;
  vehicle_year?: number | null;
  vehicle_make?: string | null;
  vehicle_model?: string | null;
  vehicle_vin?: string | null;
  claim_status: ClaimStatus;
  ai_summary?: string | null;
  total_estimated_cost?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClaimFile {
  id: string;
  claim_id: string;
  file_name: string;
  file_type: FileType;
  mime_type?: string | null;
  file_size?: number | null;
  processing_status: ProcessingStatus;
  extracted_text?: string | null;
  ai_analysis?: Record<string, unknown> | null;
  created_at: string;
  download_url?: string | null;
}

export interface DamageAssessment {
  id: string;
  claim_id: string;
  claim_file_id: string;
  damaged_area: string;
  damage_type: string;
  severity_score: number;
  damage_description?: string | null;
  repair_or_replace: "repair" | "replace" | "inspect_further";
  estimated_cost?: string | null;
  confidence_score?: string | null;
  created_at: string;
}

export interface ClaimDetail extends Claim {
  files: ClaimFile[];
  damage_assessments: DamageAssessment[];
}

export interface ClaimListResponse {
  items: Claim[];
  total: number;
  limit: number;
  offset: number;
}

export interface DashboardStats {
  total_claims: number;
  processing_claims: number;
  review_claims: number;
  complete_claims: number;
  completed_this_month: number;
  avg_processing_minutes?: number | null;
  est_value_pipeline?: number | null;
  processed_today: number;
}

export interface ApiErrorBody {
  detail?: unknown;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: ApiErrorBody
  ) {
    super(message);
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let body: ApiErrorBody | undefined;
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      body = undefined;
    }
    const message =
      typeof body?.detail === "string" ? body.detail : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, body);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  return parseResponse<T>(response);
}

export const api = {
  async login(email: string, password: string) {
    const body = new URLSearchParams();
    body.set("username", email);
    body.set("password", password);
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body
    });
    return parseResponse<{ access_token: string; token_type: string }>(response);
  },
  register(payload: { email: string; password: string; company_name?: string; first_name?: string; last_name?: string }) {
    return request<User>("/auth/register", { method: "POST", body: JSON.stringify(payload) });
  },
  me() {
    return request<User>("/auth/me");
  },
  updateMe(payload: Partial<User> & { password?: string }) {
    return request<User>("/auth/me", { method: "PATCH", body: JSON.stringify(payload) });
  },
  stats() {
    return request<DashboardStats>("/dashboard/stats");
  },
  claims(params?: { status?: ClaimStatus; limit?: number; offset?: number }) {
    const search = new URLSearchParams();
    if (params?.status) search.set("status", params.status);
    if (params?.limit) search.set("limit", String(params.limit));
    if (params?.offset) search.set("offset", String(params.offset));
    const suffix = search.toString() ? `?${search}` : "";
    return request<ClaimListResponse>(`/claims${suffix}`);
  },
  createClaim(payload: Partial<Claim>) {
    return request<Claim>("/claims", { method: "POST", body: JSON.stringify(payload) });
  },
  claim(id: string) {
    return request<ClaimDetail>(`/claims/${id}`);
  },
  updateClaim(id: string, payload: Partial<Claim>) {
    return request<ClaimDetail>(`/claims/${id}`, { method: "PUT", body: JSON.stringify(payload) });
  },
  deleteClaim(id: string) {
    return request<void>(`/claims/${id}`, { method: "DELETE" });
  },
  submitForProcessing(id: string) {
    return request<ClaimDetail>(`/claims/${id}/submit-for-processing`, { method: "POST" });
  },
  deleteFile(claimId: string, fileId: string) {
    return request<void>(`/claims/${claimId}/files/${fileId}`, { method: "DELETE" });
  },
  async uploadFiles(claimId: string, files: File[], onProgress: (progress: number) => void) {
    const token = useAuthStore.getState().token;
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    return new Promise<ClaimFile[]>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE_URL}/claims/${claimId}/upload`);
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onload = () => {
        try {
          const response = new Response(xhr.responseText, { status: xhr.status });
          parseResponse<ClaimFile[]>(response).then(resolve).catch(reject);
        } catch (error) {
          reject(error);
        }
      };
      xhr.onerror = () => reject(new ApiError("Upload failed", xhr.status || 500));
      xhr.send(formData);
    });
  },
  async downloadBlob(path: string) {
    const token = useAuthStore.getState().token;
    const headers = new Headers();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    const response = await fetch(`${API_BASE_URL}${path}`, { headers });
    if (!response.ok) throw new ApiError("Download failed", response.status);
    return response.blob();
  }
};

