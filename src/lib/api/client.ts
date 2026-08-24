/**
 * Nestora - Typed API Client (Phase 1 - Real DB, No Mock)
 * All requests go to /api/v1/* via httpOnly session cookie (credentials: include).
 * Tenant isolation is enforced server-side via getAuthenticatedUserId() -> membership.
 * No mockDb fallback. X-Organization-Id is propagated for logging only if set, never trusted for auth.
 */

import type { ApiResponse, ApiErrorResponse } from '@/types/api';

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
  organizationId?: string;
}

class ApiClient {
  private basePath = '/api/v1';
  private activeOrgId: string | null = null;

  public setOrganizationId(orgId: string | null) {
    this.activeOrgId = orgId;
  }

  public getOrganizationId(): string | null {
    return this.activeOrgId;
  }

  // Kept for AuthContext compatibility - no-op in cookie auth (Phase 1)
  public setAuthToken(_token: string | null) {}

  public async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { params, organizationId = this.activeOrgId ?? undefined, ...fetchOptions } = options;

    let url = `${this.basePath}${endpoint}`;
    if (params) {
      const searchParams = new URLSearchParams();
      for (const [key, val] of Object.entries(params)) {
        if (val !== undefined && val !== null) searchParams.append(key, String(val));
      }
      const qs = searchParams.toString();
      if (qs) url += `?${qs}`;
    }

    const headers = new Headers(fetchOptions.headers || {});
    headers.set('Content-Type', 'application/json');
    if (organizationId) headers.set('X-Organization-Id', organizationId);

    const response = await fetch(url, {
      ...fetchOptions,
      headers,
      credentials: 'include',
    });

    if (response.status === 429) {
      const data = (await response.json().catch(() => null)) as ApiErrorResponse | null;
      throw new Error(data?.error?.message ?? 'Too many requests. Please try again later.');
    }

    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({
        success: false,
        error: { code: 'HTTP_ERROR', message: `Server error: ${response.statusText}`, status: response.status },
        timestamp: new Date().toISOString(),
      }))) as ApiErrorResponse;
      const err = new Error(errorData.error.message || 'API request failed') as Error & { status?: number; code?: string };
      err.status = errorData.error.status;
      err.code = errorData.error.code;
      throw err;
    }

    const data = (await response.json()) as ApiResponse<T>;
    return data.data;
  }

  public get<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  public post<T>(endpoint: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'POST', body: body ? JSON.stringify(body) : undefined });
  }

  public put<T>(endpoint: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body: body ? JSON.stringify(body) : undefined });
  }

  public delete<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }
}

export const api = new ApiClient();
