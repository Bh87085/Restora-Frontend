// One place that talks to the backend: adds our token to requests and keeps it fresh.

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const TOKEN_KEY = "restora_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(status, message, detail) {
    super(message);
    this.status = status;
    // The backend's raw "detail". For some errors it is an object with a machine-readable
    // "code" and extra data (for example the new prices after a 409).
    this.detail = detail;
  }
}

export async function apiFetch(path, { method = "GET", body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Sliding session: the backend sends a fresh token once ours has aged a bit.
  const refreshed = response.headers.get("X-Refreshed-Token");
  if (refreshed) setToken(refreshed);

  if (!response.ok) {
    let message = "Something went wrong";
    let rawDetail;
    try {
      const detail = (await response.json()).detail;
      rawDetail = detail;
      if (typeof detail === "string") {
        message = detail;
      } else if (Array.isArray(detail)) {
        // Validation errors (422) arrive as a list: show each problem as "field: reason".
        message = detail
          .map((d) => `${d.loc?.slice(1).join(".") || "input"}: ${d.msg}`)
          .join("; ");
      } else if (detail && typeof detail.message === "string") {
        message = detail.message;
      }
    } catch {
      // The body was not JSON; keep the generic message.
    }
    throw new ApiError(response.status, message, rawDetail);
  }
  return response.json();
}
