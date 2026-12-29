import { useAuthStore } from '../store/authStore.js';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');

let externalTokenGetter = null;

export function setAuthTokenGetter(getter) {
  externalTokenGetter = typeof getter === 'function' ? getter : null;
}

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getApiUrl(path) {
  return `${API_BASE}${path}`;
}

export async function apiFetch(path, options = {}) {
  const { auth = false, body, headers = {}, ...rest } = options;
  const reqHeaders = { ...headers };

  if (body !== undefined && !(body instanceof FormData)) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    let token = useAuthStore.getState().token;
    if (externalTokenGetter) {
      try {
        const clerkToken = await externalTokenGetter();
        if (clerkToken) token = clerkToken;
      } catch {
        // fallback to stored token
      }
    }
    if (token) {
      reqHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let res;
  try {
    res = await fetch(getApiUrl(path), {
      ...rest,
      headers: reqHeaders,
      body: body !== undefined && typeof body !== 'string' ? JSON.stringify(body) : body,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', "Couldn't reach the server. Check your connection and try again.");
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && auth) {
      useAuthStore.getState().logout();
    }
    const errObj = data?.error || {};
    throw new ApiError(
      res.status,
      errObj.code || 'REQUEST_FAILED',
      errObj.message || 'Something went wrong. Try again.'
    );
  }

  return data;
}
