const rawApiUrl = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8080/api"
).replace(/\/+$/, "");

export const API_BASE_URL = rawApiUrl.endsWith("/api")
  ? rawApiUrl
  : `${rawApiUrl}/api`;

const PRODUCT_CACHE_KEY = "bakefree.customer.products.v1";

export function readCachedProducts() {
  try {
    const cached = JSON.parse(window.localStorage.getItem(PRODUCT_CACHE_KEY) || "null");
    const cacheAge = Date.now() - Number(cached?.savedAt);
    return Array.isArray(cached?.products) && cacheAge >= 0 && cacheAge < 24 * 60 * 60 * 1000
      ? cached.products
      : [];
  } catch {
    return [];
  }
}

export async function fetchProducts({ signal } = {}) {
  const response = await fetch(`${API_BASE_URL}/BakeryManagement`, {
    signal,
  });
  if (!response.ok) {
    throw new Error(`Product API returned HTTP ${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Expected the product API to return a JSON array.");
  }

  try {
    window.localStorage.setItem(
      PRODUCT_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), products: data }),
    );
  } catch {
    // The live catalogue remains usable when browser storage is unavailable.
  }

  return data;
}
