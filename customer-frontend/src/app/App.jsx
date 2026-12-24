import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { PackageCheck, UserRound } from "lucide-react";
import { demoProducts } from "../data/catalog.js";
import { fetchProducts, readCachedProducts } from "../services/productService.js";
import {
  cancelRazorpayOrder,
  createCustomerOrder,
  createRazorpayOrder,
  fetchCustomerOrders,
  openRazorpayCheckout,
  verifyRazorpayPayment,
} from "../services/orderService.js";
import { fetchDeliveryAreas } from "../services/deliveryAreaService.js";
import {
  fetchCurrentUser,
  logoutCustomer,
  loginCustomer,
  registerCustomer,
  createCustomerPassword,
  getGoogleLoginUrl,
  verifyPhoneLogin,
  redirectToRoleBasedSignIn,
} from "../services/authService.js";
import { CustomerAppContext } from "./CustomerAppContext.jsx";
import AppLayout from "../components/layout/AppLayout.jsx";
import { CustomerRoutes } from "../features/customer/CustomerPages.jsx";
import { DeliveryUnavailable } from "../features/customer/DeliveryUnavailable.jsx";
import { stripAppBase, withAppBase } from "../utils/routingBase.js";

const CART_STORAGE_KEY = "bakefree.customer.cart.v1";
const WISHLIST_STORAGE_KEY = "bakefree.customer.wishlist.v1";
const ORDERS_STORAGE_KEY = "bakefree.customer.orders.v1";
const NOTIFICATIONS_STORAGE_KEY = "bakefree.customer.notifications.v1";
const UNREAD_STORAGE_KEY = "bakefree.customer.unread.v1";
const WELCOMED_USER_KEY = "bakefree.customer.welcomed-user.v1";
const THEME_STORAGE_KEY = "bakefree.customer.theme.v1";
const FONT_STORAGE_KEY = "bakefree.customer.font-size.v1";
const PREFERENCES_STORAGE_KEY = "bakefree.customer.preferences.v1";
const DELIVERY_STORAGE_KEY = "bakefree.customer.delivery-city.v1";
const CHECKOUT_ATTEMPT_STORAGE_KEY = "bakefree.customer.checkout-attempt.v1";
const PENDING_CHECKOUT_STORAGE_KEY = "bakefree.customer.pending-checkout-after-auth.v1";
const DEFAULT_PREFERENCES = {
  offers: true,
  orders: true,
  account: true,
  reducedMotion: false,
};

const ADMIN_APP_URL = import.meta.env.VITE_ADMIN_URL || "http://localhost:5175";

function isAdministrator(user) {
  return String(user?.role || "")
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, "") === "ADMIN";
}

function redirectAdministrator(user) {
  if (!isAdministrator(user)) return false;
  window.location.replace(`${ADMIN_APP_URL.replace(/\/+$/, "")}/`);
  return true;
}

const PAGE_PATHS = {
  Home: "/",
  Explore: "/explore",
  Cart: "/cart",
  Checkout: "/checkout",
  Orders: "/orders",
  "Track Order": "/track-order",
  Wishlist: "/wishlist",
  Notifications: "/notifications",
  Account: "/account",
  Rewards: "/rewards",
  Preferences: "/preferences",
  Offers: "/offers",
  "Custom Cake": "/custom-cake",
  Support: "/support",
};

const CATEGORY_PATHS = {
  Cakes: "/cakes",
  Pastries: "/pastries",
  "Ice Cream": "/ice-cream",
  Food: "/food",
  "Dessert Boxes": "/dessert-boxes",
};

const AUTH_PATH_TABS = {
  "/sign-in": "login",
  "/login": "login",
  "/sign-up": "register",
  "/register": "register",
  "/verify-email": "verify-email",
  "/forgot-password": "forgot-password",
  "/reset-password": "reset-password",
  "/set-password": "set-password",
};

const SHARED_AUTH_PATHS = {
  "/sign-in": "/sign-in",
  "/login": "/sign-in",
  "/sign-up": "/sign-up",
  "/register": "/sign-up",
  "/verify-email": "/otp",
  "/forgot-password": "/forgot-password",
  "/reset-password": "/reset-password",
  "/set-password": "/sign-in",
};

function readAppRoute(pathname = window.location.pathname) {
  const normalizedPath = stripAppBase(pathname);
  const authTab = AUTH_PATH_TABS[normalizedPath.toLowerCase()];
  if (authTab) return { page: "Home", drawer: "auth", authTab, productId: "", known: true };

  const productMatch = normalizedPath.match(/^\/product\/([^/]+)$/i);
  if (productMatch) {
    let productId = productMatch[1];
    try { productId = decodeURIComponent(productId); } catch { /* keep the raw route segment */ }
    return { page: "Product", drawer: "", authTab: "", productId, known: true };
  }

  const categoryRoute = Object.entries(CATEGORY_PATHS)
    .find(([, path]) => path === normalizedPath.toLowerCase());
  if (categoryRoute) {
    return {
      page: "Explore",
      drawer: "",
      authTab: "",
      productId: "",
      category: categoryRoute[0],
      known: true,
    };
  }

  const route = Object.entries(PAGE_PATHS).find(([, path]) => path.toLowerCase() === normalizedPath.toLowerCase());
  return route
    ? { page: route[0], drawer: "", authTab: "", productId: "", category: "All", known: true }
    : { page: "Home", drawer: "", authTab: "", productId: "", category: "All", known: false };
}

