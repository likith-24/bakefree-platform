import { API_BASE_URL } from "./productService.js";

export const CUSTOMER_LOGIN_URL =
  import.meta.env.VITE_LOGIN_URL || "http://localhost:5175/sign-in";

export function redirectToRoleBasedSignIn(path = "/sign-in", search = window.location.search) {
  const signInUrl = new URL(CUSTOMER_LOGIN_URL, window.location.origin);
  const basePath = signInUrl.pathname.replace(/\/sign-in\/?$/i, "").replace(/\/$/, "");
  const targetPath = `/${String(path).replace(/^\/+/, "")}`;
  signInUrl.pathname = `${basePath}${targetPath}`.replace(/\/{2,}/g, "/");
  signInUrl.search = search || "";
  window.location.assign(signInUrl.toString());
}

let csrfToken = "";

async function fetchApi(url, options) {
  try {
    return await fetch(url, options);
  } catch (error) {
    if (error?.name === "TypeError") {
      const frontendOrigin = typeof window === "undefined" ? "your storefront" : window.location.origin;
      throw new Error(
        `Cannot reach the BakeFree API. Start the backend and confirm VITE_API_URL points to it; if it is already running, allow ${frontendOrigin} in backend CORS.`,
      );
    }
    throw error;
  }
}

export async function customerApiFetch(path, options = {}) {
  const method = String(options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  const isMutating = !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method);
  const normalizedPath = path.startsWith("/api/") ? path.slice(4) : path.startsWith("/api") ? path.slice(4) : path;
  const targetUrl = `${API_BASE_URL}${normalizedPath.startsWith("/") ? "" : "/"}${normalizedPath}`;
  if (isMutating) {
    if (!csrfToken) {
      const tokenResponse = await fetchApi(`${API_BASE_URL}/auth/csrf`, { credentials: "include" });
      if (!tokenResponse.ok) throw new Error("Could not initialize secure session. Refresh and try again.");
      csrfToken = (await tokenResponse.json()).token || "";
    }
    headers.set("X-XSRF-TOKEN", csrfToken);
  }
  let response = await fetchApi(targetUrl, { ...options, method, headers, credentials: "include" });
  if (response.status === 403 && isMutating) {
    const tokenResponse = await fetchApi(`${API_BASE_URL}/auth/csrf`, { credentials: "include" });
    if (tokenResponse.ok) {
      csrfToken = (await tokenResponse.json()).token || "";
      headers.set("X-XSRF-TOKEN", csrfToken);
      response = await fetchApi(targetUrl, { ...options, method, headers, credentials: "include" });
    }
  }
  return response;
}

export async function fetchCurrentUser({ signal } = {}) {
  const response = await fetchApi(`${API_BASE_URL}/auth/me`, {
    credentials: "include",
    signal,
  });

  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) {
    throw new Error(`User profile request returned HTTP ${response.status}`);
  }

  return response.json();
}

export async function logoutCustomer() {
  try {
    const response = await customerApiFetch("/auth/logout", { method: "POST" });

    if (!response.ok) {
      throw new Error(`Sign-out request returned HTTP ${response.status}`);
    }
  } finally {
    csrfToken = "";
  }
}

export async function requestPhoneVerification(phoneNumber) {
  return customerApiFetch("/auth/phone/verification/request", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phoneNumber }),
  }).then(readAuthResponse);
}

export async function confirmPhoneVerification(phoneNumber, otp) {
  return customerApiFetch("/auth/phone/verification/confirm", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phoneNumber, otp }),
  }).then(readAuthResponse);
}

export async function getPhoneLoginAvailability() {
  const response = await fetchApi(`${API_BASE_URL}/auth/phone/availability`, { credentials: "include" });
  return response.ok ? response.json() : { smsOtpEnabled: false };
}

export async function loginCustomer(email, password) {
  const response = await customerApiFetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
  const user = await readAuthResponse(response);
  // Spring Security can rotate the CSRF cookie after authentication.
  csrfToken = "";
  return user;
}

export async function registerCustomer(name, email, password) {
  const response = await customerApiFetch("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password }),
  });
  return readAuthResponse(response);
}

export async function createCustomerPassword(password, confirmPassword) {
  const response = await customerApiFetch("/auth/create-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password, confirmPassword }),
  });
  return readAuthResponse(response);
}

export async function verifyCustomerEmail(email, otp) {
  const response = await customerApiFetch("/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase(), otp }),
  });
  return readAuthResponse(response);
}

export async function resendCustomerVerification(email) {
  const response = await customerApiFetch("/auth/resend-verification", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
  return readAuthResponse(response);
}

export async function requestPasswordReset(email) {
  const response = await customerApiFetch("/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
  return readAuthResponse(response);
}

export async function resetCustomerPassword({ email, otp, password, confirmPassword }) {
  const response = await customerApiFetch("/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      otp,
      password,
      confirmPassword,
    }),
  });
  return readAuthResponse(response);
}

export async function requestPhoneLogin(phoneNumber) {
  const response = await customerApiFetch("/auth/phone/login/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phoneNumber }),
  });
  return readAuthResponse(response);
}

export async function verifyPhoneLogin(phoneNumber, otp) {
  const response = await customerApiFetch("/auth/phone/login/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phoneNumber, otp }),
  });
  const user = await readAuthResponse(response);
  csrfToken = "";
  return user;
}

export function getGoogleLoginUrl() {
  return `${API_BASE_URL.replace(/\/api$/, "")}/oauth2/authorization/google`;
}

async function readAuthResponse(response) {
  let body = {};
  try { body = await response.json(); } catch { /* use fallback */ }
  if (!response.ok) throw new Error(body.message || `Request failed (HTTP ${response.status})`);
  return body;
}
