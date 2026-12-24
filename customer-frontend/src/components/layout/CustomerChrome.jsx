import { Button, IconButton } from "../ui/Button.jsx";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useState } from "react";
import {
  CakeSlice,
  Search,
  Heart,
  ShoppingBag,
  Bell,
  UserRound,
  MapPin,
  ChevronDown,
  ArrowRight,
  Sparkles,
  Plus,
  Minus,
  X,
  PackageCheck,
  Settings,
  Gift,
  LogOut,
  CircleHelp,
  Check,
  Menu,
  ChevronRight,
  Trash2,
  Moon,
  BadgePercent,
  Eye,
  EyeOff,
} from "lucide-react";
import { useCustomerAppContext } from "../../app/CustomerAppContext.jsx";
import { navItems } from "../../data/navigation.js";
import { cats, money } from "../../data/catalog.js";
import { CustomerAvatar } from "../ui/CustomerAvatar.jsx";
import { AiRecommendationDrawer } from "../ai/AiRecommendationDrawer.jsx";
import { stripAppBase, withAppBase } from "../../utils/routingBase.js";
import {
  redirectToRoleBasedSignIn,
  getPhoneLoginAvailability,
  getGoogleLoginUrl,
  requestPasswordReset,
  requestPhoneLogin,
  resendCustomerVerification,
  resetCustomerPassword,
  verifyCustomerEmail,
} from "../../services/authService.js";

const AUTH_TABS_BY_PATH = {
  "/sign-in": "login",
  "/login": "login",
  "/sign-up": "register",
  "/register": "register",
  "/verify-email": "verify-email",
  "/forgot-password": "forgot-password",
  "/reset-password": "reset-password",
  "/set-password": "set-password",
};

const AUTH_PATHS_BY_TAB = Object.fromEntries(
  Object.entries(AUTH_TABS_BY_PATH).map(([path, tab]) => [tab, path]),
);

