import React, { useState } from "react";
import {
  Sparkles,
  Send,
  X,
  ShoppingBag,
  Eye,
  Loader2,
  Check,
  ChefHat,
  Tag,
} from "lucide-react";
import { useCustomerAppContext } from "../../app/CustomerAppContext.jsx";
import { getAiRecommendation } from "../../services/aiService.js";
import { money } from "../../data/catalog.js";

const QUICK_PROMPTS = [
  "Best chocolate cake under ₹600?",
  "Eggless pastries or vegetarian treats?",
  "What should I order for a birthday party of 5?",
  "Light afternoon tea snacks and cookies?",
];

const PREFERENCE_OPTIONS = ["All", "Eggless", "Chocolate", "Celebration"];
const BUDGET_OPTIONS = [
  { label: "Any", value: null },
  { label: "Up to ₹400", value: 400 },
  { label: "Up to ₹800", value: 800 },
];

export function AiRecommendationDrawer() {
  const { addToCart, products, routeToProduct, setDrawer, notify } =
    useCustomerAppContext();

  const [prompt, setPrompt] = useState("");
  const [preference, setPreference] = useState("All");
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [addedItemIds, setAddedItemIds] = useState(new Set());

  async function handleAsk(userQuery = prompt, chosenPref = preference, chosenBudget = budget) {
    if (loading) return;
    const finalPrompt = (userQuery || "").trim();
    if (!finalPrompt && chosenPref === "All" && !chosenBudget) {
      notify("Please ask a question or select a preference first!");
      return;
    }

    setLoading(true);
    try {
      const res = await getAiRecommendation({
        prompt: finalPrompt,
        preference: chosenPref === "All" ? "" : chosenPref,
        maxBudget: chosenBudget,
      });
      setResponse(res);
    } catch (err) {
      console.warn("AI recommendation error:", err);
    } finally {
      setLoading(false);
    }
  }

  function handleQuickPromptClick(p) {
    setPrompt(p);
    handleAsk(p);
  }

  function handleAddToCart(item) {
    // Find the matching full product in catalog if available, or construct one
    const catalogItem = products.find((p) => String(p.id) === String(item.id)) || {
      id: item.id,
      name: item.name,
      price: item.price,
      category: item.category,
      image: item.imageUrl || "/default-avatar.png",
    };
    addToCart(catalogItem, 1);
    setAddedItemIds((prev) => new Set(prev).add(item.id));
    setTimeout(() => {
      setAddedItemIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }, 2000);
  }

  return (
    <div className="ai-drawer-content">
      <div className="drawer-heading">
        <div>
          <div className="eyebrow">
            <span /> AI BAKER ASSISTANT
          </div>
          <h2>
            What can I bake for you, <em>today?</em>
          </h2>
        </div>
        <button
          className="icon-button"
          onClick={() => setDrawer("")}
          aria-label="Close AI panel"
        >
          <X size={18} />
        </button>
      </div>

      <p className="ai-drawer-intro">
        Get instant personalized pastry recommendations, allergen & dietary
        answers, and party planning suggestions powered by BakeFree AI.
      </p>

      {/* Quick Prompt Pills */}
      <div className="ai-quick-pills">
        <span className="ai-pills-label">Popular queries:</span>
        <div className="ai-pills-scroll">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              className="ai-pill-chip"
              onClick={() => handleQuickPromptClick(qp)}
              disabled={loading}
            >
              <Sparkles size={12} />
              <span>{qp}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter Row: Dietary & Budget */}
      <div className="ai-options-row">
        <div className="ai-filter-group">
          <label>Preference:</label>
          <div className="ai-chip-group">
            {PREFERENCE_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={loading}
                className={preference === opt ? "ai-chip active" : "ai-chip"}
                onClick={() => {
                  setPreference(opt);
                  if (prompt.trim()) handleAsk(prompt, opt, budget);
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="ai-filter-group">
          <label>Budget:</label>
          <div className="ai-chip-group">
            {BUDGET_OPTIONS.map((b) => (
              <button
                key={b.label}
                type="button"
                disabled={loading}
                className={budget === b.value ? "ai-chip active" : "ai-chip"}
                onClick={() => {
                  setBudget(b.value);
                  if (prompt.trim()) handleAsk(prompt, preference, b.value);
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ask Form */}
      <form
        className="ai-input-form"
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
      >
        <div className="ai-input-wrapper">
          <input
            className="ai-input"
            type="text"
            placeholder="Ask anything... e.g. 'I want something rich, chocolatey and eggless'"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="ai-send-btn"
            disabled={loading || (!prompt.trim() && preference === "All" && budget === null)}
            aria-label="Send query"
          >
            {loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
          </button>
        </div>
      </form>

      {/* Response Display */}
      {loading && (
        <div className="ai-loading-state">
          <Loader2 size={24} className="spin" />
          <p>Asking the baker and picking fresh recommendations…</p>
        </div>
      )}

      {!loading && response && (() => {
        const displayRecommendations = response.recommendations ?? [];

        return (
          <div className="ai-response-container">
            <div className="ai-answer-bubble">
              <div className="ai-answer-header">
                <ChefHat size={16} />
                <span>Baker's Recommendation</span>
                {response.fallback && (
                  <span className="ai-badge-curated">Menu Curated</span>
                )}
              </div>
              <p className="ai-answer-text">{response.answer}</p>
            </div>

            {displayRecommendations.length > 0 && (
              <div className="ai-recommendations-list">
                <div className="ai-rec-heading">Recommended Treats:</div>
                {displayRecommendations.map((item) => (
                <div className="ai-item-card" key={item.id}>
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="ai-item-img"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="ai-item-img-placeholder">
                      <Sparkles size={20} />
                    </div>
                  )}
                  <div className="ai-item-info">
                    <div className="ai-item-top">
                      <b>{item.name}</b>
                      <span className="ai-item-price">{money(item.price)}</span>
                    </div>
                    <div className="ai-item-category">
                      <Tag size={11} /> {item.category}
                    </div>
                    {item.reason && (
                      <p className="ai-item-reason">{item.reason}</p>
                    )}
                    <div className="ai-item-actions">
                      <button
                        type="button"
                        className="ai-btn-view"
                        onClick={() => {
                          const catalogItem = products.find(
                            (p) => String(p.id) === String(item.id)
                          ) || {
                            id: item.id,
                            name: item.name,
                            price: item.price,
                            category: item.category,
                            image: item.imageUrl,
                          };
                          setDrawer("");
                          routeToProduct(catalogItem);
                        }}
                      >
                        <Eye size={13} /> View
                      </button>
                      <button
                        type="button"
                        className="ai-btn-add"
                        onClick={() => handleAddToCart(item)}
                      >
                        {addedItemIds.has(item.id) ? (
                          <>
                            <Check size={13} /> Added!
                          </>
                        ) : (
                          <>
                            <ShoppingBag size={13} /> Add to bag
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          </div>
        );
      })()}
    </div>
  );
}
