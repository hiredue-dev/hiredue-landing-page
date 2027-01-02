import { getAccessToken, clearTokens } from "./tokenStore.js";

export const BACKEND_API_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL || "";

function buildUrl(path) {
  if (/^https?:\/\//.test(path)) return path;
  const base = BACKEND_API_URL.replace(/\/$/, "");
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return base + suffix;
}

function notifyLoggedOut() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("auth:loggedOut"));
  }
}

async function doFetch(path, options, withAuth) {
  const url = buildUrl(path);
  // Content-Type only when there is a body: on a GET it serves no purpose and
  // makes the cross-origin request "non-simple", costing a CORS preflight
  // round trip before every call.
  // A FormData body sets its own multipart Content-Type (with the boundary).
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(options.body && !isForm ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  if (withAuth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...options, headers });
  let body = {};
  try {
    body = await response.json();
  } catch {
    body = {};
  }

  return {
    status: response.status,
    ok: response.ok,
    success: body.success ?? response.ok,
    data: body.data ?? null,
    error: body.error ?? null,
    message: body.message ?? "",
  };
}

async function request(path, options = {}, { withAuth = true } = {}) {
  let result = await doFetch(path, options, withAuth);

  if (result.status === 401 && withAuth) {
    // Avoid pulling the entire Cognito SDK into every route through the root
    // auth provider. Token refresh is the only request path that needs it.
    const { refreshTokens } = await import("./authService.js");
    const refresh = await refreshTokens();
    if (refresh.success) {
      result = await doFetch(path, options, withAuth);
    } else {
      clearTokens();
      notifyLoggedOut();
    }
  }

  return result;
}

export const apiClient = {
  get(path, opts) {
    return request(path, { method: "GET" }, opts);
  },
  /** `opts.keepalive` lets the request finish when the page is left right after it. */
  post(path, body, opts) {
    return request(
      path,
      { method: "POST", body: JSON.stringify(body ?? {}), keepalive: !!opts?.keepalive },
      opts,
    );
  },
  patch(path, body, opts) {
    return request(
      path,
      { method: "PATCH", body: JSON.stringify(body ?? {}) },
      opts,
    );
  },
  /** multipart/form-data POST (file uploads). */
  postForm(path, formData, opts) {
    return request(path, { method: "POST", body: formData }, opts);
  },
  delete(path, opts) {
    return request(path, { method: "DELETE" }, opts);
  },
  /**
   * Perform an authenticated GET without relying on localStorage. The caller
   * supplies the access token directly (e.g. from a just-completed OAuth flow
   * where tokens haven't been persisted yet).
   */
  async fetchWithToken(path, accessToken) {
    return doFetch(
      path,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      false,
    );
  },
};
