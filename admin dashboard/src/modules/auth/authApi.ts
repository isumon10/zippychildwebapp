import type { AdminRole } from '../admin/rbac';
import { apiUrl } from '../apiBase';

export type AdminAccountStatus = 'active' | 'pending_activation' | 'suspended';

export interface AdminAuthUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminAccountStatus;
  createdAt: string;
  updatedAt: string;
  activatedAt?: string;
  lastLoginAt?: string;
  activationExpiresAt?: string;
  isEnvConfigured?: boolean;
}

export interface AuthStatusResponse {
  initialized: boolean;
  envLoginConfigured: boolean;
  adminCount: number;
}

export interface AuthSessionResponse {
  user: AdminAuthUser;
  token: string;
}

export class AuthApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface AdminUsersListResponse {
  users: AdminAuthUser[];
}

export interface CreateAdminUserInput {
  name: string;
  email: string;
  role: AdminRole;
  initialPassword?: string;
}

export interface CreateAdminUserResponse {
  user: AdminAuthUser;
  activationCode?: string;
}

export interface UpdateAdminUserInput {
  name?: string;
  email?: string;
  role?: AdminRole;
  status?: AdminAccountStatus;
}

export interface UpdateAdminUserResponse {
  user: AdminAuthUser;
  activationCode?: string;
}

export interface AdminActivationTriggerResponse {
  user: AdminAuthUser;
  activationCode: string;
  mode?: 'activation' | 'reset';
}

export interface DeleteAdminUserResponse {
  ok: boolean;
}

async function requestJson<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string | null;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(apiUrl(url), {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errObj = (data && typeof data === 'object' ? data : {}) as {
      code?: string;
      message?: string;
    };
    throw new AuthApiError(
      response.status,
      errObj.code || 'REQUEST_FAILED',
      errObj.message || 'Request failed.',
    );
  }

  return data as T;
}

export function fetchAuthStatus(): Promise<AuthStatusResponse> {
  return requestJson<AuthStatusResponse>('/api/auth/status');
}

export function fetchCurrentSession(token?: string | null): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/me', { token });
}

export function bootstrapSuperAdmin(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/bootstrap', {
    method: 'POST',
    body: input,
  });
}

export function loginAdmin(input: {
  email: string;
  password: string;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: input,
  });
}

export function activateAdminAccount(input: {
  email: string;
  activationCode: string;
  password: string;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/activate', {
    method: 'POST',
    body: input,
  });
}

export interface ActivationVerificationResponse {
  valid: true;
  admin: {
    name: string;
    email: string;
    role: AdminRole;
    activationExpiresAt?: string;
  };
}

export function verifyAdminActivationCode(input: {
  email: string;
  activationCode: string;
}): Promise<ActivationVerificationResponse> {
  return requestJson<ActivationVerificationResponse>('/api/auth/verify-activation', {
    method: 'POST',
    body: input,
  });
}

export function logoutAdmin(token?: string | null): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
    token,
  });
}

export function fetchAdminUsers(token: string | null): Promise<AdminUsersListResponse> {
  return requestJson<AdminUsersListResponse>('/api/admin/users', { token });
}

export function createManagedAdminUser(
  token: string | null,
  input: CreateAdminUserInput,
): Promise<CreateAdminUserResponse> {
  return requestJson<CreateAdminUserResponse>('/api/admin/users', {
    method: 'POST',
    body: input,
    token,
  });
}

export function updateManagedAdminUser(
  token: string | null,
  id: string,
  patch: UpdateAdminUserInput,
): Promise<UpdateAdminUserResponse> {
  return requestJson<UpdateAdminUserResponse>(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: patch,
    token,
  });
}

export function replaceManagedAdminUser(
  token: string | null,
  id: string,
  payload: UpdateAdminUserInput,
): Promise<UpdateAdminUserResponse> {
  return requestJson<UpdateAdminUserResponse>(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
    token,
  });
}

export function reissueAdminActivationCode(
  token: string | null,
  id: string,
): Promise<AdminActivationTriggerResponse> {
  return requestJson<AdminActivationTriggerResponse>(
    `/api/admin/users/${encodeURIComponent(id)}/reissue-activation`,
    {
      method: 'POST',
      token,
    },
  );
}

export function triggerAdminPasswordReset(
  token: string | null,
  id: string,
): Promise<AdminActivationTriggerResponse> {
  return requestJson<AdminActivationTriggerResponse>(
    `/api/admin/users/${encodeURIComponent(id)}/reset-password`,
    {
      method: 'POST',
      token,
    },
  );
}

export function deleteManagedAdminUser(
  token: string | null,
  id: string,
): Promise<DeleteAdminUserResponse> {
  return requestJson<DeleteAdminUserResponse>(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}
