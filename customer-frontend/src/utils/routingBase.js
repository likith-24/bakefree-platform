/** Vite `base` path helper so the storefront can be hosted under a subpath (e.g. /bakefree/). */
const RAW_BASE = import.meta.env.BASE_URL || "/";

export const APP_BASE = RAW_BASE === "/" ? "" : RAW_BASE.replace(/\/+$/, "");

export function stripAppBase(pathname = window.location.pathname) {
  const path = String(pathname || "/");
  if (!APP_BASE) return path.replace(/\/+$/, "") || "/";
  if (path === APP_BASE || path === `${APP_BASE}/`) return "/";
  if (path.startsWith(`${APP_BASE}/`)) {
    return path.slice(APP_BASE.length).replace(/\/+$/, "") || "/";
  }
  return path.replace(/\/+$/, "") || "/";
}

export function withAppBase(path = "/") {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!APP_BASE) return normalized;
  if (normalized === "/") return `${APP_BASE}/`;
  return `${APP_BASE}${normalized}`;
}
