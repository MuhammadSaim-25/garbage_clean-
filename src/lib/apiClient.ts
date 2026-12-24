import {
  KarachiDistrict,
  ReportCategory,
  ReportStatus,
  SanitationReport,
  Severity,
} from '../types';
import { auth } from './firebase';

export interface ApiHealthResponse {
  ok: boolean;
  service: string;
  firebaseConfigured: boolean;
  projectId: string;
  timestamp: string;
}

export interface ValidateReportResponse {
  valid: boolean;
  suggestedId?: string;
  slaHours?: number;
  sanitized?: {
    title: string;
    description: string;
    category: ReportCategory;
    severity: Severity;
    district: KarachiDistrict;
    neighborhood: string;
    landmark: string;
    reporterName: string;
    lat?: number;
    lng?: number;
  };
  errors?: string[];
}

export interface AuthMeResponse {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  isAdmin: boolean;
}

async function buildHeaders(): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Proceed unauthenticated if token refresh fails
    }
  }
  return headers;
}

export async function fetchApiHealth(): Promise<ApiHealthResponse> {
  const res = await fetch('/api/health', { headers: await buildHeaders() });
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return (await res.json()) as ApiHealthResponse;
}

export async function fetchVerifiedAuthMe(): Promise<AuthMeResponse | null> {
  if (!auth.currentUser) return null;
  const res = await fetch('/api/auth/me', { headers: await buildHeaders() });
  if (!res.ok) return null;
  return (await res.json()) as AuthMeResponse;
}

export async function validateReportWithApi(payload: {
  title: string;
  description: string;
  category: ReportCategory;
  severity: Severity;
  district: KarachiDistrict;
  neighborhood: string;
  landmark: string;
  reporterName: string;
  lat?: number;
  lng?: number;
}): Promise<ValidateReportResponse> {
  const res = await fetch('/api/reports/validate', {
    method: 'POST',
    headers: await buildHeaders(),
    body: JSON.stringify(payload),
  });
  return (await res.json()) as ValidateReportResponse;
}

export async function computeAnalyticsSummaryWithApi(
  reports: SanitationReport[]
): Promise<{
  total: number;
  resolved: number;
  open: number;
  resolutionRate: number;
  hazardsCount: number;
  byDistrict: Record<string, { total: number; open: number; resolved: number }>;
  byStatus: Record<ReportStatus, number>;
}> {
  const compact = reports.slice(0, 500).map((r) => ({
    district: r.district,
    status: r.status,
    severity: r.severity,
    category: r.category,
    upvotes: r.upvotes,
  }));
  const res = await fetch('/api/analytics/summary', {
    method: 'POST',
    headers: await buildHeaders(),
    body: JSON.stringify({ reports: compact }),
  });
  if (!res.ok) {
    throw new Error(`Analytics request failed (${res.status})`);
  }
  return await res.json();
}
