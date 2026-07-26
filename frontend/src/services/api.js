/* ===================================================================
   src/services/api.js – API client for Django REST backend
   =================================================================== */

const API_BASE = 'http://127.0.0.1:8000/api';

export const AuthToken = {
  getAccess: () => localStorage.getItem('access_token'),
  getRefresh: () => localStorage.getItem('refresh_token'),
  getUser: () => {
    const u = localStorage.getItem('user');
    return u ? JSON.parse(u) : null;
  },
  save: (access, refresh, user) => {
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    if (user) localStorage.setItem('user', JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  },
};

export async function apiFetch(path, options = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const headers = options.headers || {};

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  const token = AuthToken.getAccess();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let resp = await fetch(url, { ...options, headers });

  if (resp.status === 401 && AuthToken.getRefresh()) {
    const refreshed = await refreshToken();
    if (refreshed) {
      headers['Authorization'] = `Bearer ${AuthToken.getAccess()}`;
      resp = await fetch(url, { ...options, headers });
    }
  }

  return resp;
}

async function refreshToken() {
  try {
    const resp = await fetch(`${API_BASE}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: AuthToken.getRefresh() }),
    });
    if (!resp.ok) {
      AuthToken.clear();
      return false;
    }
    const data = await resp.json();
    AuthToken.save(data.access, data.refresh || AuthToken.getRefresh(), AuthToken.getUser());
    return true;
  } catch {
    AuthToken.clear();
    return false;
  }
}

export async function apiGet(path) {
  const resp = await apiFetch(path);
  if (!resp.ok) throw new ApiError(resp.status, await resp.text());
  return resp.json();
}

export async function apiPost(path, body) {
  const isForm = body instanceof FormData;
  const resp = await apiFetch(path, {
    method: 'POST',
    body: isForm ? body : JSON.stringify(body),
  });
  if (resp.status === 205) return {};
  if (!resp.ok) throw new ApiError(resp.status, await resp.text());
  return resp.json();
}

export async function apiPatch(path, body) {
  const isForm = body instanceof FormData;
  const resp = await apiFetch(path, {
    method: 'PATCH',
    body: isForm ? body : JSON.stringify(body),
  });
  if (!resp.ok) throw new ApiError(resp.status, await resp.text());
  return resp.json();
}

export async function apiDelete(path) {
  const resp = await apiFetch(path, { method: 'DELETE' });
  if (!resp.ok && resp.status !== 204) throw new ApiError(resp.status, await resp.text());
  return true;
}

export class ApiError extends Error {
  constructor(status, body) {
    super(`API ${status}`);
    this.status = status;
    try { this.data = JSON.parse(body); } catch { this.data = body; }
  }
}

/* Helpers */
export function getMediaUrl(path) {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://127.0.0.1:8000${path.startsWith('/') ? '' : '/'}${path}`;
}

export function formatDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateLong(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function timeAgo(isoStr) {
  if (!isoStr) return '';
  const seconds = Math.floor((new Date() - new Date(isoStr)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(isoStr);
}

export function getFileName(filePath) {
  if (!filePath) return '';
  const parts = filePath.split('/');
  return parts[parts.length - 1];
}

export function typeLabel(type) {
  const map = {
    note: 'Note / Document',
    youtube: 'YouTube Video',
    file: 'File Upload',
    link: 'External Link',
    assignment: 'Assignment',
  };
  return map[type] || type;
}
