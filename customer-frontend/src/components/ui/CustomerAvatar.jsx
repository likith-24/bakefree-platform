import { useEffect, useMemo, useState } from "react";
import { API_BASE_URL } from "../../services/productService.js";

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

function resolveImageUrl(value) {
  const candidate = String(value || "").trim();
  if (!candidate) return "";
  if (candidate.startsWith("/")) return `${API_ORIGIN}${candidate}`;

  try {
    const url = new URL(candidate, window.location.origin);
    if (url.protocol === "https:" || url.origin === window.location.origin) {
      return url.href;
    }
  } catch {
    // Invalid or unsafe profile URLs fall back to the local generated avatar.
  }

  return "";
}

export function CustomerAvatar({ name, profilePicture, alt, className }) {
  const initials = String(name || "B")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "") || "B";
  const imageUrl = resolveImageUrl(profilePicture);
  const fallbackUrl = useMemo(() => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8a5fe8"/><stop offset="1" stop-color="#341654"/></linearGradient></defs><rect width="96" height="96" rx="48" fill="url(#g)"/><circle cx="72" cy="18" r="3" fill="#f6dba8"/><text x="48" y="57" text-anchor="middle" font-family="Arial,sans-serif" font-size="30" font-weight="700" fill="#fff">${initials}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [initials]);
  const [src, setSrc] = useState(imageUrl || fallbackUrl);

  useEffect(() => {
    setSrc(imageUrl || fallbackUrl);
  }, [imageUrl, fallbackUrl]);

  return (
    <img
      src={src}
      alt={alt || (name ? `${name} profile` : "Customer avatar")}
      className={className}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setSrc((current) => current === fallbackUrl ? current : fallbackUrl)}
    />
  );
}