function pathForPage(page, selected, category) {
  if (page === "Product" && selected?.id != null) {
    return `/product/${encodeURIComponent(String(selected.id))}`;
  }
  if (page === "Explore" && CATEGORY_PATHS[category]) return CATEGORY_PATHS[category];
  return PAGE_PATHS[page] || PAGE_PATHS.Home;
}

async function hashCheckoutSignature(signature) {
  if (!window.crypto?.subtle) return "";
  const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function clearSavedCheckoutAttempt(key) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CHECKOUT_ATTEMPT_STORAGE_KEY) || "null");
    if (saved?.key === key) window.localStorage.removeItem(CHECKOUT_ATTEMPT_STORAGE_KEY);
  } catch {
    // A saved retry key is optional; the in-memory request lock still protects this session.
  }
}

function requiresGooglePasswordSetup(user) {
  // Google OAuth accounts are fully verified and authenticated without requiring a local password.
  return false;
}

function readStoredArray(key, fallback = []) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "null");
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function readStoredSetting(key, fallback, allowedValues) {
  try {
    const value = window.localStorage.getItem(key);
    return allowedValues.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function readStoredPreferences(userId) {
  try {
    const value = JSON.parse(window.localStorage.getItem(accountStorageKey(PREFERENCES_STORAGE_KEY, userId)) || "null");
    if (!value || typeof value !== "object") return DEFAULT_PREFERENCES;
    return Object.fromEntries(
      Object.entries(DEFAULT_PREFERENCES).map(([key, fallback]) => [
        key,
        typeof value[key] === "boolean" ? value[key] : fallback,
      ]),
    );
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function readStoredDelivery() {
  try {
    const savedCity = window.localStorage.getItem(DELIVERY_STORAGE_KEY)?.trim();
    return savedCity || "Vijayawada";
  } catch {
    return "Vijayawada";
  }
}

function normalizeCityName(value) {
  return String(value ?? "").split(",")[0].trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function normalizeProducts(data) {
  const liveProducts = data.map((item, index) => {
    const fallback = demoProducts[index % demoProducts.length];
    const rawImage =
      item.imageUrl ??
      item.imageURL ??
      item.image ??
      item.imageUrlS3 ??
      item.image_url;
    const image =
      typeof rawImage === "string" && rawImage.trim()
        ? rawImage
        : fallback.image;
    const rawGallery = item.images ?? item.imageUrls ?? item.galleryImages ?? item.photos;
    const images = Array.isArray(rawGallery)
      ? rawGallery
          .map((entry) =>
            typeof entry === "string"
              ? entry
              : entry?.url ?? entry?.imageUrl ?? entry?.src,
          )
          .filter((url) => typeof url === "string" && url.trim())
      : [];
    const rawId = item.id ?? item._id ?? item.bakeryId;
    return {
      ...fallback,
      id: rawId ?? `live-product-${index}`,
      name: item.name ?? item.productName ?? fallback.name,
      category: normalizeCategory(
        item.category ?? item.productCategory,
        fallback.category,
      ),
      price: Number(item.price ?? item.productPrice ?? fallback.price),
      image,
      images,
      desc: item.description ?? item.desc ?? fallback.desc,
      stock: Number(item.stock ?? item.quantity ?? 0),
      tag: item.tag ?? fallback.tag,
      rating: Number(item.rating ?? fallback.rating),
      reviews: Number(item.reviews ?? item.reviewCount ?? fallback.reviews),
      time: item.time ?? fallback.time,
      veg: item.veg ?? fallback.veg,
    };
  });
  return [...liveProducts, ...demoProducts.slice(liveProducts.length)];
}

function readStoredCart() {
  return readStoredArray(CART_STORAGE_KEY).filter(
    (item) =>
      item &&
      typeof item.key === "string" &&
      Number.isFinite(Number(item.price)) &&
      Number.isFinite(Number(item.qty)) &&
      Number(item.qty) > 0,
  ).map((item) => ({
    ...item,
    price: Number(item.price),
    qty: Math.max(1, Math.floor(Number(item.qty))),
  }));
}

function readStoredWishlist() {
  return readStoredArray(WISHLIST_STORAGE_KEY).filter(
    (id) => typeof id === "string" || typeof id === "number",
  );
}

function accountStorageKey(key, userId) {
  return `${key}:${encodeURIComponent(String(userId))}`;
}

function readStoredNotifications(userId) {
  const activity = readStoredArray(accountStorageKey(NOTIFICATIONS_STORAGE_KEY, userId))
    .filter((item) => item && typeof item.id === "string")
    .map((item) => ({
      ...item,
      time: item.createdAt
        ? new Date(item.createdAt).toLocaleString()
        : "Earlier",
      icon: item.kind === "order" ? PackageCheck : UserRound,
    }));

  return activity;
}

function normalizeCategory(value, fallback) {
  const category = String(value ?? fallback ?? "").trim();
  const normalized = category.toLocaleLowerCase().replace(/[ _-]/g, "");
  if (["cake", "cakes", "cupcake", "cupcakes", "muffin", "muffins"].includes(normalized)) return "Cakes";
  if (["pastry", "pastries"].includes(normalized)) return "Pastries";
  if (["icecream", "gelato"].includes(normalized)) return "Ice Cream";
  if (["food", "bread", "burger", "sandwich"].includes(normalized)) return "Food";
  if (["dessert", "desserts", "dessertbox", "dessertboxes"].includes(normalized)) return "Dessert Boxes";
  return category;
}

function App() {
  const [initialRoute] = useState(() => readAppRoute());
  const [cachedProducts] = useState(readCachedProducts);
  const [products, setProducts] = useState(() =>
    cachedProducts.length ? normalizeProducts(cachedProducts) : demoProducts,
  );
  const [productsLoading, setProductsLoading] = useState(
    () => cachedProducts.length === 0 || initialRoute.page === "Product",
  );
  const [productsError, setProductsError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [hydratedAccountId, setHydratedAccountId] = useState("");
  const [welcomeName, setWelcomeName] = useState("");
  const [page, setPage] = useState(initialRoute.page),
    [category, setCategory] = useState(initialRoute.category || "All"),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("featured");
  const searchInputRef = useRef(null);
  const [cart, setCart] = useState(readStoredCart),
    [wishlist, setWishlist] = useState(readStoredWishlist),
    [selected, setSelected] = useState(null),
    [drawer, setDrawer] = useState(initialRoute.drawer);
  const pendingProductIdRef = useRef(initialRoute.productId);
  const routeSyncReadyRef = useRef(false);
  const lastRoutedPageRef = useRef(initialRoute.page);
  const lastRoutedCategoryRef = useRef(initialRoute.category || "All");
  const [placedOrders, setPlacedOrders] = useState([]);
  const placedOrdersRef = useRef(placedOrders);
  const notificationDedupeRef = useRef(new Set());
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const orderSubmitLockRef = useRef(false);
  const checkoutAttemptRef = useRef(null);
  const paymentVerificationRef = useRef(null);
  const [paymentConfirmationPending, setPaymentConfirmationPending] = useState(false);
  const [activeOrder, setActiveOrder] = useState("BF2026101101");
  const [theme, setTheme] = useState(() =>
      readStoredSetting(THEME_STORAGE_KEY, "dark", ["dark", "light"]),
    ),
    [fontSize, setFontSize] = useState(() =>
      readStoredSetting(FONT_STORAGE_KEY, "large", ["compact", "comfortable", "large"]),
    ),
    [notifications, setNotifications] = useState([]),
    [unread, setUnread] = useState([]),
    [notifFilter, setNotifFilter] = useState("All"),
    [toast, setToast] = useState("");
  const [maxPrice, setMaxPrice] = useState(2000),
    [delivery, setDelivery] = useState(readStoredDelivery),
    [flavour, setFlavour] = useState("Chocolate"),
    [weight, setWeight] = useState("500g"),
    [quantity, setQuantity] = useState(1);
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES),
    prefsRef = useRef(prefs),
    [coupon, setCoupon] = useState(""),
    [couponApplied, setCouponApplied] = useState(false),
    [address, setAddress] = useState(() => `Home · ${readStoredDelivery().split(",")[0].trim()}`),
    [customMessage, setCustomMessage] = useState(""),
    [checkoutStep, setCheckoutStep] = useState(1),
    [deliveryOtpChannel, setDeliveryOtpChannel] = useState("EMAIL");
  const [deliveryCities, setDeliveryCities] = useState(["Vijayawada"]);
  const [deliveryAreasLoading, setDeliveryAreasLoading] = useState(true);
  const deliveryCity = String(delivery).split(",")[0].trim();
  const deliveryIsAvailable = deliveryCities.some(
    (city) => normalizeCityName(city) === normalizeCityName(deliveryCity),
  );
  const profileName = currentUser?.name?.trim() || "Guest";
  const accountEmail = currentUser?.email || "Not signed in";

  useEffect(() => {
    function syncRouteFromBrowser() {
      const route = readAppRoute();
      pendingProductIdRef.current = route.productId;
      setPage(route.page);
      setCategory(route.category || "All");
      setDrawer(route.drawer);
      setSelected(route.productId
        ? products.find((product) => String(product.id) === route.productId) || null
        : null);
    }

    window.addEventListener("popstate", syncRouteFromBrowser);
    return () => window.removeEventListener("popstate", syncRouteFromBrowser);
  }, [products]);

  useEffect(() => {
    if (drawer === "auth" || (page === "Product" && !selected)) return;

    const destination = withAppBase(pathForPage(page, selected, category));
    const currentPath = withAppBase(stripAppBase());
    const navigationChanged = lastRoutedPageRef.current !== page || lastRoutedCategoryRef.current !== category;
    if (currentPath !== destination) {
      const initialPath = !routeSyncReadyRef.current;
      const method = initialPath || !navigationChanged ? "replaceState" : "pushState";
      window.history[method]({ page }, "", destination);
    }
    if (navigationChanged) window.scrollTo(0, 0);

    routeSyncReadyRef.current = true;
    lastRoutedPageRef.current = page;
    lastRoutedCategoryRef.current = category;
  }, [page, selected, category, drawer]);

  useEffect(() => {
    if (page !== "Product" || selected) return;
    const productId = pendingProductIdRef.current;
    if (!productId) return;

    const product = products.find((entry) => String(entry.id) === productId);
    if (product) {
      setSelected(product);
      pendingProductIdRef.current = "";
    } else if (!productsLoading) {
      setPage("Explore");
      pendingProductIdRef.current = "";
    }
  }, [page, products, productsLoading, selected]);
  const ordersForDisplay = useCallback((orders) => orders.map((order) => ({
    ...order,
    total: Number(order.total) || 0,
    id: order.orderNumber || order.id,
    items: (order.items || []).map((item) => {
      const product = products.find((entry) => String(entry.id) === String(item.productId));
      return {
        ...item,
        qty: Number(item.qty ?? item.quantity ?? 1),
        image: item.image || item.imageUrl || product?.image || "",
      };
    }),
  })), [products]);
  const notify = useCallback((msg) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2600);
  }, []);
  const addNotification = useCallback(({ type, title, body, kind, dedupeKey }) => {
    const normalizedType = String(type || "").toLowerCase();
    const preferenceKey =
      kind === "order" || normalizedType === "orders" || normalizedType === "payments"
        ? "orders"
        : kind === "account" || normalizedType === "account"
          ? "account"
          : normalizedType === "offers"
            ? "offers"
            : null;
    if (preferenceKey && !prefsRef.current[preferenceKey]) return;

    const normalizedDedupeKey = dedupeKey ? String(dedupeKey) : "";
    if (normalizedDedupeKey && notificationDedupeRef.current.has(normalizedDedupeKey)) return;
    if (normalizedDedupeKey) notificationDedupeRef.current.add(normalizedDedupeKey);
    const id = normalizedDedupeKey
      ? `activity:${encodeURIComponent(normalizedDedupeKey)}`
      : `activity:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;
    const notification = {
      id,
      type,
      title,
      body,
      kind,
      ...(normalizedDedupeKey ? { dedupeKey: normalizedDedupeKey } : {}),
      createdAt: new Date().toISOString(),
      time: "Just now",
      icon: kind === "order" ? PackageCheck : UserRound,
    };

    setNotifications((old) => [notification, ...old]);
    setUnread((old) => [id, ...old]);
  }, []);
  const activateCustomerAccount = useCallback((user) => {
    const nextAccountId = user?.id ? String(user.id) : "";
    if (nextAccountId) {
      const savedOrders = readStoredArray(accountStorageKey(ORDERS_STORAGE_KEY, nextAccountId));
      placedOrdersRef.current = savedOrders;
      setPlacedOrders(savedOrders);
      const savedNotifications = readStoredNotifications(nextAccountId);
      notificationDedupeRef.current = new Set(
        savedNotifications.map((item) => item.dedupeKey).filter(Boolean),
      );
      setNotifications(savedNotifications);
      setUnread(readStoredArray(accountStorageKey(UNREAD_STORAGE_KEY, nextAccountId)));
      const accountPrefs = readStoredPreferences(nextAccountId);
      prefsRef.current = accountPrefs;
      setPrefs(accountPrefs);
    } else {
      notificationDedupeRef.current = new Set();
      placedOrdersRef.current = [];
      setPlacedOrders([]);
      setNotifications([]);
      setUnread([]);
      prefsRef.current = DEFAULT_PREFERENCES;
      setPrefs(DEFAULT_PREFERENCES);
    }
    setHydratedAccountId(nextAccountId);
    setCurrentUser(user || null);
  }, []);

  const resumePendingCheckout = useCallback((user) => {
    if (requiresGooglePasswordSetup(user)) {
      setDrawer("auth");
      return false;
    }

    let hasPendingCheckout = false;
    try {
      hasPendingCheckout = window.sessionStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY) === "true";
      if (hasPendingCheckout) window.sessionStorage.removeItem(PENDING_CHECKOUT_STORAGE_KEY);
    } catch {
      // Checkout still works when session storage is unavailable.
    }
    if (!hasPendingCheckout) return false;

    setCheckoutStep(1);
    setPage("Checkout");
    setDrawer("");
    notify("You’re signed in. Your checkout is ready to continue.");
    return true;
  }, [notify]);

  const signOut = useCallback(async () => {
    activateCustomerAccount(null);
    setWelcomeName("");
    setDrawer("");
    try {
      window.sessionStorage.removeItem(WELCOMED_USER_KEY);
      window.sessionStorage.removeItem(PENDING_CHECKOUT_STORAGE_KEY);
    } catch {
      // The sign-out request still works when browser storage is unavailable.
    }

    try {
      await logoutCustomer();
    } catch (error) {
      console.error("Could not end the customer session cleanly:", error);
    }
    notify("Signed out of your BakeFree account.");
  }, [activateCustomerAccount, notify]);

  const signInWithCredentials = useCallback(async (email, password) => {
    try {
      const user = await loginCustomer(email, password);
      if (redirectAdministrator(user)) return { success: true, user };
      activateCustomerAccount(user);
      notify(`Welcome back, ${user.name || "friend"}!`);
      if (!resumePendingCheckout(user)) {
        if (requiresGooglePasswordSetup(user)) setDrawer("auth");
        else setDrawer("");
      }
      return { success: true, user };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [activateCustomerAccount, notify, resumePendingCheckout]);

  const signInWithPhone = useCallback(async (phoneNumber, otp) => {
    try {
      const user = await verifyPhoneLogin(phoneNumber, otp);
      if (redirectAdministrator(user)) return { success: true, user };
      activateCustomerAccount(user);
      notify(`Welcome back, ${user.name || "friend"}!`);
      if (!resumePendingCheckout(user)) {
        if (requiresGooglePasswordSetup(user)) setDrawer("auth");
        else setDrawer("");
      }
      return { success: true, user };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [activateCustomerAccount, notify, resumePendingCheckout]);

  const createCurrentCustomerPassword = useCallback(async (password, confirmPassword) => {
    try {
      const user = await createCustomerPassword(password, confirmPassword);
      activateCustomerAccount(user);
      notify("Your password is set. You can now use Google or email sign-in.");
      if (!resumePendingCheckout(user)) setDrawer("");
      return { success: true, user };
    } catch (error) {
      return { success: false, error: error.message || "Could not set your password." };
    }
  }, [activateCustomerAccount, notify, resumePendingCheckout]);

  const registerNewCustomer = useCallback(async (name, email, password) => {
    try {
      const result = await registerCustomer(name, email, password);
      return { success: true, result };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);
  const count = cart.reduce((s, x) => s + x.qty, 0),
    total = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    let a = products.filter(
      (p) => {
        const productCategory = String(p.category ?? "")
          .trim()
          .toLocaleLowerCase();
        const matchesCategory =
          category === "All" ||
          productCategory === category.trim().toLocaleLowerCase();
        const searchableText = [p.name, p.category, p.desc, p.tag]
          .map((value) => String(value ?? ""))
          .join(" ")
          .toLocaleLowerCase();
        const matchesSearch = !query || searchableText.includes(query);

        return matchesCategory && matchesSearch && Number(p.price) <= maxPrice;
      },
    );
    if (sort === "low") a.sort((x, y) => x.price - y.price);
    if (sort === "high") a.sort((x, y) => y.price - x.price);
    if (sort === "rating") a.sort((x, y) => y.rating - x.rating);
    return a;
  }, [products, category, search, sort, maxPrice]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.font = fontSize;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      window.localStorage.setItem(FONT_STORAGE_KEY, fontSize);
    } catch {
      // Appearance preferences still apply for the current session.
    }
  }, [theme, fontSize]);
  useEffect(() => {
    prefsRef.current = prefs;
    document.documentElement.dataset.motion = prefs.reducedMotion ? "reduced" : "full";
    try {
      if (!currentUser?.id || hydratedAccountId !== String(currentUser.id)) return;
      window.localStorage.setItem(accountStorageKey(PREFERENCES_STORAGE_KEY, currentUser.id), JSON.stringify(prefs));
    } catch {
      // Preferences still apply for the current session.
    }
  }, [prefs, currentUser?.id, hydratedAccountId]);
  useEffect(() => {
    try {
      window.localStorage.setItem(DELIVERY_STORAGE_KEY, delivery);
    } catch {
      // Delivery selection still works for the current session.
    }
  }, [delivery]);
  useEffect(() => {
    setAddress((currentAddress) => {
      const addressType = currentAddress.startsWith("Work ·") ? "Work" : "Home";
      return `${addressType} · ${deliveryCity}`;
    });
  }, [deliveryCity]);
  useEffect(() => {
    const controller = new AbortController();
    fetchDeliveryAreas({ signal: controller.signal })
      .then((cities) => setDeliveryCities(cities))
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error("Could not load delivery areas:", error);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDeliveryAreasLoading(false);
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    let welcomeTimer;
    fetchCurrentUser({ signal: controller.signal })
      .then((user) => {
        if (user && redirectAdministrator(user)) return;
        activateCustomerAccount(user);
        const currentAuthPath = stripAppBase().toLowerCase() || "/";
        const sharedAuthPath = SHARED_AUTH_PATHS[currentAuthPath];
        if (!user) {
          if (sharedAuthPath) {
            redirectToRoleBasedSignIn(sharedAuthPath, window.location.search);
            return;
          }
          try {
            window.sessionStorage.removeItem(WELCOMED_USER_KEY);
          } catch {
            // Session storage is optional; profile loading should still succeed.
          }
          return;
        }

        resumePendingCheckout(user);
        if (sharedAuthPath) {
          setDrawer(requiresGooglePasswordSetup(user) ? "auth" : "");
        }

        const userKey = String(user.id || user.email || "customer");
        let shouldWelcome = true;
        try {
          shouldWelcome =
            window.sessionStorage.getItem(WELCOMED_USER_KEY) !== userKey;
          if (shouldWelcome) {
            window.sessionStorage.setItem(WELCOMED_USER_KEY, userKey);
          }
        } catch {
          // Session storage is optional; the welcome still appears this visit.
        }

        if (shouldWelcome) {
          const firstName = user.name?.trim().split(/\s+/)[0] || "there";
          setWelcomeName(firstName);
          welcomeTimer = window.setTimeout(() => setWelcomeName(""), 2400);
          notify(`Welcome to BakeFree, ${firstName}!`);
          addNotification({
            type: "Account",
            title: `Welcome, ${firstName}!`,
            body: "You are signed in. Your bakery favorites are ready to explore.",
            kind: "account",
            dedupeKey: `account-welcome:${userKey}`,
          });
        }
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error("Could not load the signed-in customer profile:", error);
        }
      });

    return () => {
      controller.abort();
      if (welcomeTimer) window.clearTimeout(welcomeTimer);
    };
  }, [activateCustomerAccount, addNotification, notify, resumePendingCheckout]);
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // The in-memory cart remains usable if browser storage is full or disabled.
    }
  }, [cart]);
  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // The in-memory wishlist remains usable if browser storage is disabled.
    }
  }, [wishlist]);
  useEffect(() => {
    try {
      if (!currentUser?.id || hydratedAccountId !== String(currentUser.id)) return;
      const activity = notifications
        .filter((item) => String(item.id).startsWith("activity:"))
        .slice(0, 50)
        .map(({ icon, ...item }) => item);
      window.localStorage.setItem(
        accountStorageKey(NOTIFICATIONS_STORAGE_KEY, currentUser.id),
        JSON.stringify(activity),
      );
      window.localStorage.setItem(accountStorageKey(UNREAD_STORAGE_KEY, currentUser.id), JSON.stringify(unread));
    } catch {
      // Notifications remain available for the current session.
    }
  }, [notifications, unread, currentUser?.id, hydratedAccountId]);
  useEffect(() => {
    try {
      if (!currentUser?.id || hydratedAccountId !== String(currentUser.id)) return;
      window.localStorage.setItem(accountStorageKey(ORDERS_STORAGE_KEY, currentUser.id), JSON.stringify(placedOrders));
    } catch {
      // Recent orders remain available for the current session.
    }
  }, [placedOrders, currentUser?.id, hydratedAccountId]);
  useEffect(() => {
    placedOrdersRef.current = placedOrders;
  }, [placedOrders]);
  useEffect(() => {
    if (!currentUser?.id) return undefined;
    const controller = new AbortController();
    let cancelled = false;
    const loadOrders = async () => {
      try {
        const orders = await fetchCustomerOrders({ signal: controller.signal });
        if (!cancelled) {
          const nextOrders = ordersForDisplay(orders);
          const previousById = new Map(
            placedOrdersRef.current.map((order) => [String(order.id), order]),
          );
          nextOrders.forEach((order) => {
            const previous = previousById.get(String(order.id));
            const previousStatus = String(previous?.status || "").toUpperCase();
            const nextStatus = String(order.status || "").toUpperCase();
            if (previous && previousStatus && nextStatus && previousStatus !== nextStatus) {
              addNotification({
                type: "Orders",
                title: "Order status updated",
                body: `Order #${order.id} is now ${nextStatus.toLowerCase()}.`,
                kind: "order",
                dedupeKey: `order-status:${order.id}:${nextStatus}:${order.updatedAt || ""}`,
              });
            }
          });
          placedOrdersRef.current = nextOrders;
          setPlacedOrders(nextOrders);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Could not load customer orders:", error);
        }
      }
    };
    loadOrders();
    if (page === "Orders" || page === "Track Order") {
      const interval = window.setInterval(loadOrders, 30000);
      return () => {
        cancelled = true;
        controller.abort();
        window.clearInterval(interval);
      };
    }
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [addNotification, currentUser?.id, ordersForDisplay, page]);
  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, [page]);
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    async function loadProducts() {
      try {
        if (!cachedProducts.length) setProductsLoading(true);
        setProductsError("");
        const data = await fetchProducts({ signal: controller.signal });
        if (!cancelled) {
          setProducts(normalizeProducts(data));
        }
      } catch (error) {
        if (error.name === "AbortError") return;
        console.error("Could not load live bakery products:", error);
        if (!cancelled)
          setProductsError(error.message || "Could not load products.");
        // Keep the demo products visible if the API request fails.
      } finally {
        if (!cancelled) setProductsLoading(false);
      }
    }
    loadProducts();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [cachedProducts.length]);
  const addToCart = useCallback(
    (p, qty = 1, opts = {}) => {
      qty = Math.max(1, Math.floor(Number(qty) || 1));
      const key = `${p.id}-${opts.weight || ""}-${opts.flavour || ""}`;
      setCart((old) => {
        const found = old.find((x) => x.key === key);
        return found
          ? old.map((x) =>
              x.key === key
                ? {
                    ...x,
                    qty: x.qty + qty,
                  }
                : x,
            )
          : [
              ...old,
              {
                ...p,
                key,
                qty,
                weight: opts.weight,
                flavour: opts.flavour,
                message: opts.message,
              },
            ];
      });
      setSelected(null);
      setDrawer("");
      notify(`${p.name} added to your cart`);
    },
    [notify],
  );
  const removeFromCart = useCallback((key) => {
    const item = cart.find((entry) => entry.key === key);
    if (!item) return;

    setCart((old) => old.filter((entry) => entry.key !== key));
    notify(`${item.name} removed from your cart`);
  }, [cart, notify]);
  const updateQty = useCallback((key, delta) => {
    if (!Number.isInteger(delta) || delta === 0) return;
    const item = cart.find((entry) => entry.key === key);
    if (!item) return;
    if (item.qty + delta <= 0) {
      removeFromCart(key);
      return;
    }

    setCart((old) =>
      old.map((entry) =>
        entry.key === key ? { ...entry, qty: entry.qty + delta } : entry,
      ),
    );
    notify(`${item.name} quantity updated`);
  }, [cart, notify, removeFromCart]);
  const toggleWish = useCallback(
    (id) => {
      const wasSaved = wishlist.includes(id);
      setWishlist((old) =>
        old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
      );
      notify(wasSaved ? "Removed from wishlist" : "Saved to wishlist");
    },
    [wishlist, notify],
  );
  function go(p) {
    setPage(p);
    setDrawer("");
    setSelected(null);
    setCategory("All");
  }
  const requestCheckout = useCallback(() => {
    if (!cart.length) {
      notify("Your cart is empty. Add a treat before checkout.");
      setPage("Explore");
      setDrawer("");
      return false;
    }

    if (!currentUser || requiresGooglePasswordSetup(currentUser)) {
      try {
        window.sessionStorage.setItem(PENDING_CHECKOUT_STORAGE_KEY, "true");
      } catch {
        // The sign-in gate still works without preserving the return path.
      }
      setPage("Cart");
      setCheckoutStep(1);
      if (!currentUser) {
        redirectToRoleBasedSignIn("/sign-in", "");
        return false;
      }
      setDrawer("auth");
      notify("Set a password for your Google account to continue to checkout.");
      return false;
    }

    try {
      window.sessionStorage.removeItem(PENDING_CHECKOUT_STORAGE_KEY);
    } catch {
      // Navigation does not depend on session storage.
    }
    setCheckoutStep(1);
    setDrawer("");
    setPage("Checkout");
    return true;
  }, [cart.length, currentUser, notify]);
  function productPage(p) {
    setSelected(p);
    setPage("Product");
    setQuantity(1);
    setFlavour("Chocolate");
    setWeight("500g");
  }
  const routeToProduct = useCallback((p) => {
    setSelected(p);
    setPage("Product");
    setQuantity(1);
  }, []);
  function filteredCategory(c) {
    setCategory(c);
    setPage("Explore");
    setDrawer("");
  }
  const subtotal = total,
    discount = couponApplied ? Math.round(subtotal * 0.2) : 0,
    deliveryFee = subtotal >= 599 || subtotal === 0 ? 0 : 40,
    grandTotal = subtotal - discount + deliveryFee;
  const placeOrder = useCallback(async (paymentMethod = "RAZORPAY") => {
    if (orderSubmitLockRef.current) return;
    if (!cart.length) {
      notify("Your cart is empty. Add a treat before checkout.");
      go("Explore");
      return;
    }
    if (!currentUser || requiresGooglePasswordSetup(currentUser)) {
      requestCheckout();
      return;
    }
    if (!deliveryIsAvailable) {
      notify(`BakeFree delivery is not available in ${deliveryCity} yet.`);
      return;
    }
    orderSubmitLockRef.current = true;
    try {
      setOrderSubmitting(true);
      const orderRequest = {
        address,
        deliveryCity,
        deliveryOtpChannel,
        couponCode: couponApplied ? "BAKE20" : "",
        items: cart.map((item) => ({ productId: String(item.id), qty: item.qty })),
      };
      const orderDetailsSignature = JSON.stringify({
        customerId: String(currentUser.id || currentUser.email),
        ...orderRequest,
      });
      const requestSignature = JSON.stringify({
        paymentMethod,
        orderDetailsSignature,
      });
      const signatureHash = await hashCheckoutSignature(requestSignature);
      if (!checkoutAttemptRef.current || checkoutAttemptRef.current.signature !== requestSignature) {
        let savedAttempt = null;
        try {
          const candidate = JSON.parse(window.localStorage.getItem(CHECKOUT_ATTEMPT_STORAGE_KEY) || "null");
          if (signatureHash && candidate?.signatureHash === signatureHash && typeof candidate.key === "string") {
            savedAttempt = candidate;
          }
        } catch {
          // Session storage is optional; a fresh request key still works.
        }
        const key = savedAttempt?.key || (typeof window.crypto?.randomUUID === "function"
          ? window.crypto.randomUUID()
          : `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`);
        checkoutAttemptRef.current = { signature: requestSignature, signatureHash, key };
        if (signatureHash) {
          try {
            window.localStorage.setItem(CHECKOUT_ATTEMPT_STORAGE_KEY, JSON.stringify({ signatureHash, key }));
          } catch {
            // In-memory idempotency is still active when browser storage is unavailable.
          }
        }
      }
      const idempotencyKey = checkoutAttemptRef.current.key;
      let savedOrder;
      let shouldClearCart = true;
      const pendingVerification = paymentVerificationRef.current;
      if (pendingVerification) {
        savedOrder = await verifyRazorpayPayment(pendingVerification.payment);
        shouldClearCart = pendingVerification.orderDetailsSignature === orderDetailsSignature;
        paymentVerificationRef.current = null;
        setPaymentConfirmationPending(false);
      } else if (paymentMethod === "COD") {
        savedOrder = await createCustomerOrder({ ...orderRequest, paymentMethod: "COD" }, idempotencyKey);
      } else {
        const gatewayOrder = await createRazorpayOrder(orderRequest, idempotencyKey);
        const checkoutResult = await openRazorpayCheckout(gatewayOrder, (message) => notify(message));
        if (checkoutResult.type === "dismissed") {
          let cancelled = false;
          await cancelRazorpayOrder(gatewayOrder.razorpayOrderId).then(() => {
            cancelled = true;
          }).catch((cancelError) => {
            console.warn("Could not cancel the unfinished Razorpay order:", cancelError);
          });
          if (cancelled) {
            clearSavedCheckoutAttempt(idempotencyKey);
            checkoutAttemptRef.current = null;
          }
          notify("Payment window closed. Your cart is unchanged.");
          return;
        }
        paymentVerificationRef.current = {
          payment: checkoutResult.payment,
          orderDetailsSignature,
        };
        setPaymentConfirmationPending(true);
        savedOrder = await verifyRazorpayPayment(checkoutResult.payment);
        paymentVerificationRef.current = null;
        setPaymentConfirmationPending(false);
      }
      clearSavedCheckoutAttempt(idempotencyKey);
      checkoutAttemptRef.current = null;
      const [order] = ordersForDisplay([savedOrder]);
      const previousOrder = placedOrdersRef.current.find((entry) => String(entry.id) === String(order.id));
      const isFirstConfirmation = !previousOrder
        || ["PAYMENT_PENDING", "PAYMENT_VERIFYING"].includes(String(previousOrder.status || "").toUpperCase());
      const nextOrders = [
        order,
        ...placedOrdersRef.current.filter((entry) => entry.id !== order.id),
      ].slice(0, 50);
      placedOrdersRef.current = nextOrders;
      setPlacedOrders(nextOrders);
      setActiveOrder(order.id);
      if (shouldClearCart) setCart([]);
      setCheckoutStep(1);
      setCoupon("");
      setCouponApplied(false);
      addNotification({
        type: "Orders",
        title: "Order placed successfully",
        body: `Order #${order.id} was placed with ${order.items.length} item${order.items.length === 1 ? "" : "s"}.`,
        kind: "order",
        dedupeKey: `order-placed:${order.id}`,
      });
      if (isFirstConfirmation) setOrderSuccess(order);
      notify(`Your order ${order.id} was placed successfully!`);
      go("Orders");
    } catch (error) {
      console.error("Could not place customer order:", error);
      notify(error.message || "Could not place the order. Please try again.");
    } finally {
      setOrderSubmitting(false);
      orderSubmitLockRef.current = false;
    }
  }, [
    addNotification,
    address,
    cart,
    couponApplied,
    currentUser,
    deliveryCity,
    deliveryIsAvailable,
    deliveryOtpChannel,
    go,
    notify,
    ordersForDisplay,
    requestCheckout,
  ]);
  const notifFiltered = notifications.filter(
    (n) => notifFilter === "All" || n.type === notifFilter,
  );
  const activeProduct = selected || products[0];
  const contextValue = {
    products,
    currentUser,
    updateCurrentUser: setCurrentUser,
    signOut,
    setProducts,
    productsLoading,
    setProductsLoading,
    productsError,
    setProductsError,
    welcomeName,
    page,
    setPage,
    category,
    setCategory,
    search,
    setSearch,
    sort,
    setSort,
    searchInputRef,
    cart,
    setCart,
    wishlist,
    setWishlist,
    selected,
    setSelected,
    drawer,
    setDrawer,
    activeOrder,
    setActiveOrder,
    placedOrders,
    orderSuccess,
    dismissOrderSuccess: () => setOrderSuccess(null),
    orderSubmitting,
    paymentConfirmationPending,
    theme,
    setTheme,
    fontSize,
    setFontSize,
    notifications,
    setNotifications,
    unread,
    setUnread,
    notifFilter,
    setNotifFilter,
    toast,
    setToast,
    maxPrice,
    setMaxPrice,
    delivery,
    setDelivery,
    deliveryCity,
    deliveryCities,
    deliveryAreasLoading,
    deliveryIsAvailable,
    flavour,
    setFlavour,
    weight,
    setWeight,
    quantity,
    setQuantity,
    prefs,
    setPrefs,
    coupon,
    setCoupon,
    couponApplied,
    setCouponApplied,
    address,
    setAddress,
    customMessage,
    setCustomMessage,
    checkoutStep,
    setCheckoutStep,
    deliveryOtpChannel,
    setDeliveryOtpChannel,
    profileName,
    accountEmail,
    notify,
    count,
    total,
    filtered,
    addToCart,
    removeFromCart,
    updateQty,
    placeOrder,
    requestCheckout,
    createCurrentCustomerPassword,
    toggleWish,
    go,
    productPage,
    routeToProduct,
    filteredCategory,
    subtotal,
    discount,
    deliveryFee,
    grandTotal,
    notifFiltered,
    activeProduct,
    signInWithCredentials,
    registerNewCustomer,
    signInWithPhone,
    getGoogleLoginUrl,
  };
  return (
    <CustomerAppContext.Provider value={contextValue}>
      <AppLayout>
        {!deliveryAreasLoading && !deliveryIsAvailable
          ? <DeliveryUnavailable />
          : <CustomerRoutes />}
      </AppLayout>
    </CustomerAppContext.Provider>
  );
}
export default App;