function PasswordField({ label, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const inputId = useId();
  const fieldName = label.toLocaleLowerCase();

  return (
    <div className="form-label password-form-field">
      <label htmlFor={inputId}>{label}</label>
      <span className="password-field-control">
        <input
          {...inputProps}
          id={inputId}
          className={`text-input ${inputProps.className || ""}`.trim()}
          type={visible ? "text" : "password"}
        />
        <button
          type="button"
          className="password-visibility-toggle"
          aria-label={`${visible ? "Hide" : "Show"} ${fieldName}`}
          aria-pressed={visible}
          onClick={() => setVisible((shown) => !shown)}
          disabled={inputProps.disabled}
        >
          {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
      </span>
    </div>
  );
}

export function Header() {
  const {
    category,
    count,
    currentUser,
    delivery,
    filteredCategory,
    go,
    page,
    search,
    searchInputRef,
    setDrawer,
    setCategory,
    setPage,
    setSearch,
    unread,
    wishlist,
  } = useCustomerAppContext();

  useEffect(() => {
    function handleSearchShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCategory("All");
        setPage("Explore");
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, [searchInputRef, setCategory, setPage]);

  return (
    <header className="site-header">
      <div className="header-main">
        <IconButton
          className="mobile-menu"
          onClick={() => setDrawer("mobile")}
          aria-label="Open navigation"
        >
          <Menu />
        </IconButton>
        <button className="brand" onClick={() => go("Home")}>
          <span className="brand-icon">
            <CakeSlice size={23} />
          </span>
          <span>
            Bake<span>Free</span>
            <small>MADE FOR YOUR MOMENTS</small>
          </span>
        </button>
        <button className="delivery-pill" onClick={() => setDrawer("location")}>
          <MapPin size={17} />
          <span>
            <small>Deliver to</small>
            <b>{delivery}</b>
          </span>
          <ChevronDown size={14} />
        </button>
        <form
          className="global-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            setCategory("All");
            setPage("Explore");
          }}
        >
          <button
            type="submit"
            className="search-submit"
            aria-label="Search products"
            onClick={() => {
              searchInputRef.current?.focus();
            }}
          >
            <Search size={17} />
          </button>
          <input
            ref={searchInputRef}
            value={search}
            aria-label="Search bakery products"
            onChange={(e) => {
              setSearch(e.target.value);
              setCategory("All");
              if (page !== "Explore") setPage("Explore");
            }}
            placeholder="Search cakes, pastries, ice cream, burgers…"
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => setSearch("")}
            >
              <X size={15} />
            </button>
          )}
          <button
            type="button"
            className="search-ai-btn"
            onClick={() => setDrawer("ai")}
            title="Ask AI Baker for recommendations & food Q&A"
            aria-label="Ask AI Baker"
          >
            <Sparkles size={13} />
            <span>AI</span>
          </button>
          <kbd>Ctrl K</kbd>
        </form>
        <div className="header-actions">
          <IconButton aria-label="Wishlist" onClick={() => go("Wishlist")}>
            <Heart />
            {wishlist.length > 0 && <i>{wishlist.length}</i>}
          </IconButton>
          <IconButton
            aria-label="Notifications"
            onClick={() => setDrawer("notifications")}
          >
            <Bell />
            {unread.length > 0 && <i>{unread.length}</i>}
          </IconButton>
          <IconButton
            className="cart-head"
            aria-label="Cart"
            onClick={() => setDrawer("cart")}
          >
            <ShoppingBag />
            {count > 0 && <i>{count}</i>}
          </IconButton>
          <button
            className="avatar-button"
            onClick={() => setDrawer("account")}
            aria-label={
              currentUser?.name ? `Account for ${currentUser.name}` : "Account"
            }
          >
            <CustomerAvatar name={currentUser?.name} profilePicture={currentUser?.profilePicture} />
            <span className="online-dot" />
          </button>
        </div>
      </div>
      <nav className="spotlight-nav">
        {navItems.map(([n, I]) => (
          <button
            key={n}
            className={page === n ? "nav-link active" : "nav-link"}
            onClick={() => go(n)}
          >
            <I size={16} />
            <span>{n}</span>
            {page === n && (
              <motion.span layoutId="nav-beam" className="nav-beam" />
            )}
          </button>
        ))}
        <div className="nav-divider" />
        {cats.slice(1).map((c) => (
          <button
            key={c.name}
            className={
              category === c.name && page === "Explore"
                ? "nav-link active"
                : "nav-link"
            }
            onClick={() => filteredCategory(c.name)}
          >
            <c.icon size={16} />
            <span>{c.name}</span>
          </button>
        ))}
        <button className="nav-link" onClick={() => go("Offers")}>
          <BadgePercent size={16} />
          <span>Offers</span>
        </button>
        <button className="nav-link" onClick={() => go("Custom Cake")}>
          <Sparkles size={16} />
          <span>Custom Cakes</span>
        </button>
      </nav>
    </header>
  );
}
export function MobileMenu() {
  const { filteredCategory, go, setDrawer } = useCustomerAppContext();
  return (
    <div className="mobile-menu-content">
      <div className="drawer-heading">
        <h3>Explore BakeFree</h3>
        <IconButton onClick={() => setDrawer("")} label="Close panel">
          <X />
        </IconButton>
      </div>
      {[
        ...navItems,
        ["Offers", BadgePercent],
        ["Custom Cake", Sparkles],
        ["Preferences", Settings],
        ["Support", CircleHelp],
      ].map(([n, I]) => (
        <button key={n} className="mobile-menu-link" onClick={() => go(n)}>
          <I />
          {n}
          <ChevronRight />
        </button>
      ))}
      <div className="mobile-menu-divider" />
      <p className="mobile-menu-label">Browse by category</p>
      {cats.slice(1).map((category) => (
        <button
          key={category.name}
          className="mobile-menu-link"
          onClick={() => filteredCategory(category.name)}
        >
          <category.icon />
          {category.name}
          <ChevronRight />
        </button>
      ))}
    </div>
  );
}
export function Footer() {
  const { go } = useCustomerAppContext();
  return (
    <footer className="footer">
      <button className="brand" onClick={() => go("Home")}>
        <span className="brand-icon">
          <CakeSlice />
        </span>
        <span>
          Bake<span>Free</span>
          <small>MADE FOR YOUR MOMENTS</small>
        </span>
      </button>
      <p>Life's too short for ordinary cake.</p>
      <div className="footer-links">
        <button onClick={() => go("Explore")}>Explore menu</button>
        <button onClick={() => go("Custom Cake")}>Custom cakes</button>
        <button onClick={() => go("Support")}>Help & support</button>
        <button onClick={() => go("Preferences")}>Preferences</button>
      </div>
      <small>© 2026 BakeFree · Frontend demonstration</small>
    </footer>
  );
}
export function Drawer() {
  const {
    accountEmail,
    cart,
    category,
    count,
    currentUser,
    delivery,
    deliveryCity,
    deliveryCities,
    deliveryFee,
    drawer,
    go,
    grandTotal,
    maxPrice,
    notifications,
    notify,
    profileName,
    removeFromCart,
    setCategory,
    setDelivery,
    setDrawer,
    setMaxPrice,
    setTheme,
    setUnread,
    signOut,
    theme,
    total,
    unread,
    updateQty,
    signInWithCredentials,
    signInWithPhone,
    createCurrentCustomerPassword,
    requestCheckout,
    registerNewCustomer,
    getGoogleLoginUrl,
  } = useCustomerAppContext();
  const [locationCityDraft, setLocationCityDraft] = useState(deliveryCity);
  const [authTab, setAuthTab] = useState(() =>
    AUTH_TABS_BY_PATH[stripAppBase().toLowerCase()] || "login",
  );
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authOtp, setAuthOtp] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPhoneOtpRequested, setAuthPhoneOtpRequested] = useState(false);
  const [phoneLoginEnabled, setPhoneLoginEnabled] = useState(false);
  const [phoneAvailabilityLoading, setPhoneAvailabilityLoading] = useState(false);
  const [authMethod, setAuthMethod] = useState("email");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");

  function showAuthTab(tab) {
    setAuthTab(tab);
    setAuthError("");
    setAuthNotice("");
    setAuthOtp("");
    setAuthConfirmPassword("");
    setAuthPhoneOtpRequested(false);
  }

  useEffect(() => {
    if (drawer === "location") setLocationCityDraft(deliveryCity);
    if (drawer === "auth") {
      const needsGooglePassword =
        String(currentUser?.authProvider || "").toUpperCase() === "GOOGLE" &&
        currentUser?.hasPassword === false;
      setAuthTab(needsGooglePassword
        ? "set-password"
        : AUTH_TABS_BY_PATH[stripAppBase().toLowerCase()] || "login");
      setAuthError("");
      setAuthNotice("");
      setAuthOtp("");
      setAuthPassword("");
      setAuthConfirmPassword("");
      setAuthPhoneOtpRequested(false);
      setAuthMethod("email");
      setPhoneAvailabilityLoading(true);
      getPhoneLoginAvailability()
        .then(({ smsOtpEnabled }) => setPhoneLoginEnabled(Boolean(smsOtpEnabled)))
        .catch(() => setPhoneLoginEnabled(false))
        .finally(() => setPhoneAvailabilityLoading(false));
    }
  }, [currentUser?.authProvider, currentUser?.hasPassword, deliveryCity, drawer]);

  useEffect(() => {
    if (drawer !== "auth") return;
    const destination = withAppBase(AUTH_PATHS_BY_TAB[authTab] || "/sign-in");
    if (withAppBase(stripAppBase()) !== destination) {
      window.history.replaceState({ authTab }, "", destination);
    }
  }, [authTab, drawer]);

  function applyDeliveryCity(cityValue) {
    const city = String(cityValue || "").trim().replace(/\s+/g, " ");
    if (!city) return;
    setDelivery(city);
    setDrawer("");
    notify(`${city} selected. Checking BakeFree delivery availability…`);
  }
  return (
    <AnimatePresence>
      {drawer && (
        <>
          <motion.div
            className="scrim"
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            onClick={() => setDrawer("")}
          />
          <motion.aside
            className="drawer"
            initial={{
              x: "105%",
            }}
            animate={{
              x: 0,
            }}
            exit={{
              x: "105%",
            }}
            transition={{
              type: "spring",
              damping: 28,
              stiffness: 260,
            }}
          >
            {drawer === "ai" ? (
              <AiRecommendationDrawer />
            ) : drawer === "cart" ? (
              <>
                <div className="drawer-heading">
                  <div>
                    <div className="eyebrow">
                      <span /> YOUR LITTLE JOY BASKET
                    </div>
                    <h2>
                      Your bag <em>({count})</em>
                    </h2>
                  </div>
                  <IconButton onClick={() => setDrawer("")} label="Close panel">
                    <X />
                  </IconButton>
                </div>
                {cart.length ? (
                  <>
                    <div className="drawer-items">
                      {cart.map((x) => (
                        <div className="drawer-cart-item" key={x.key}>
                          <img
                            src={x.image}
                            loading="lazy"
                            decoding="async"
                            alt={x.name}
                          />
                          <div>
                            <b>{x.name}</b>
                            <small>{x.weight || x.category}</small>
                            <strong>{money(x.price * x.qty)}</strong>
                            <div className="quantity-stepper compact">
                              <button onClick={() => updateQty(x.key, -1)}>
                                <Minus size={12} />
                              </button>
                              <b>{x.qty}</b>
                              <button onClick={() => updateQty(x.key, 1)}>
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="remove-item"
                            aria-label={`Remove ${x.name} from cart`}
                            onClick={() => removeFromCart(x.key)}
                          >
                            <Trash2 size={15} />
                            <span>Remove</span>
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="drawer-total">
                      <div className="summary-line">
                        <span>Subtotal</span>
                        <b>{money(total)}</b>
                      </div>
                      <div className="summary-line">
                        <span>Delivery</span>
                        <b>{deliveryFee === 0 ? "FREE" : money(deliveryFee)}</b>
                      </div>
                      <div className="summary-line total">
                        <span>Total</span>
                        <strong>{money(grandTotal)}</strong>
                      </div>
                      <Button
                        className="full"
                        onClick={requestCheckout}
                        variant="primary"
                      >
                        Go to checkout <ArrowRight size={16} />
                      </Button>
                      <button
                        className="text-action centered"
                        onClick={() => go("Cart")}
                      >
                        View full bag
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="empty-state">
                    <ShoppingBag />
                    <h3>Your bag is taking a little break</h3>
                    <p>Add a treat to get started.</p>
                    <Button onClick={() => go("Explore")} variant="primary">
                      Explore treats
                    </Button>
                  </div>
                )}
              </>
            ) : drawer === "notifications" ? (
              <>
                <div className="drawer-heading">
                  <div>
                    <div className="eyebrow">
                      <span /> YOUR INBOX
                    </div>
                    <h2>
                      Notifications{" "}
                      <em>{unread.length ? `(${unread.length})` : ""}</em>
                    </h2>
                  </div>
                  <IconButton onClick={() => setDrawer("")} label="Close panel">
                    <X />
                  </IconButton>
                </div>
                <div className="drawer-notif-list">
                  {notifications.slice(0, 4).map((n) => (
                    <button
                      className={
                        unread.includes(n.id)
                          ? "drawer-notif unread"
                          : "drawer-notif"
                      }
                      onClick={() => {
                        setUnread((old) => old.filter((x) => x !== n.id));
                        go("Notifications");
                      }}
                    >
                      <span className="notification-icon">
                        <n.icon size={17} />
                      </span>
                      <span>
                        <b>{n.title}</b>
                        <small>{n.body}</small>
                        <em>{n.time}</em>
                      </span>
                    </button>
                  ))}
                </div>
                <Button
                  className="full"
                  onClick={() => go("Notifications")}
                  variant="secondary"
                >
                  View all notifications <ArrowRight size={15} />
                </Button>
                <button
                  className="text-action centered"
                  onClick={() => setUnread([])}
                >
                  Mark all as read
                </button>
              </>
            ) : drawer === "account" ? (
              <>
                <div className="drawer-heading">
                  <div>
                    <div className="eyebrow">
                      <span /> YOUR BAKEFREE SPACE
                    </div>
                    <h2>Your account</h2>
                  </div>
                  <IconButton onClick={() => setDrawer("")} label="Close panel">
                    <X />
                  </IconButton>
                </div>
                {currentUser ? (
                  <>
                    <div className="account-drawer-profile">
                      <CustomerAvatar name={currentUser?.name} profilePicture={currentUser?.profilePicture} />
                      <div>
                        <b>{profileName}</b>
                        <small>{accountEmail}</small>
                        <span className="google-ready">
                          <Check size={11} />
                          {currentUser?.googleId ? "Google account" : "Customer account"}
                        </span>
                      </div>
                    </div>
                    {String(currentUser?.authProvider || "").toUpperCase() === "GOOGLE" && currentUser?.hasPassword === false && (
                      <Button className="full" variant="secondary" onClick={() => setDrawer("auth")}>
                        Set an email sign-in password
                      </Button>
                    )}
                    {[
                      ["My account", UserRound, "Account"],
                      ["My orders", PackageCheck, "Orders"],
                      ["Wishlist", Heart, "Wishlist"],
                      ["Rewards", Gift, "Rewards"],
                      ["Preferences", Settings, "Preferences"],
                      ["Help & support", CircleHelp, "Support"],
                    ].map(([t, I, p]) => (
                      <button key={t} className="drawer-link" onClick={() => go(p)}>
                        <I size={17} />
                        {t}
                        <ChevronRight size={15} />
                      </button>
                    ))}
                    <div className="drawer-theme-row">
                      <span>
                        <Moon size={16} /> Midnight theme
                      </span>
                      <button
                        className={theme === "dark" ? "toggle on" : "toggle"}
                        onClick={() =>
                          setTheme(theme === "dark" ? "light" : "dark")
                        }
                      >
                        <i />
                      </button>
                    </div>
                    <button
                      className="drawer-link logout"
                      onClick={signOut}
                    >
                      <LogOut size={17} />
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <div className="account-drawer-guest">
                      <div className="guest-badge">
                        <UserRound size={30} />
                      </div>
                      <h3>Welcome, Guest!</h3>
                      <p>Sign in or create an account to manage orders, keep your wishlist synced, and earn sweet rewards.</p>
                      <Button className="full" onClick={() => redirectToRoleBasedSignIn("/sign-in", "")} variant="primary">
                        Sign in or Register <ArrowRight size={16} />
                      </Button>
                    </div>
                    {[
                      ["My orders", PackageCheck, "Orders"],
                      ["Wishlist", Heart, "Wishlist"],
                      ["Rewards", Gift, "Rewards"],
                      ["Preferences", Settings, "Preferences"],
                      ["Help & support", CircleHelp, "Support"],
                    ].map(([t, I, p]) => (
                      <button key={t} className="drawer-link" onClick={() => go(p)}>
                        <I size={17} />
                        {t}
                        <ChevronRight size={15} />
                      </button>
                    ))}
                    <div className="drawer-theme-row">
                      <span>
                        <Moon size={16} /> Midnight theme
                      </span>
                      <button
                        className={theme === "dark" ? "toggle on" : "toggle"}
                        onClick={() =>
                          setTheme(theme === "dark" ? "light" : "dark")
                        }
                      >
                        <i />
                      </button>
                    </div>
                  </>
                )}
              </>
            ) : drawer === "auth" ? (
              <>
                <div className="drawer-heading">
                  <div>
                    <div className="eyebrow">
                      <span /> {authTab === "register" ? "JOIN BAKEFREE" : authTab === "login" ? "CUSTOMER ACCESS" : "ACCOUNT SECURITY"}
                    </div>
                    <h2>
                      {authTab === "login" ? "Welcome back"
                        : authTab === "register" ? "Create account"
                          : authTab === "set-password" ? "Set an email password"
                            : authTab === "verify-email" ? "Verify your email"
                            : authTab === "forgot-password" ? "Forgot password?"
                              : "Create a new password"}
                    </h2>
                  </div>
                  <IconButton onClick={() => setDrawer("")} label="Close panel">
                    <X />
                  </IconButton>
                </div>
                {authNotice && <div className="auth-success-banner" role="status">{authNotice}</div>}
                {authError && <div className="auth-error-banner" role="alert">{authError}</div>}

                {authTab === "login" || authTab === "register" ? (
                  <>
                    <div className="auth-tab-row">
                      <button type="button" className={authTab === "login" ? "auth-tab active" : "auth-tab"} onClick={() => showAuthTab("login")}>Sign In</button>
                      <button type="button" className={authTab === "register" ? "auth-tab active" : "auth-tab"} onClick={() => showAuthTab("register")}>Create Account</button>
                    </div>
                    {authTab === "login" && (
                      <div className="auth-method-row" aria-label="Sign-in method">
                        <button type="button" className={authMethod === "email" ? "auth-method active" : "auth-method"} onClick={() => { setAuthMethod("email"); setAuthError(""); setAuthNotice(""); }} disabled={authBusy}>Email</button>
                        <button type="button" className={authMethod === "phone" ? "auth-method active" : "auth-method"} onClick={() => { setAuthMethod("phone"); setAuthError(""); setAuthNotice(""); }} disabled={authBusy || phoneAvailabilityLoading} aria-describedby={!phoneLoginEnabled ? "phone-login-status" : undefined}>Phone OTP{!phoneLoginEnabled ? " · unavailable" : ""}</button>
                      </div>
                    )}
                    {authTab === "login" && authMethod === "phone" ? (
                      <>
                        {!phoneLoginEnabled ? (
                          <p className="auth-flow-note" id="phone-login-status">Phone OTP sign-in is unavailable until SMS delivery is configured in the backend. Use email and password for now.</p>
                        ) : (
                          <form className="auth-drawer-form" onSubmit={async (e) => {
                            e.preventDefault();
                            setAuthBusy(true);
                            setAuthError("");
                            setAuthNotice("");
                            try {
                              if (!authPhoneOtpRequested) {
                                await requestPhoneLogin(authPhone.trim());
                                setAuthPhoneOtpRequested(true);
                                setAuthOtp("");
                                setAuthNotice(`A sign-in code was sent to ${authPhone.trim()}.`);
                              } else {
                                const result = await signInWithPhone(authPhone.trim(), authOtp);
                                if (!result.success) setAuthError(result.error || "Phone sign-in failed. Check the number and code.");
                              }
                            } catch (error) {
                              setAuthError(error.message || "Could not send the sign-in code.");
                            } finally {
                              setAuthBusy(false);
                            }
                          }}>
                            <label className="form-label">Mobile number<input className="text-input" type="tel" autoComplete="tel" inputMode="tel" required maxLength={20} placeholder="e.g. 0000000000" value={authPhone} onChange={(e) => setAuthPhone(e.target.value)} disabled={authBusy || authPhoneOtpRequested} /></label>
                            {authPhoneOtpRequested && <label className="form-label">6-digit sign-in code<input className="text-input auth-otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required placeholder="000000" value={authOtp} onChange={(e) => setAuthOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} disabled={authBusy} /></label>}
                            <Button type="submit" className="full" variant="primary" disabled={authBusy || !authPhone.trim() || (authPhoneOtpRequested && authOtp.length !== 6)}>{authBusy ? "Please wait…" : authPhoneOtpRequested ? "Verify & Sign In" : "Send sign-in code"}</Button>
                            {authPhoneOtpRequested && <p className="auth-footnote"><button type="button" disabled={authBusy} onClick={() => { setAuthPhoneOtpRequested(false); setAuthOtp(""); setAuthNotice(""); }}>Change number</button><span> · </span><button type="button" disabled={authBusy} onClick={async () => { setAuthBusy(true); setAuthError(""); try { await requestPhoneLogin(authPhone.trim()); setAuthNotice("A fresh sign-in code was sent."); } catch (error) { setAuthError(error.message || "Could not resend the sign-in code."); } finally { setAuthBusy(false); } }}>Resend code</button></p>}
                          </form>
                        )}
                      </>
                    ) : (
                    <form className="auth-drawer-form" onSubmit={async (e) => {
                      e.preventDefault();
                      setAuthBusy(true);
                      setAuthError("");
                      setAuthNotice("");
                      try {
                        if (authTab === "login") {
                          const result = await signInWithCredentials(authEmail, authPassword);
                          if (!result.success) {
                            if (/verify your email/i.test(result.error || "")) {
                              setAuthTab("verify-email");
                              setAuthNotice("Enter the code sent during sign-up, or request a fresh verification code.");
                            } else {
                              setAuthError(result.error || "Sign in failed. Check your email and password.");
                            }
                          }
                        } else {
                          if (!authName.trim()) throw new Error("Please enter your name.");
                          if (authPassword.length < 8) throw new Error("Password must be at least 8 characters.");
                          if (authPassword !== authConfirmPassword) throw new Error("Passwords do not match.");
                          const result = await registerNewCustomer(authName, authEmail, authPassword);
                          if (!result.success) {
                            setAuthError(result.error || "Registration failed. Please try again.");
                          } else {
                            setAuthTab("verify-email");
                            setAuthOtp("");
                            setAuthPassword("");
                            setAuthConfirmPassword("");
                            setAuthNotice(`A verification code was sent to ${authEmail.trim()}.`);
                          }
                        }
                      } catch (error) {
                        setAuthError(error.message || "Could not complete the request. Try again.");
                      } finally {
                        setAuthBusy(false);
                      }
                    }}>
                      {authTab === "register" && (
                        <label className="form-label">Your Name<input className="text-input" type="text" autoComplete="name" required placeholder="e.g. Maya Sharma" value={authName} onChange={(e) => setAuthName(e.target.value)} disabled={authBusy} /></label>
                      )}
                      <label className="form-label">Email Address<input className="text-input" type="email" autoComplete="email" required placeholder="you@example.com" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} disabled={authBusy} /></label>
                      <PasswordField label="Password" autoComplete={authTab === "login" ? "current-password" : "new-password"} minLength={authTab === "register" ? 8 : undefined} required placeholder="At least 8 characters" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} disabled={authBusy} />
                      {authTab === "register" && <PasswordField label="Confirm Password" autoComplete="new-password" minLength={8} required placeholder="Re-enter your password" value={authConfirmPassword} onChange={(e) => setAuthConfirmPassword(e.target.value)} disabled={authBusy} />}
                      {authTab === "login" && <div className="auth-forgot-row"><button type="button" onClick={() => showAuthTab("forgot-password")} disabled={authBusy}>Forgot password?</button></div>}
                      <Button type="submit" className="full" variant="primary" disabled={authBusy}>{authBusy ? "Please wait…" : authTab === "login" ? "Sign In" : "Create Account"}</Button>
                    </form>
                    )}
                    <div className="auth-divider"><span>or</span></div>
                    <a href={getGoogleLoginUrl()} className="google-oauth-btn">
                      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                      </svg>
                      Continue with Google
                    </a>
                    <p className="auth-footnote">{authTab === "login" ? <>Don't have an account? <button type="button" onClick={() => showAuthTab("register")}>Create one</button></> : <>Already have an account? <button type="button" onClick={() => showAuthTab("login")}>Sign in</button></>}</p>
                  </>
                ) : authTab === "verify-email" ? (
                  <>
                    <p className="auth-flow-note">Enter the 6-digit code sent to <b>{authEmail || "your email address"}</b> to activate your account.</p>
                    <form className="auth-drawer-form" onSubmit={async (e) => {
                      e.preventDefault();
                      setAuthBusy(true);
                      setAuthError("");
                      try {
                        await verifyCustomerEmail(authEmail, authOtp);
                        setAuthTab("login");
                        setAuthOtp("");
                        setAuthPassword("");
                        setAuthNotice("Email verified. Sign in with your new account.");
                      } catch (error) {
                        setAuthError(error.message || "Email verification failed. Check the code and try again.");
                      } finally {
                        setAuthBusy(false);
                      }
                    }}>
                      <label className="form-label">Email Address<input className="text-input" type="email" autoComplete="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} disabled={authBusy} /></label>
                      <label className="form-label">6-digit verification code<input className="text-input auth-otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required placeholder="000000" value={authOtp} onChange={(e) => setAuthOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} disabled={authBusy} /></label>
                      <Button type="submit" className="full" variant="primary" disabled={authBusy || authOtp.length !== 6}>{authBusy ? "Verifying…" : "Verify email"}</Button>
                    </form>
                    <p className="auth-footnote"><button type="button" disabled={authBusy} onClick={async () => {
                      setAuthBusy(true);
                      setAuthError("");
                      try {
                        await resendCustomerVerification(authEmail);
                        setAuthNotice("If a pending account exists, a fresh verification code has been sent.");
                      } catch (error) {
                        setAuthError(error.message || "Could not resend the verification code.");
                      } finally {
                        setAuthBusy(false);
                      }
                    }}>Resend code</button><span> · </span><button type="button" onClick={() => showAuthTab("login")}>Back to sign in</button></p>
                  </>
                ) : authTab === "set-password" ? (
                  <>
                    <p className="auth-flow-note">Your Google account is connected. Add a password to sign in with your email too. This will not change your Google sign-in.</p>
                    <form className="auth-drawer-form" onSubmit={async (event) => {
                      event.preventDefault();
                      setAuthBusy(true);
                      setAuthError("");
                      setAuthNotice("");
                      try {
                        if (authPassword.length < 8) throw new Error("Password must be at least 8 characters.");
                        if (authPassword !== authConfirmPassword) throw new Error("Passwords do not match.");
                        const result = await createCurrentCustomerPassword(authPassword, authConfirmPassword);
                        if (!result.success) throw new Error(result.error || "Could not set your password.");
                        setAuthPassword("");
                        setAuthConfirmPassword("");
                      } catch (error) {
                        setAuthError(error.message || "Could not set your password.");
                      } finally {
                        setAuthBusy(false);
                      }
                    }}>
                      <PasswordField label="New password" autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} disabled={authBusy} />
                      <PasswordField label="Confirm password" autoComplete="new-password" minLength={8} required placeholder="Re-enter your password" value={authConfirmPassword} onChange={(event) => setAuthConfirmPassword(event.target.value)} disabled={authBusy} />
                      <Button type="submit" className="full" variant="primary" disabled={authBusy || authPassword.length < 8 || authPassword !== authConfirmPassword}>{authBusy ? "Saving password…" : "Set password"}</Button>
                    </form>
                    <p className="auth-footnote">You can continue with Google any time. Setting a password also unlocks checkout for this account.</p>
                  </>
                ) : authTab === "forgot-password" ? (
                  <>
                    <p className="auth-flow-note">We’ll email a one-time code if this address belongs to a verified account.</p>
                    <form className="auth-drawer-form" onSubmit={async (e) => {
                      e.preventDefault();
                      setAuthBusy(true);
                      setAuthError("");
                      try {
                        await requestPasswordReset(authEmail);
                        setAuthTab("reset-password");
                        setAuthOtp("");
                        setAuthPassword("");
                        setAuthConfirmPassword("");
                        setAuthNotice("If an eligible account exists, a password reset code has been sent.");
                      } catch (error) {
                        setAuthError(error.message || "Could not request a password reset.");
                      } finally {
                        setAuthBusy(false);
                      }
                    }}>
                      <label className="form-label">Email Address<input className="text-input" type="email" autoComplete="email" required placeholder="you@example.com" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} disabled={authBusy} /></label>
                      <Button type="submit" className="full" variant="primary" disabled={authBusy}>{authBusy ? "Sending code…" : "Send reset code"}</Button>
                    </form>
                    <p className="auth-footnote"><button type="button" onClick={() => showAuthTab("login")}>Back to sign in</button></p>
                  </>
                ) : (
                  <>
                    <p className="auth-flow-note">Enter the code from your email and choose a new password.</p>
                    <form className="auth-drawer-form" onSubmit={async (e) => {
                      e.preventDefault();
                      setAuthBusy(true);
                      setAuthError("");
                      try {
                        if (authPassword.length < 8) throw new Error("Password must be at least 8 characters.");
                        if (authPassword !== authConfirmPassword) throw new Error("Passwords do not match.");
                        await resetCustomerPassword({ email: authEmail, otp: authOtp, password: authPassword, confirmPassword: authConfirmPassword });
                        setAuthTab("login");
                        setAuthOtp("");
                        setAuthPassword("");
                        setAuthConfirmPassword("");
                        setAuthNotice("Password updated. Sign in with your new password.");
                      } catch (error) {
                        setAuthError(error.message || "Unable to reset your password. Check the code and try again.");
                      } finally {
                        setAuthBusy(false);
                      }
                    }}>
                      <label className="form-label">Email Address<input className="text-input" type="email" autoComplete="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} disabled={authBusy} /></label>
                      <label className="form-label">6-digit reset code<input className="text-input auth-otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required placeholder="000000" value={authOtp} onChange={(e) => setAuthOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} disabled={authBusy} /></label>
                      <PasswordField label="New password" autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} disabled={authBusy} />
                      <PasswordField label="Confirm new password" autoComplete="new-password" minLength={8} required placeholder="Re-enter new password" value={authConfirmPassword} onChange={(e) => setAuthConfirmPassword(e.target.value)} disabled={authBusy} />
                      <Button type="submit" className="full" variant="primary" disabled={authBusy || authOtp.length !== 6}>{authBusy ? "Updating password…" : "Set new password"}</Button>
                    </form>
                    <p className="auth-footnote"><button type="button" disabled={authBusy} onClick={async () => {
                      setAuthBusy(true);
                      setAuthError("");
                      try {
                        await requestPasswordReset(authEmail);
                        setAuthNotice("If an eligible account exists, a fresh reset code has been sent.");
                      } catch (error) {
                        setAuthError(error.message || "Could not resend the reset code.");
                      } finally {
                        setAuthBusy(false);
                      }
                    }}>Resend code</button><span> · </span><button type="button" onClick={() => showAuthTab("forgot-password")}>Change email</button><span> · </span><button type="button" onClick={() => showAuthTab("login")}>Back to sign in</button></p>
                  </>
                )}
              </>
            ) : drawer === "location" ? (
              <>
                <div className="drawer-heading">
                  <div>
                    <div className="eyebrow">
                      <span /> DELIVERY LOCATION
                    </div>
                    <h2>
                      Where to, <em>sweetheart?</em>
                    </h2>
                  </div>
                  <IconButton onClick={() => setDrawer("")} label="Close panel">
                    <X />
                  </IconButton>
                </div>
                <p className="muted">
                  Enter your city to check serviceability. Available cities are managed by BakeFree.
                </p>
                <form
                  className="location-city-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    applyDeliveryCity(locationCityDraft);
                  }}
                >
                  <input
                    className="text-input"
                    value={locationCityDraft}
                    onChange={(event) => setLocationCityDraft(event.target.value)}
                    placeholder="Enter a city"
                    aria-label="Delivery city"
                    maxLength={80}
                    required
                  />
                  <Button type="submit" variant="primary">Check city</Button>
                </form>
                <div className="location-serviceable-label">Currently delivering in</div>
                {deliveryCities.map((x) => (
                  <button
                    className={
                      deliveryCity.toLocaleLowerCase() === x.toLocaleLowerCase()
                        ? "location-option selected"
                        : "location-option"
                    }
                    key={x}
                    onClick={() => applyDeliveryCity(x)}
                  >
                    <MapPin />
                    {x}
                    {deliveryCity.toLocaleLowerCase() === x.toLocaleLowerCase() && <Check />}
                  </button>
                ))}
                {deliveryCities.length === 0 && (
                  <p className="muted location-empty">No cities are available right now. Check back soon for new BakeFree delivery areas.</p>
                )}
              </>
            ) : drawer === "filters" ? (
              <>
                <div className="drawer-heading">
                  <h2>
                    Refine your <em>treats.</em>
                  </h2>
                  <IconButton onClick={() => setDrawer("")} label="Close panel">
                    <X />
                  </IconButton>
                </div>
                <label className="form-label">
                  Maximum price · {money(maxPrice)}
                  <input
                    type="range"
                    min="100"
                    max="2000"
                    step="50"
                    value={maxPrice}
                    style={{ "--range-progress": `${((maxPrice - 100) / 1900) * 100}%` }}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                  />
                </label>
                <div className="filter-block">
                  <b>Category</b>
                  {cats.map((c) => (
                    <button onClick={() => setCategory(c.name)}>
                      {c.name}
                      {category === c.name && <Check />}
                    </button>
                  ))}
                </div>
                <Button
                  className="full"
                  onClick={() => {
                    setDrawer("");
                    go("Explore");
                  }}
                  variant="primary"
                >
                  Apply filters
                </Button>
              </>
            ) : drawer === "mobile" ? (
              <MobileMenu />
            ) : null}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
