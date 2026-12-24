import { API_BASE_URL } from "./productService.js";

export async function getAiRecommendation({ prompt, occasion, preference, maxBudget } = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(`${API_BASE_URL}/public/ai/recommend`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        prompt: prompt || "",
        occasion: occasion || "",
        preference: preference || "",
        maxBudget: maxBudget ? Number(maxBudget) : null,
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`AI recommendation service returned HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    console.warn("AI recommendation request error, returning safe fallback:", error);
    return {
      answer: "The bakery assistant is temporarily unavailable. Please try again shortly.",
      recommendations: [],
      fallback: true,
      modelUsed: "client-safe-fallback",
    };
  }
}
