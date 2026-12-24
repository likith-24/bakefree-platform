import { Button, IconButton } from "../../components/ui/Button.jsx";
import { useCustomerAppContext } from "../../app/CustomerAppContext.jsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CakeSlice,
  Heart,
  ShoppingBag,
  Bell,
  UserRound,
  MapPin,
  ArrowRight,
  ArrowUpRight,
  Star,
  Clock3,
  Truck,
  ShieldCheck,
  Sparkles,
  Plus,
  Minus,
  SlidersHorizontal,
  PackageCheck,
  Settings,
  Gift,
  LogOut,
  CircleHelp,
  Check,
  CalendarDays,
  CreditCard,
  ChevronRight,
  CheckCheck,
  Trash2,
  ChevronDown,
  Sun,
  Moon,
  Map,
  RotateCcw,
  PartyPopper,
  Wallet,
  MessageCircle,
  Leaf,
  BadgePercent,
  Phone,
  Mail,
} from "lucide-react";
import { cats, money } from "../../data/catalog.js";
import { redirectToRoleBasedSignIn } from "../../services/authService.js";
import {
  ProductGrid,
  SectionTitle,
  CategoryTiles,
} from "../../components/catalog/CatalogComponents.jsx";
import { Newsletter } from "../../components/layout/Newsletter.jsx";
import { CustomerAvatar } from "../../components/ui/CustomerAvatar.jsx";
import { responsiveImageProps, warmImage } from "../../utils/images.js";
import { confirmPhoneVerification, requestPhoneVerification } from "../../services/authService.js";
export function HomePage() {
  const {
    count,
    filtered,
    filteredCategory,
    go,
    maxPrice,
    prefs,
    products,
    setMaxPrice,
    setPage,
    setSort,
    sort,
    wishlist,
  } = useCustomerAppContext();
  const heroSlides = useMemo(() => {
    const uniqueImages = new Set();
    return products
      .filter((product) => {
        if (!product?.image || uniqueImages.has(product.image)) return false;
        uniqueImages.add(product.image);
        return true;
      })
      .map((product) => {
        const tag = String(product.tag || "").toLowerCase();
        const sales = Number(
          product.salesCount ??
            product.totalSales ??
            product.soldCount ??
            product.ordersCount ??
            0,
        );
        const rating = Number(product.rating) || 0;
        const reviews = Number(product.reviews) || 0;
        const labelBoost = /best.?seller/.test(tag)
          ? 300
          : /trending|popular|favourite|favorite/.test(tag)
            ? 160
            : 0;
        return {
          product,
          score: sales * 1000 + labelBoost + rating * 20 + Math.log1p(reviews) * 10,
        };
      })
      .sort((left, right) => right.score - left.score)
      .slice(0, 5)
      .map(({ product }) => product);
  }, [products]);
  const [heroIndex, setHeroIndex] = useState(1);
  const heroProduct = heroSlides[heroIndex % Math.max(heroSlides.length, 1)] || products[0];

  useEffect(() => {
    if (heroSlides.length < 2) return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setHeroIndex((current) => (current + 1) % heroSlides.length);
      }
    }, 8000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  useEffect(() => {
    if (heroSlides.length < 2) return;
    const nextSlide = heroSlides[(heroIndex + 1) % heroSlides.length];
    if (nextSlide?.image) {
      warmImage(
        responsiveImageProps(
          nextSlide.image,
          "(max-width: 650px) 100vw, (max-width: 1200px) 48vw, 50vw",
        ).src,
      );
    }
  }, [heroIndex, heroSlides]);

  const heroImageProps = responsiveImageProps(
    heroProduct?.image,
    "(max-width: 650px) 100vw, (max-width: 1200px) 48vw, 50vw",
  );
  return (
    <>
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-copy">
          <div className="eyebrow">
            <span /> PREMIUM BAKERY & FOOD
          </div>
          <h1>
            Happiness
            <br />
            in Every <em>Bite.</em>
          </h1>
          <p>
            Freshly baked cakes, pastries, ice creams and more — made with love,
            delivered with care.
          </p>
          <div className="hero-actions">
            <Button onClick={() => go("Explore")} variant="primary">
              Explore the menu <ArrowRight size={17} />
            </Button>
            <Button onClick={() => go("Custom Cake")} variant="secondary">
              <Sparkles size={16} /> Create a custom cake
            </Button>
            <Button onClick={() => setDrawer("ai")} variant="secondary" className="hero-ai-btn">
              <Sparkles size={16} /> Ask AI Baker
            </Button>
          </div>
          <div className="hero-proof">
            <span>
              <ShieldCheck /> Quality ingredients
            </span>
            <span>
              <Truck /> Careful delivery
            </span>
            <span>
              <Clock3 /> Made fresh daily
            </span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-art-float">
            <AnimatePresence initial={false}>
              {heroProduct && (
                <motion.img
                  key={heroProduct.id}
                  className="hero-cake"
                  width="900"
                  height="700"
                  {...heroImageProps}
                  loading={heroIndex === 1 ? "eager" : "lazy"}
                  fetchPriority={heroIndex === 1 ? "high" : "auto"}
                  decoding="async"
                  alt={`${heroProduct.name}, ${heroProduct.tag || "popular bakery favourite"}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={
                    prefs.reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.75, ease: "easeInOut" }
                  }
                />
              )}
            </AnimatePresence>
          </div>
          <div className="hero-ring ring-one" />
          <div className="hero-ring ring-two" />
          <div className="hero-note">
            <Sparkles size={17} />
            <span>
              {heroProduct?.tag || "Trending now"}
              <br />
              <b>customer favourite</b>
            </span>
          </div>
          <div className="hero-price">
            <small>BAKEFREE FAVOURITE</small>
            <b>{heroProduct?.name || "Freshly baked today"}</b>
            <strong>{heroProduct ? money(heroProduct.price) : ""}</strong>
          </div>
        </div>
        <div className="hero-bottom">
          <span>
            <CakeSlice /> Small-batch goodness
          </span>
          <span>
            <Leaf /> Thoughtful ingredients
          </span>
          <span>
            <Heart /> Made for your moments
          </span>
          <span className="hero-bottom-note">A little joy, delivered.</span>
        </div>
      </section>
      <nav className="home-shortcuts section-wrap" aria-label="Quick links">
        <button type="button" className="home-shortcut" onClick={() => go("Explore")}>
          <span className="home-shortcut-icon"><CakeSlice size={19} /></span>
          <span><b>Browse treats</b><small>Find your next favourite</small></span>
          <ArrowRight className="home-shortcut-arrow" size={16} />
        </button>
        <button type="button" className="home-shortcut" onClick={() => go("Wishlist")}>
          <span className="home-shortcut-icon wishlist-shortcut-icon"><Heart size={19} /></span>
          <span><b>Saved treats</b><small>{wishlist.length} in your wishlist</small></span>
          <ArrowRight className="home-shortcut-arrow" size={16} />
        </button>
        <button type="button" className="home-shortcut" onClick={() => go("Orders")}>
          <span className="home-shortcut-icon"><PackageCheck size={19} /></span>
          <span><b>Your orders</b><small>Track something sweet</small></span>
          <ArrowRight className="home-shortcut-arrow" size={16} />
        </button>
        <button type="button" className="home-shortcut" onClick={() => go("Cart")}>
          <span className="home-shortcut-icon"><ShoppingBag size={19} /></span>
          <span><b>Your basket</b><small>{count} {count === 1 ? "treat" : "treats"} inside</small></span>
          <ArrowRight className="home-shortcut-arrow" size={16} />
        </button>
      </nav>
      <section className="section-wrap category-section">
        <SectionTitle
          eyebrow="A LITTLE SOMETHING FOR EVERYONE"
          title={
            <>
              What are you craving <em>today?</em>
            </>
          }
          action="Explore all"
          click={() => go("Explore")}
        />
        <CategoryTiles />
      </section>
      <section className="section-wrap">
        <SectionTitle
          eyebrow="THE COMMUNITY FAVOURITES"
          title={
            <>
              Trending <em>near you.</em>
            </>
          }
          action="View all treats"
          click={() => go("Explore")}
        />
        <div className="filter-chips">
          <button className={sort === "featured" ? "chip active" : "chip"} onClick={() => setSort("featured")}>
            For you
          </button>
          <button className={sort === "rating" ? "chip active" : "chip"} onClick={() => setSort("rating")}>
            Best rated
          </button>
          <button className={maxPrice === 500 ? "chip active" : "chip"} onClick={() => {
            setMaxPrice(maxPrice === 500 ? 2000 : 500);
            setSort("low");
            setPage("Explore");
          }}>
            Under ₹500
          </button>
          <button className="chip" onClick={() => setPage("Offers")}>
            Offers
          </button>
        </div>
        <ProductGrid items={filtered.slice(0, 4)} priority={true} />
      </section>
      <section className="promo-grid section-wrap">
        <article className="promo-card promo-offer">
          <img
            src={products[3].image}
            loading="lazy"
            decoding="async"
            alt="Featured bakery treat"
          />
          <div>
            <span className="eyebrow">
              <span /> A SWEET LITTLE DEAL
            </span>
            <h3>
              A little more
              <br />
              <em>to love.</em>
            </h3>
            <p>Take 20% off your next treat.</p>
            <Button onClick={() => go("Offers")} variant="secondary">
              Explore offers <ArrowRight size={15} />
            </Button>
          </div>
        </article>
        <article className="promo-card promo-custom">
          <img src="https://images.unsplash.com/photo-1550617931-e17a7b70dce2?auto=format&fit=crop&w=800&q=92" />
          <div>
            <span className="eyebrow">
              <span /> MADE JUST FOR YOU
            </span>
            <h3>
              Your dream cake,
              <br />
              <em>your way.</em>
            </h3>
            <p>Design a centrepiece for your moment.</p>
            <Button onClick={() => go("Custom Cake")} variant="secondary">
              Start designing <ArrowRight size={15} />
            </Button>
          </div>
        </article>
        <article className="promo-card promo-box">
          <img src={products[11].image} loading="lazy" decoding="async" />
          <div>
            <span className="eyebrow">
              <span /> LITTLE BITES, BIG JOY
            </span>
            <h3>
              Sweet boxes
              <br />
              <em>to share.</em>
            </h3>
            <p>Made for gifting, sharing and keeping.</p>
            <Button
              onClick={() => filteredCategory("Dessert Boxes")}
              variant="secondary"
            >
              Shop dessert boxes <ArrowRight size={15} />
            </Button>
          </div>
        </article>
      </section>
      <section className="section-wrap">
        <SectionTitle
          eyebrow="YOUR NEXT FAVOURITE"
          title={
            <>
              Made for your <em>kind of moment.</em>
            </>
          }
          action="Browse menu"
          click={() => go("Explore")}
        />
        <ProductGrid items={products.slice(4, 8)} />
      </section>
      <section className="promise-strip">
        <div>
          <Truck />
          <span>
            <b>Careful delivery</b>
            <small>From our kitchen to your door</small>
          </span>
        </div>
        <div>
          <ShieldCheck />
          <span>
            <b>Quality ingredients</b>
            <small>Thoughtfully selected every day</small>
          </span>
        </div>
        <div>
          <CalendarDays />
          <span>
            <b>Plan your moment</b>
            <small>Schedule your treat</small>
          </span>
        </div>
        <div>
          <Heart />
          <span>
            <b>Made with love</b>
            <small>A little joy in every order</small>
          </span>
        </div>
      </section>
      <Newsletter />
    </>
  );
}
const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "rating", label: "Top rated" },
  { value: "low", label: "Price: low to high" },
  { value: "high", label: "Price: high to low" },
];

function SortDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const selectedIndex = Math.max(
    0,
    SORT_OPTIONS.findIndex((option) => option.value === value),
  );
  const selectedOption = SORT_OPTIONS[selectedIndex];

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const frame = window.requestAnimationFrame(() => {
      optionRefs.current[selectedIndex]?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, selectedIndex]);

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  };

  const handleOptionKeyDown = (event, index) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const offset = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex =
        (index + offset + SORT_OPTIONS.length) % SORT_OPTIONS.length;
      optionRefs.current[nextIndex]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const nextIndex = event.key === "Home" ? 0 : SORT_OPTIONS.length - 1;
      optionRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className={`sort-picker${open ? " is-open" : ""}`} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="sort-picker-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="product-sort-menu"
        onClick={() => setOpen((current) => !current)}
      >
        <span>{selectedOption.label}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {open && (
        <div
          className="sort-picker-menu"
          id="product-sort-menu"
          role="menu"
          aria-label="Sort products"
        >
          {SORT_OPTIONS.map((option, index) => (
            <button
              key={option.value}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              type="button"
              className={
                option.value === value
                  ? "sort-picker-option selected"
                  : "sort-picker-option"
              }
              role="menuitemradio"
              aria-checked={option.value === value}
              onClick={() => {
                onChange(option.value);
                closeMenu(true);
              }}
              onKeyDown={(event) => handleOptionKeyDown(event, index)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExplorePage() {
  const {
    category,
    filtered,
    maxPrice,
    prefs,
    products,
    setCategory,
    setDrawer,
    setMaxPrice,
    setPrefs,
    setSort,
    sort,
  } = useCustomerAppContext();
  return (
    <section className="page-section">
      <div className="page-banner">
        <div>
          <div className="eyebrow">
            <span /> THE BAKEFREE MENU
          </div>
          <h1>
            Find your next <em>favourite.</em>
          </h1>
          <p>
            Small-batch cakes, flaky pastries, cool treats and a little
            something savoury.
          </p>
        </div>
        <div className="banner-art">
          <img
            src={products[1].image}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            alt={products[1].name}
          />
        </div>
      </div>
      <div className="explore-toolbar">
        <div>
          <span className="result-count">
            {filtered.length} delicious finds
          </span>
          <div className="category-tabs">
            {cats.map((c) => (
              <button
                key={c.name}
                className={
                  category === c.name ? "category-tab active" : "category-tab"
                }
                onClick={() => setCategory(c.name)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <div className="sort-controls">
          <Button
            className="small ai-explore-btn"
            onClick={() => setDrawer("ai")}
            variant="secondary"
            title="Get AI food recommendations"
          >
            <Sparkles size={14} /> AI Suggestions
          </Button>
          <Button
            className="small"
            onClick={() => setDrawer("filters")}
            variant="secondary"
          >
            <SlidersHorizontal size={15} /> Filters
          </Button>
          <SortDropdown value={sort} onChange={setSort} />
        </div>
      </div>
      <div className="explore-layout">
        <aside className="filter-sidebar">
          <h3>Refine your treats</h3>
          <label>
            Maximum price <b>{money(maxPrice)}</b>
          </label>
          <input
            type="range"
            min="100"
            max="2000"
            step="50"
            value={maxPrice}
            style={{ "--range-progress": `${((maxPrice - 100) / 1900) * 100}%` }}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
          />
          <div className="filter-block">
            <b>Category</b>
            {cats.map((c) => (
              <button key={c.name} onClick={() => setCategory(c.name)}>
                <span
                  className={
                    category === c.name ? "fake-check checked" : "fake-check"
                  }
                >
                  {category === c.name && <Check size={11} />}
                </span>
                {c.name}
              </button>
            ))}
          </div>
          <div className="filter-block">
            <b>Dietary preferences</b>
            <label className="filter-check">
              <input
                type="checkbox"
                checked={prefs.eggless}
                onChange={(e) =>
                  setPrefs({
                    ...prefs,
                    eggless: e.target.checked,
                  })
                }
              />{" "}
              Eggless options
            </label>
            <label className="filter-check">
              <input type="checkbox" /> Vegetarian
            </label>
          </div>
          <button
            className="clear-filter"
            onClick={() => {
              setCategory("All");
              setMaxPrice(2000);
              setPrefs({
                ...prefs,
                eggless: false,
              });
            }}
          >
            Reset filters
          </button>
        </aside>
        <div className="explore-results">
          <ProductGrid
            items={filtered.filter((p) => !prefs.eggless || p.veg)}
          priority
          />
        </div>
      </div>
    </section>
  );
}
export function ProductPage() {
  const {
    activeProduct,
    addToCart,
    customMessage,
    flavour,
    go,
    products,
    quantity,
    setCustomMessage,
    setFlavour,
    setPage,
    setQuantity,
    setWeight,
    toggleWish,
    weight,
    wishlist,
  } = useCustomerAppContext();
  const p = activeProduct;
  const galleryImages = useMemo(() => {
    const candidates = [p.image, ...(Array.isArray(p.images) ? p.images : [])]
      .map((image) =>
        typeof image === "string"
          ? image
          : image?.url ?? image?.imageUrl ?? image?.src,
      )
      .filter((image) => typeof image === "string" && image.trim());
    return [...new Set(candidates)];
  }, [p.id, p.image, p.images]);
  const [activeImage, setActiveImage] = useState(p.image);
  useEffect(() => {
    setActiveImage(p.image);
  }, [p.id, p.image]);
  const detailImageProps = responsiveImageProps(
    activeImage || p.image,
    "(max-width: 650px) 100vw, 54vw",
  );
  const price =
    p.price + (weight === "1kg" ? 500 : weight === "2kg" ? 1100 : 0);
  return (
    <section className="page-section product-detail-page">
      <div className="breadcrumbs">
        <button onClick={() => go("Home")}>Home</button>
        <ChevronRight size={14} />
        <button onClick={() => go("Explore")}>Explore</button>
        <ChevronRight size={14} />
        <span>{p.name}</span>
      </div>
      <div className="product-detail">
        <div
          className={
            galleryImages.length > 1 ? "detail-gallery has-thumbs" : "detail-gallery"
          }
        >
          {galleryImages.length > 1 && (
            <div className="detail-thumbs" aria-label={`${p.name} image gallery`}>
              {galleryImages.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={image === activeImage ? "thumb active" : "thumb"}
                  aria-label={`Show ${p.name} image ${index + 1}`}
                  aria-pressed={image === activeImage}
                  onClick={() => setActiveImage(image)}
                >
                  <img
                    src={responsiveImageProps(image, "70px").src}
                    loading="lazy"
                    decoding="async"
                    alt=""
                  />
                </button>
              ))}
            </div>
          )}
          <div className="detail-main-image">
            <img
              key={activeImage || p.image}
              className="detail-zoom-image"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              {...detailImageProps}
              alt={p.name}
            />
            <span className="product-tag">{p.tag}</span>
            <button
              className={
                wishlist.includes(p.id) ? "wish-btn saved" : "wish-btn"
              }
              onClick={() => toggleWish(p.id)}
            >
              <Heart fill={wishlist.includes(p.id) ? "currentColor" : "none"} />
            </button>
          </div>
        </div>
        <div className="detail-info">
          <div className="eyebrow">
            <span /> FRESHLY MADE FOR YOU
          </div>
          <h1>{p.name}</h1>
          <div className="detail-rating">
            <span className="rating">
              <Star size={13} fill="currentColor" />
              {p.rating}
            </span>{" "}
            <span>{p.reviews} reviews</span>
            <span className="dot-sep" />{" "}
            <span>
              <Clock3 size={14} />
              {p.time}
            </span>
          </div>
          <div className="detail-price">
            {money(price)} <del>{money(Math.round(price * 1.15))}</del>
            <span>15% OFF</span>
          </div>
          <p className="detail-description">{p.desc}</p>
          <div className="option-group">
            <div className="option-label">
              Size <span>Choose your size</span>
            </div>
            <div className="option-row">
              {["500g", "1kg", "2kg"].map((w) => (
                <button
                  key={w}
                  className={
                    weight === w ? "option-card selected" : "option-card"
                  }
                  onClick={() => setWeight(w)}
                >
                  <b>{w}</b>
                  <small>
                    {money(
                      p.price + (w === "1kg" ? 500 : w === "2kg" ? 1100 : 0),
                    )}
                  </small>
                </button>
              ))}
            </div>
          </div>
          <div className="option-group">
            <div className="option-label">
              Flavour <span>Choose a flavour</span>
            </div>
            <div className="option-row">
              {["Chocolate", "Dark Chocolate", "Belgian"].map((f) => (
                <button
                  key={f}
                  className={
                    flavour === f ? "pill-option selected" : "pill-option"
                  }
                  onClick={() => setFlavour(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="option-group">
            <label className="option-label" htmlFor="cake-message">
              Message on cake <span>Optional</span>
            </label>
            <input
              id="cake-message"
              className="text-input"
              maxLength="45"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="e.g. Happy Birthday, Alex!"
            />
          </div>
          <div className="product-detail-actions">
            <div className="quantity-stepper">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>
                <Minus size={15} />
              </button>
              <b>{quantity}</b>
              <button onClick={() => setQuantity(quantity + 1)}>
                <Plus size={15} />
              </button>
            </div>
            <Button
              className="add-detail"
              onClick={() => {
                addToCart(
                  {
                    ...p,
                    price,
                  },
                  quantity,
                  {
                    weight,
                    flavour,
                    message: customMessage,
                  },
                );
                setPage("Product");
              }}
              variant="primary"
            >
              <ShoppingBag size={17} /> Add to bag · {money(price * quantity)}
            </Button>
            <IconButton
              className="detail-wish"
              onClick={() => toggleWish(p.id)}
              label="Toggle wishlist"
            >
              <Heart />
            </IconButton>
          </div>
          <div className="detail-perks">
            <span>
              <ShieldCheck /> Quality ingredients
            </span>
            <span>
              <Truck /> Careful delivery
            </span>
            <span>
              <Clock3 /> Fresh to order
            </span>
          </div>
        </div>
      </div>
      <section className="section-wrap detail-recommend">
        <SectionTitle
          eyebrow="YOU MAY ALSO LOVE"
          title={
            <>
              More to make you <em>smile.</em>
            </>
          }
        />
        <ProductGrid
          items={products.filter((x) => x.id !== p.id).slice(0, 4)}
        />
      </section>
    </section>
  );
}
export function CartPage() {
  const {
    cart,
    coupon,
    couponApplied,
    deliveryFee,
    discount,
    go,
    grandTotal,
    notify,
    requestCheckout,
    routeToProduct,
    removeFromCart,
    setCoupon,
    setCouponApplied,
    subtotal,
    updateQty,
  } = useCustomerAppContext();
  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">
            <span /> YOUR LITTLE JOY BASKET
          </div>
          <h1>
            Your <em>bag.</em>
          </h1>
          <p>Everything looks a little sweeter from here.</p>
        </div>
        <Button onClick={() => go("Explore")} variant="secondary">
          Continue shopping <ArrowRight size={15} />
        </Button>
      </div>
      {cart.length === 0 ? (
        <div className="empty-state large">
          <ShoppingBag size={38} />
          <h3>Your bag is waiting for something sweet</h3>
          <p>Find your favourites and add a little joy to your day.</p>
          <Button onClick={() => go("Explore")} variant="primary">
            Explore the menu <ArrowRight size={16} />
          </Button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.map((item) => (
              <article className="cart-item" key={item.key}>
                <img
                  src={item.image}
                  loading="lazy"
                  decoding="async"
                  alt={item.name}
                />
                <div className="cart-item-info">
                  <button
                    className="cart-item-title"
                    onClick={() => routeToProduct(item)}
                  >
                    {item.name}
                  </button>
                  <p>
                    {item.weight && `${item.weight} · `}
                    {item.flavour || item.category}
                  </p>
                  {item.message && <small>Message: {item.message}</small>}
                  <strong>{money(item.price)}</strong>
                  <div className="quantity-stepper">
                    <button onClick={() => updateQty(item.key, -1)}>
                      <Minus size={13} />
                    </button>
                    <b>{item.qty}</b>
                    <button onClick={() => updateQty(item.key, 1)}>
                      <Plus size={13} />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="remove-item"
                  aria-label={`Remove ${item.name} from cart`}
                  onClick={() => removeFromCart(item.key)}
                >
                  <Trash2 size={16} />
                  <span>Remove</span>
                </button>
              </article>
            ))}
          </div>
          <aside className="order-summary">
            <h3>Order summary</h3>
            <div className="summary-line">
              <span>Subtotal</span>
              <b>{money(subtotal)}</b>
            </div>
            <div className="summary-line">
              <span>Delivery</span>
              <b>{deliveryFee === 0 ? "FREE" : money(deliveryFee)}</b>
            </div>
            {couponApplied && (
              <div className="summary-line discount">
                <span>BAKE20 discount</span>
                <b>−{money(discount)}</b>
              </div>
            )}
            <div className="coupon-row">
              <input
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                placeholder="Coupon code"
              />
              <button
                onClick={() => {
                  if (coupon.trim().toUpperCase() === "BAKE20") {
                    setCouponApplied(true);
                    notify("20% discount applied");
                  } else notify("Try BAKE20 for the demo offer");
                }}
              >
                Apply
              </button>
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
              Continue to checkout <ArrowRight size={16} />
            </Button>
            <p className="secure-note">
              <ShieldCheck size={14} /> Secure checkout UI · demo only
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}
export function CheckoutPage() {
  const {
    address,
    cart,
    checkoutStep,
    currentUser,
    deliveryCity,
    deliveryFee,
    deliveryOtpChannel,
    go,
    grandTotal,
    notify,
    orderSubmitting,
    paymentConfirmationPending,
    placeOrder,
    requestCheckout,
    setAddress,
    setCheckoutStep,
    setDeliveryOtpChannel,
    total,
  } = useCustomerAppContext();
  const [deliveryOption, setDeliveryOption] = useState("standard");
  const [scheduleAt, setScheduleAt] = useState("");
  const [paymentOption, setPaymentOption] = useState("online");
  useEffect(() => {
    if (!currentUser) {
      requestCheckout();
    }
  }, [currentUser, requestCheckout]);
  const steps = [
    { title: "Shipping address", caption: "Where to deliver" },
    { title: "Payment details", caption: "Choose a method" },
    { title: "Review your order", caption: "Confirm the details" },
  ];

  return (
    <section className="page-section checkout-page">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">
            <span /> ALMOST AT YOUR DOOR
          </div>
          <h1>
            Complete your <em>order.</em>
          </h1>
          <p>Review your delivery details and items before placing your order.</p>
        </div>
      </div>

      <nav className="checkout-steps" aria-label="Checkout progress">
        {steps.map((step, i) => (
          <button
            type="button"
            key={step.title}
            className={
              checkoutStep === i + 1
                ? "checkout-step active"
                : checkoutStep > i + 1
                  ? "checkout-step complete"
                  : "checkout-step"
            }
            onClick={() => setCheckoutStep(i + 1)}
          >
            <span className="checkout-step-number">
              {checkoutStep > i + 1 ? <Check size={15} /> : i + 1}
            </span>
            <span className="checkout-step-copy">
              <b>{step.title}</b>
              <small>{step.caption}</small>
            </span>
          </button>
        ))}
      </nav>

      <div className="checkout-layout">
        <div className="checkout-panel">
          <div className="checkout-panel-heading">
            <span className="checkout-kicker">STEP {checkoutStep} OF 3</span>
            <h2>{steps[checkoutStep - 1]?.title || steps[0].title}</h2>
            <p>
              {checkoutStep === 1
                ? "Select a saved delivery address and how you would like your order delivered."
                : checkoutStep === 2
                  ? "Choose a payment option for this order."
                  : "Check the details below. You can go back to make changes before placing the order."}
            </p>
          </div>

          {checkoutStep === 1 ? (
            <div className="checkout-section-stack">
              <div className="checkout-section-title">
                <MapPin size={17} />
                <div><b>Delivery address</b><small>Saved address in {deliveryCity}, India</small></div>
              </div>
              <div className="checkout-address-list">
                <label className={`address-option${address === `Home · ${deliveryCity}` ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="checkout-address"
                  checked={address === `Home · ${deliveryCity}`}
                  onChange={() => setAddress(`Home · ${deliveryCity}`)}
                />
                <MapPin />
                <span>
                  <b>Home</b>
                  <small>{deliveryCity}, India</small>
                </span>
                {address === `Home · ${deliveryCity}` && <Check className="address-selected-check" />}
                </label>
                <label className={`address-option${address === `Work · ${deliveryCity}` ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="checkout-address"
                  checked={address === `Work · ${deliveryCity}`}
                  onChange={() => setAddress(`Work · ${deliveryCity}`)}
                />
                <MapPin />
                <span>
                  <b>Work</b>
                  <small>Alternate address · {deliveryCity}</small>
                </span>
                {address === `Work · ${deliveryCity}` && <Check className="address-selected-check" />}
                </label>
              </div>
              <div className="checkout-section-title delivery-section-title">
                <Truck size={17} />
                <div><b>Delivery option</b><small>Choose when your order should arrive</small></div>
              </div>
              <div className="delivery-options checkout-delivery-options">
                <label className={deliveryOption === "standard" ? "is-selected" : ""}>
                  <input type="radio" name="delivery" checked={deliveryOption === "standard"} onChange={() => setDeliveryOption("standard")} />
                  <span><b>Standard delivery</b><small>35–50 minutes · Free over ₹599</small></span>
                  <strong className="checkout-option-trailing">{deliveryFee === 0 ? "FREE" : money(deliveryFee)}</strong>
                </label>
                <label className={deliveryOption === "scheduled" ? "is-selected" : ""}>
                  <input type="radio" name="delivery" checked={deliveryOption === "scheduled"} onChange={() => setDeliveryOption("scheduled")} />
                  <span><b>Schedule delivery</b><small>Choose a future date and time slot</small></span>
                  <CalendarDays className="checkout-option-trailing" size={18} />
                </label>
                {deliveryOption === "scheduled" && (
                  <label className="checkout-schedule-field">
                    <span>Delivery date and time</span>
                    <input className="text-input" type="datetime-local" value={scheduleAt} onChange={(event) => setScheduleAt(event.target.value)} />
                  </label>
                )}
              </div>
              <Button
                onClick={() =>
                  notify(
                    "Address form can be connected to your account API later.",
                  )
                }
                variant="secondary"
              >
                <Plus size={15} /> Add new address
              </Button>
            </div>
          ) : checkoutStep === 2 ? (
            <div className="checkout-section-stack">
              <div className="checkout-section-title">
                <CreditCard size={17} />
                <div><b>Payment method</b><small>Choose Razorpay checkout or pay on delivery</small></div>
              </div>
              <div className="delivery-options checkout-payment-options">
                <label className={paymentOption === "online" ? "is-selected" : ""}>
                  <input type="radio" name="pay" checked={paymentOption === "online"} onChange={() => setPaymentOption("online")} />
                  <CreditCard />
                  <span><b>Pay online with Razorpay</b><small>Cards, UPI and other available methods · secure checkout</small></span>
                  {paymentOption === "online" && <Check className="checkout-option-check" size={17} />}
                </label>
                <label className={paymentOption === "cod" ? "is-selected" : ""}>
                  <input type="radio" name="pay" checked={paymentOption === "cod"} onChange={() => setPaymentOption("cod")} />
                  <Wallet />
                  <span><b>Cash on delivery</b><small>Pay when your order arrives</small></span>
                  {paymentOption === "cod" && <Check className="checkout-option-check" size={17} />}
                </label>
              </div>
              <div className="checkout-section-title delivery-section-title">
                <ShieldCheck size={17} />
                <div><b>Delivery confirmation code</b><small>Sent when your order is out for delivery; it stays valid until delivery and works once</small></div>
              </div>
              <div className="delivery-options checkout-payment-options">
                <label className={deliveryOtpChannel === "EMAIL" ? "is-selected" : ""}>
                  <input type="radio" name="delivery-otp-channel" checked={deliveryOtpChannel === "EMAIL"} onChange={() => setDeliveryOtpChannel("EMAIL")} />
                  <span><b>Email code</b><small>{currentUser?.email || "Your verified account email"}</small></span>
                  {deliveryOtpChannel === "EMAIL" && <Check className="checkout-option-check" size={17} />}
                </label>
                <label className={deliveryOtpChannel === "SMS" ? "is-selected" : ""}>
                  <input type="radio" name="delivery-otp-channel" checked={deliveryOtpChannel === "SMS"} disabled={!currentUser?.smsOtpEnabled || !currentUser?.phoneVerified} onChange={() => setDeliveryOtpChannel("SMS")} />
                  <span><b>SMS code</b><small>{currentUser?.phoneVerified ? currentUser.phoneNumber : "Verify your phone in Account first"}</small></span>
                  {deliveryOtpChannel === "SMS" && <Check className="checkout-option-check" size={17} />}
                </label>
              </div>
              {!currentUser?.smsOtpEnabled && <p className="checkout-demo-note"><ShieldCheck size={16} /><span>Email delivery codes are available. SMS is optional and remains off until AWS SMS is configured.</span></p>}
              <div className="checkout-demo-note"><ShieldCheck size={16} /><span>Online payments are verified by BakeFree’s server before your order is confirmed. The configured Razorpay key determines test or live mode.</span></div>
            </div>
          ) : (
            <div className="checkout-review-list">
              <section className="checkout-review-card">
                <div className="checkout-review-heading"><span><MapPin size={16} /> Shipping address</span><button type="button" onClick={() => setCheckoutStep(1)}>Edit</button></div>
                <b>{address || `Home · ${deliveryCity}`}</b>
                <small>{deliveryCity}, India</small>
              </section>
              <section className="checkout-review-card">
                <div className="checkout-review-heading"><span><ShieldCheck size={16} /> Delivery confirmation</span><button type="button" onClick={() => setCheckoutStep(2)}>Edit</button></div>
                <b>{deliveryOtpChannel === "SMS" ? "SMS one-time code" : "Email one-time code"}</b>
                <small>Required to confirm the handoff when your order arrives.</small>
              </section>
              <section className="checkout-review-card">
                <div className="checkout-review-heading"><span><Truck size={16} /> Delivery</span><button type="button" onClick={() => setCheckoutStep(1)}>Edit</button></div>
                <b>{deliveryOption === "scheduled" ? "Scheduled delivery" : "Standard delivery"}</b>
                <small>{deliveryOption === "scheduled" && scheduleAt ? new Date(scheduleAt).toLocaleString() : deliveryOption === "scheduled" ? "Date and time not selected" : "35–50 minutes"}</small>
              </section>
              <section className="checkout-review-card">
                <div className="checkout-review-heading"><span>{paymentOption === "online" ? <CreditCard size={16} /> : <Wallet size={16} />} Payment</span><button type="button" onClick={() => setCheckoutStep(2)}>Edit</button></div>
                <b>{paymentOption === "online" ? "Razorpay secure checkout" : "Cash on delivery"}</b>
                <small>{paymentOption === "online" ? "Payment confirmation is required before the order is placed" : "Pay when your order arrives"}</small>
              </section>
              <div className="checkout-demo-note"><ShieldCheck size={16} /><span>{paymentOption === "online" ? "Razorpay verifies this payment with the server before your order is placed." : "Your order will be saved to your account as a cash-on-delivery order."}</span></div>
            </div>
          )}
          <div className="checkout-footer">
            <Button
              onClick={() =>
                checkoutStep > 1
                  ? setCheckoutStep(checkoutStep - 1)
                  : go("Cart")
              }
              disabled={orderSubmitting || paymentConfirmationPending}
              variant="secondary"
            >
              Back
            </Button>
            <Button
              disabled={orderSubmitting}
              onClick={() => {
                if (checkoutStep < 3) {
                  setCheckoutStep(checkoutStep + 1);
                } else {
                  void placeOrder(paymentOption === "online" ? "RAZORPAY" : "COD");
                }
              }}
              variant="primary"
            >
              {paymentConfirmationPending
                ? orderSubmitting ? "Confirming payment…" : "Retry payment confirmation"
                : checkoutStep < 3 ? "Continue" : orderSubmitting ? "Processing…" : paymentOption === "online" ? "Pay securely" : "Place COD order"}
              {checkoutStep < 3 && <ArrowRight size={16} />}
            </Button>
          </div>
        </div>
        <aside className="order-summary checkout-order-summary">
          <div className="checkout-summary-heading"><div><span className="checkout-kicker">ORDER SUMMARY</span><h3>Your order</h3></div><span className="checkout-item-count">{cart.reduce((count, item) => count + item.qty, 0)} items</span></div>
          <div className="checkout-summary-items">
            {cart.map((x) => (
              <div className="mini-summary" key={x.key}>
                <div className="checkout-summary-image"><img src={x.image} loading="lazy" decoding="async" alt={x.name} /><span>{x.qty}</span></div>
                <span className="checkout-summary-product">{x.name}<small>{money(x.price)} each</small></span>
                <b>{money(x.price * x.qty)}</b>
              </div>
            ))}
          </div>
          <button type="button" className="checkout-edit-cart" onClick={() => go("Cart")}>Edit cart <ChevronRight size={15} /></button>
          <div className="checkout-summary-totals">
            <div className="summary-line"><span>Subtotal</span><b>{money(total)}</b></div>
            <div className="summary-line"><span>Delivery</span><b>{deliveryFee === 0 ? "FREE" : money(deliveryFee)}</b></div>
            <div className="summary-line total"><span>Total</span><strong>{money(grandTotal)}</strong></div>
          </div>
          <p className="secure-note"><ShieldCheck size={14} /> {paymentOption === "online" ? "Razorpay verified checkout" : "Cash on delivery"}</p>
        </aside>
      </div>
    </section>
  );
}
export function OrdersPage() {
  const { addToCart, go, placedOrders, products, setActiveOrder } =
    useCustomerAppContext();
  const statusLabel = (status) =>
    String(status || "PLACED")
      .replaceAll("_", " ")
      .toLocaleLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow"><span /> YOUR BAKEFREE JOURNEY</div>
          <h1>Orders & <em>little moments.</em></h1>
          <p>See order progress and status updates from the bakery.</p>
        </div>
        <Button onClick={() => go("Explore")} variant="secondary">
          Order again <RotateCcw size={15} />
        </Button>
      </div>
      {placedOrders.length ? placedOrders.map((order) => {
        const firstItem = order.items?.[0];
        const itemCount = (order.items || []).reduce((sum, item) => sum + Number(item.qty || 0), 0);
        const status = order.status || "PLACED";
        const product = products.find((item) => String(item.id) === String(firstItem?.productId));
        return (
          <div className="order-card" key={order.id}>
            <div className="order-card-head">
              <span className={status === "DELIVERED" ? "status-pill delivered" : "status-pill"}>
                {status === "DELIVERED" ? <Check size={12} /> : <span />}
                {statusLabel(status)}
              </span>
              <small>{"Order #"}{order.id} · {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "Recently"}</small>
            </div>
            <div className="order-card-body">
              {firstItem?.image || product?.image ? (
                <img src={firstItem?.image || product?.image} loading="lazy" decoding="async" alt={firstItem?.name || "Order item"} />
              ) : <span className="category-art"><CakeSlice /></span>}
              <div>
                <h3>{firstItem?.name || "Bakery order"}</h3>
                <p>{itemCount} item{itemCount === 1 ? "" : "s"} · {money(order.total)}</p>
                <small>{order.address || "Delivery address saved"} · {order.paymentMethod === "RAZORPAY" ? "Razorpay" : order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod || "Payment"}</small>
              </div>
              {status === "PAYMENT_PENDING" || status === "PAYMENT_VERIFYING" ? (
                <span className="checkout-pending-note">Payment confirmation pending</span>
              ) : status !== "CANCELLED" && <Button className="small" onClick={() => {
                setActiveOrder(order.id);
                go("Track Order");
              }} variant="secondary">Track order <ArrowRight size={14} /></Button>}
              {status === "CANCELLED" && firstItem && product && <Button className="small" onClick={() => addToCart(product, firstItem.qty)} variant="secondary">Reorder <RotateCcw size={14} /></Button>}
            </div>
          </div>
        );
      }) : (
        <div className="order-card">
          <div className="order-card-body">
            <PackageCheck />
            <div><h3>No orders yet</h3><p>Your placed orders will appear here.</p></div>
            <Button className="small" onClick={() => go("Explore")} variant="secondary">Explore treats <ArrowRight size={14} /></Button>
          </div>
        </div>
      )}
    </section>
  );
}export function TrackPage() {
  const { activeOrder, go, placedOrders } = useCustomerAppContext();
  const order = placedOrders.find((item) => item.id === activeOrder || item.orderNumber === activeOrder);
  const status = order?.status || "PLACED";
  const steps = ["PLACED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
  const normalizedStatus = status === "CONFIRMED" ? "PLACED" : status === "READY" ? "PREPARING" : status;
  const currentStep = status === "CANCELLED" ? -1 : steps.indexOf(normalizedStatus);
  const statusLabel = (value) => String(value || "PLACED").replaceAll("_", " ").toLocaleLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow"><span /> ORDER TRACKING</div>
          <h1>Order <em>progress.</em></h1>
          <p>{"Order #"}{order?.orderNumber || activeOrder} · {statusLabel(status)}</p>
        </div>
      </div>
      <div className="tracking-layout">
        <div className="tracking-map">
          <Map size={50} />
          <div className="map-route" />
          <span className="map-pin start"><MapPin /></span>
          <span className="map-pin end"><CakeSlice /></span>
          <div className="map-caption">{status === "CANCELLED" ? "This order was cancelled" : "Your order progress"}</div>
        </div>
        <div className="tracking-panel">
          <span className={status === "DELIVERED" ? "status-pill delivered" : "status-pill"}><span /> {statusLabel(status)}</span>
          <h2>{status === "DELIVERED" ? "Delivered with care" : status === "CANCELLED" ? "Order cancelled" : "We’re preparing your order"}</h2>
          <p>{order?.address || "Your order status will update here."}</p>
          {["Order placed", "Preparing", "Out for delivery", "Delivered"].map((label, index) => (
            <div className={index <= currentStep ? "tracking-event done" : "tracking-event"} key={label}>
              <span>{index <= currentStep ? <Check size={14} /> : <Clock3 size={14} />}</span>{label}
            </div>
          ))}
          <Button className="full" onClick={() => go("Orders")} variant="secondary">Back to orders</Button>
        </div>
      </div>
    </section>
  );
}export function WishlistPage() {
  const { go, products, wishlist } = useCustomerAppContext();
  const items = products.filter((p) => wishlist.includes(p.id));
  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">
            <span /> YOUR LITTLE COLLECTION
          </div>
          <h1>
            Saved with <em>love.</em>
          </h1>
          <p>Your favourites, all together.</p>
        </div>
        <Button onClick={() => go("Explore")} variant="secondary">
          Discover more <ArrowRight size={15} />
        </Button>
      </div>
      {items.length > 0 ? (
        <ProductGrid items={items} />
      ) : (
        <div className="empty-state large">
          <Heart size={36} />
          <h3>Keep the good stuff close</h3>
          <p>Tap the heart on any treat to save it here.</p>
          <Button onClick={() => go("Explore")} variant="primary">
            Explore treats <ArrowRight size={16} />
          </Button>
        </div>
      )}
    </section>
  );
}
export function NotificationsPage() {
  const {
    notifFilter,
    notifFiltered,
    notify,
    setNotifFilter,
    setUnread,
    unread,
  } = useCustomerAppContext();
  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">
            <span /> YOUR BAKEFREE INBOX
          </div>
          <h1>
            Little notes, <em>big joy.</em>
          </h1>
          <p>Order updates, offers and sweet surprises.</p>
        </div>
        <Button
          onClick={() => {
            setUnread([]);
            notify("All notifications marked as read");
          }}
          variant="secondary"
        >
          <CheckCheck size={15} /> Mark all read
        </Button>
      </div>
      <div className="notification-filters">
        {["All", "Orders", "Offers", "Payments", "Account"].map((f) => (
          <button
            key={f}
            className={notifFilter === f ? "chip active" : "chip"}
            onClick={() => setNotifFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="notification-list">
        {notifFiltered.map((n) => {
          const Icon = n.icon;
          return (
            <article
              key={n.id}
              className={
                unread.includes(n.id)
                  ? "notification-card unread"
                  : "notification-card"
              }
            >
              <span className="notification-icon">
                <Icon size={19} />
              </span>
              <div className="notification-copy">
                <b>{n.title}</b>
                <p>{n.body}</p>
                <small>
                  {n.time} · {n.type}
                </small>
              </div>
              {unread.includes(n.id) && <span className="unread-dot" />}
              <IconButton
                onClick={() =>
                  setUnread((old) => old.filter((x) => x !== n.id))
                }
                title="Mark as read"
                label="Mark as read"
              >
                <Check size={16} />
              </IconButton>
            </article>
          );
        })}
        {notifFiltered.length === 0 && (
          <div className="empty-state">
            <Bell />
            <h3>Nothing here just yet</h3>
            <p>New updates will appear here.</p>
          </div>
        )}
      </div>
    </section>
  );
}
export function AccountPage() {
  const {
    accountEmail,
    currentUser,
    go,
    page,
    profileName,
    signOut,
    unread,
    wishlist,
    notify,
    updateCurrentUser,
    setDrawer,
  } = useCustomerAppContext();
  const [phoneInput, setPhoneInput] = useState(currentUser?.phoneNumber || "");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  useEffect(() => setPhoneInput(currentUser?.phoneNumber || ""), [currentUser?.phoneNumber]);

  async function sendPhoneCode() {
    setPhoneBusy(true);
    try {
      const result = await requestPhoneVerification(phoneInput.trim());
      setPhoneOtpSent(true);
      notify(result.message || "Verification code sent.");
    } catch (error) {
      notify(error.message || "Could not send a verification code.");
    } finally { setPhoneBusy(false); }
  }

  async function saveVerifiedPhone() {
    setPhoneBusy(true);
    try {
      const user = await confirmPhoneVerification(phoneInput.trim(), phoneOtp.trim());
      updateCurrentUser(user);
      setPhoneOtpSent(false);
      setPhoneOtp("");
      notify("Phone number verified. Phone sign-in is now available when SMS is enabled.");
    } catch (error) {
      notify(error.message || "Could not verify this phone number.");
    } finally { setPhoneBusy(false); }
  }

  const isRewardsView = page === "Rewards";

  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">
            <span /> {isRewardsView ? "BAKECLUB LOYALTY" : "YOUR BAKEFREE SPACE"}
          </div>
          <h1>
            {isRewardsView ? <>Sweet <em>Rewards.</em></> : <>Made for <em>you.</em></>}
          </h1>
          <p>{isRewardsView ? "Earn points with every bite and redeem delightful treats." : "Your profile, preferences and sweet little perks."}</p>
        </div>
      </div>
      <div className="account-layout">
        <aside className="account-sidebar">
          <div className="account-profile">
            <CustomerAvatar name={currentUser?.name} profilePicture={currentUser?.profilePicture} />
            <div>
              <h3>
                {profileName}{" "}
                {currentUser && (
                  <span className="verified">
                    <Check size={11} />
                  </span>
                )}
              </h3>
              <small>{accountEmail}</small>
            </div>
          </div>
          {[
            ["Overview", UserRound, "Account"],
            ["My orders", PackageCheck, "Orders"],
            ["Wishlist", Heart, "Wishlist"],
            ["Notifications", Bell, "Notifications"],
            ["Preferences", Settings, "Preferences"],
            ["Rewards", Gift, "Rewards"],
            ["Help & support", CircleHelp, "Support"],
          ].map(([label, Icon, target]) => (
            <button
              key={label}
              className={page === target ? "account-nav active" : "account-nav"}
              onClick={() => go(target)}
            >
              <Icon size={16} />
              {label}
              <ChevronRight size={14} />
            </button>
          ))}
          {currentUser ? (
            <button
              className="account-nav logout"
              onClick={signOut}
            >
              <LogOut size={16} />
              Sign out
            </button>
          ) : (
            <button
              className="account-nav"
              onClick={() => redirectToRoleBasedSignIn("/sign-in", "")}
            >
              <UserRound size={16} />
              Sign in / Register
            </button>
          )}
        </aside>
        <div className="account-content">
          {!currentUser && (
            <div className="guest-auth-prompt-card">
              <div className="guest-auth-prompt-content">
                <h3>Welcome to BakeFree!</h3>
                <p>Sign in or create an account to sync your saved wishlist treats, track live baking updates, and unlock member rewards.</p>
              </div>
              <Button variant="primary" onClick={() => redirectToRoleBasedSignIn("/sign-in", "")}>
                Sign in or Register <ArrowRight size={15} />
              </Button>
            </div>
          )}

          {isRewardsView ? (
            <>
              <div className="rewards-overview-card">
                <div className="rewards-header-row">
                  <div>
                    <span className="rewards-tier-badge">
                      <Sparkles size={13} /> BakeClub Silver Tier
                    </span>
                    <h2 style={{ margin: "12px 0 4px", fontSize: "22px" }}>Your BakePoints</h2>
                    <p style={{ margin: 0, color: "var(--muted)", fontSize: "13px" }}>Points automatically accumulate on completed orders.</p>
                  </div>
                  <div className="rewards-points-display">
                    <b>2,450</b>
                    <span>PTS AVAILABLE</span>
                  </div>
                </div>
                <div style={{ padding: "14px", borderRadius: "12px", background: "var(--panel2)", fontSize: "13px", color: "var(--muted)", lineHeight: 1.5 }}>
                  🎉 <strong>Tier Perk:</strong> You are 550 points away from <strong>Gold Tier</strong>, unlocking free delivery on all orders and complimentary birthday cakes!
                </div>
              </div>

              <div className="settings-panel">
                <h3>Available Reward Vouchers</h3>
                <p>Redeem your points for instant discount coupons applicable at checkout.</p>
                <div className="vouchers-grid">
                  {[
                    { id: "v1", code: "BAKE100", title: "₹100 Off Any Cake", cost: "1,000 pts", desc: "Applicable on all celebration and gourmet cakes above ₹599" },
                    { id: "v2", code: "SWEETTRUFFLE", title: "Free Dutch Truffle Slice", cost: "1,500 pts", desc: "Add one delicious truffle slice to any cart above ₹399" },
                    { id: "v3", code: "FESTIVE250", title: "₹250 Festive Feast Voucher", cost: "2,200 pts", desc: "Flat discount on party packs and orders above ₹1,199" },
                  ].map((v) => (
                    <div key={v.id} className="voucher-card">
                      <div>
                        <div className="voucher-card-title">
                          <Gift size={16} /> {v.title}
                        </div>
                        <p className="voucher-card-desc">{v.desc}</p>
                      </div>
                      <div className="voucher-card-footer">
                        <span className="voucher-code-badge">{v.code}</span>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            navigator?.clipboard?.writeText(v.code);
                            notify(`Coupon code "${v.code}" copied! Use at checkout.`);
                          }}
                        >
                          Redeem ({v.cost})
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="settings-panel">
                <h3>How BakePoints Work</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginTop: "12px" }}>
                  <div style={{ padding: "14px", borderRadius: "12px", background: "var(--panel2)" }}>
                    <b style={{ display: "block", marginBottom: "4px" }}>🎂 10 Pts per ₹100</b>
                    <small style={{ color: "var(--muted)" }}>Earn points automatically whenever you order any bakery treat.</small>
                  </div>
                  <div style={{ padding: "14px", borderRadius: "12px", background: "var(--panel2)" }}>
                    <b style={{ display: "block", marginBottom: "4px" }}>🎁 +100 Birthday Bonus</b>
                    <small style={{ color: "var(--muted)" }}>Celebrate your special day with exclusive birthday reward points.</small>
                  </div>
                  <div style={{ padding: "14px", borderRadius: "12px", background: "var(--panel2)" }}>
                    <b style={{ display: "block", marginBottom: "4px" }}>⭐ +50 Review Delight</b>
                    <small style={{ color: "var(--muted)" }}>Share your cake tasting photos and reviews to earn bonus points.</small>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="account-welcome glass-card">
                <div>
                  <div className="eyebrow">
                    <span /> YOUR PERSONAL DASHBOARD
                  </div>
                  <h2>
                    Hi, {profileName}. <em>Good to see you.</em>
                  </h2>
                  <p>Every occasion deserves something delicious.</p>
                </div>
                <div className="rewards-orb">
                  <Gift size={23} />
                  <b>2,450</b>
                  <small>points</small>
                </div>
              </div>
              <div className="account-quick-grid">
                <button className="quick-account-card" onClick={() => go("Orders")}>
                  <PackageCheck />
                  <b>My orders</b>
                  <small>Track your treats</small>
                  <ArrowUpRight />
                </button>
                <button
                  className="quick-account-card"
                  onClick={() => go("Wishlist")}
                >
                  <Heart />
                  <b>Wishlist</b>
                  <small>{wishlist.length} saved treats</small>
                  <ArrowUpRight />
                </button>
                <button
                  className="quick-account-card"
                  onClick={() => go("Rewards")}
                >
                  <Gift />
                  <b>Rewards</b>
                  <small>2,450 points available</small>
                  <ArrowUpRight />
                </button>
              </div>
          <div className="settings-panel">
            <h3>Profile details</h3>
            <label className="form-label">
              Display name
              <input
                className="text-input"
                value={profileName}
                readOnly
              />
            </label>
            <label className="form-label">
              Email address
              <input
                className="text-input"
                value={accountEmail}
                readOnly
              />
            </label>
            <p>
              {currentUser?.googleId
                ? "Your profile details are synced from your Google account."
                : "Your profile details are provided by your signed-in account."}
            </p>
          </div>
          <div className="settings-panel">
            <h3>Phone number & sign-in</h3>
            <p>Verify a mobile number to use phone OTP sign-in and receive delivery codes by SMS when the store enables SMS.</p>
            <label className="form-label">
              Indian mobile number
              <input className="text-input" type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 0000000000" value={phoneInput} onChange={(event) => { setPhoneInput(event.target.value); setPhoneOtpSent(false); }} disabled={!currentUser?.smsOtpEnabled || phoneBusy} />
            </label>
            {currentUser?.phoneVerified && phoneInput === currentUser.phoneNumber ? <p className="phone-verified-note">✓ Verified for this account</p> : null}
            {phoneOtpSent ? <label className="form-label">6-digit verification code<input className="text-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={phoneOtp} onChange={(event) => setPhoneOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} disabled={phoneBusy} /></label> : null}
            {!currentUser?.smsOtpEnabled ? <p>SMS is currently disabled. The phone field will become available after AWS SNS SMS is configured.</p> : null}
            {phoneOtpSent ? <Button variant="primary" onClick={saveVerifiedPhone} disabled={phoneBusy || phoneOtp.length !== 6}>{phoneBusy ? "Verifying…" : "Verify phone number"}</Button> : <Button variant="secondary" onClick={sendPhoneCode} disabled={!currentUser?.smsOtpEnabled || !phoneInput.trim() || phoneBusy}>{phoneBusy ? "Sending…" : currentUser?.phoneVerified ? "Verify another number" : "Send verification code"}</Button>}
          </div>
        </>
      )}
    </div>
  </div>
</section>
  );
}
export function PreferencesPage() {
  const {
    fontSize,
    go,
    notify,
    prefs,
    setFontSize,
    setPrefs,
    setTheme,
    theme,
  } = useCustomerAppContext();
  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">
            <span /> MAKE IT YOURS
          </div>
          <h1>
            Your kind of <em>comfort.</em>
          </h1>
          <p>Personalise BakeFree to feel just right.</p>
        </div>
      </div>
      <div className="preferences-layout">
        <div className="settings-panel">
          <h2>
            <Moon /> Appearance
          </h2>
          <p>Choose how BakeFree looks on your device.</p>
          <div className="theme-options">
            <button
              type="button"
              className={
                theme === "dark" ? "theme-option selected" : "theme-option"
              }
              aria-pressed={theme === "dark"}
              onClick={() => setTheme("dark")}
            >
              <span className="theme-preview dark-preview">
                <Moon />
              </span>
              <b>Midnight</b>
              <small>Deep purple glow</small>
            </button>
            <button
              type="button"
              className={
                theme === "light" ? "theme-option selected" : "theme-option"
              }
              aria-pressed={theme === "light"}
              onClick={() => setTheme("light")}
            >
              <span className="theme-preview light-preview">
                <Sun />
              </span>
              <b>Light</b>
              <small>Soft lavender surfaces</small>
            </button>
          </div>
          <label className="form-label">
            Text size
            <select
              className="text-input"
              value={fontSize}
              onChange={(e) => setFontSize(e.target.value)}
            >
              <option value="compact">Compact</option>
              <option value="comfortable">Comfortable</option>
              <option value="large">Large</option>
            </select>
          </label>
        </div>
        <div className="settings-panel">
          <h2>
            <Bell /> Notifications
          </h2>
          <p>Choose which in-app updates appear in your BakeFree inbox.</p>
          {[
            [
              "orders",
              "Order updates",
              "Order accepted, prepared and delivery status",
            ],
            [
              "offers",
              "Offers and recommendations",
              "New flavours, deals and personal picks",
            ],
            [
              "account",
              "Account and security",
              "Important account and sign-in updates",
            ],
          ].map(([k, t, d]) => (
            <label className="preference-row" key={k}>
              <span>
                <b>{t}</b>
                <small>{d}</small>
              </span>
              <input
                type="checkbox"
                className="preference-switch"
                role="switch"
                checked={prefs[k]}
                onChange={(e) =>
                  setPrefs({
                    ...prefs,
                    [k]: e.target.checked,
                  })
                }
              />
            </label>
          ))}
        </div>
        <div className="settings-panel">
          <h2>
            <Sparkles /> Experience
          </h2>
          <p>Keep motion comfortable while you browse.</p>
          <label className="preference-row">
            <span>
              <b>Reduce interface motion</b>
              <small>Use calmer page, product and wishlist transitions.</small>
            </span>
            <input
              type="checkbox"
              className="preference-switch"
              role="switch"
              checked={Boolean(prefs.reducedMotion)}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  reducedMotion: e.target.checked,
                })
              }
            />
          </label>
          <Button
            onClick={() => {
              notify("Your preferences have been saved on this device.");
            }}
            variant="primary"
          >
            Save preferences <Check size={15} />
          </Button>
        </div>
      </div>
    </section>
  );
}
export function OffersPage() {
  const {
    filteredCategory,
    go,
    notify,
    products,
    setCoupon,
    setCouponApplied,
  } = useCustomerAppContext();
  return (
    <section className="page-section">
      <div className="page-banner offer-banner">
        <div>
          <div className="eyebrow">
            <span /> LITTLE EXTRAS, JUST BECAUSE
          </div>
          <h1>
            A little more <em>to love.</em>
          </h1>
          <p>Explore our demo offers and find your next favourite.</p>
          <Button onClick={() => go("Explore")} variant="primary">
            Shop the menu <ArrowRight size={16} />
          </Button>
        </div>
        <div className="banner-art">
          <img
            src={products[3].image}
            loading="lazy"
            decoding="async"
            alt="Featured bakery treat"
          />
          <div className="discount-stamp">
            20%<small>OFF</small>
          </div>
        </div>
      </div>
      <div className="offer-cards">
        <article className="offer-card">
          <BadgePercent />
          <span className="offer-label">ALL CUSTOMERS</span>
          <h3>Sweeten the moment</h3>
          <p>Enjoy 20% off your demo basket.</p>
          <div className="coupon-code">
            <b>BAKE20</b>
            <button
              onClick={() => {
                navigator.clipboard?.writeText("BAKE20");
                notify("BAKE20 copied");
              }}
            >
              Copy code
            </button>
          </div>
          <Button
            className="full"
            onClick={() => {
              setCoupon("BAKE20");
              setCouponApplied(true);
              go("Cart");
            }}
            variant="primary"
          >
            Use offer <ArrowRight size={15} />
          </Button>
        </article>
        <article className="offer-card">
          <Gift />
          <span className="offer-label">DESSERT BOXES</span>
          <h3>Good things come in boxes</h3>
          <p>Make sharing a little sweeter with a curated dessert box.</p>
          <Button
            className="full"
            onClick={() => filteredCategory("Dessert Boxes")}
            variant="secondary"
          >
            Explore dessert boxes <ArrowRight size={15} />
          </Button>
        </article>
        <article className="offer-card">
          <PartyPopper />
          <span className="offer-label">CELEBRATIONS</span>
          <h3>Your day, your cake</h3>
          <p>Start designing a cake made for your special moment.</p>
          <Button
            className="full"
            onClick={() => go("Custom Cake")}
            variant="secondary"
          >
            Create a custom cake <ArrowRight size={15} />
          </Button>
        </article>
      </div>
    </section>
  );
}
export function CustomCakePage() {
  const { addToCart, customMessage, go, products, setCustomMessage } =
    useCustomerAppContext();
  const [size, setSize] = useState("1kg"),
    [occasion, setOccasion] = useState("Birthday"),
    [cakeFlavour, setCakeFlavour] = useState("Chocolate"),
    [frosting, setFrosting] = useState("Midnight ganache");
  const price = size === "500g" ? 899 : size === "1kg" ? 1399 : 2199;
  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">
            <span /> YOUR IDEA, OUR ICING
          </div>
          <h1>
            Dream it. We’ll <em>bake it.</em>
          </h1>
          <p>
            Start with a few details. This is a frontend customisation demo.
          </p>
        </div>
      </div>
      <div className="custom-layout">
        <div className="custom-preview">
          <img src={products[0].image} loading="lazy" decoding="async" />
          <div className="custom-preview-caption">
            <Sparkles />
            <span>
              Your cake, your moment
              <small>Preview image · final design may vary</small>
            </span>
          </div>
          <div className="cake-message-preview">
            {customMessage || "Make a little wish..."}
          </div>
        </div>
        <div className="custom-form settings-panel">
          <div className="step-indicator">
            <span className="active">1</span>
            <i />
            <span className="active">2</span>
            <i />
            <span>3</span>
            <i />
            <span>4</span>
          </div>
          <label className="form-label">
            Occasion
            <select
              className="text-input"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
            >
              {[
                "Birthday",
                "Anniversary",
                "Wedding",
                "Graduation",
                "Just because",
              ].map((x) => (
                <option>{x}</option>
              ))}
            </select>
          </label>
          <label className="form-label">
            Cake type
            <select
              className="text-input"
              value={cakeFlavour}
              onChange={(e) => setCakeFlavour(e.target.value)}
            >
              {[
                "Chocolate",
                "Red Velvet",
                "Vanilla",
                "Black Forest",
                "Butterscotch",
              ].map((x) => (
                <option>{x}</option>
              ))}
            </select>
          </label>
          <label className="form-label">
            Size
            <div className="option-row">
              {["500g", "1kg", "2kg"].map((x) => (
                <button
                  type="button"
                  className={
                    size === x ? "option-card selected" : "option-card"
                  }
                  onClick={() => setSize(x)}
                >
                  <b>{x}</b>
                  <small>
                    {money(x === "500g" ? 899 : x === "1kg" ? 1399 : 2199)}
                  </small>
                </button>
              ))}
            </div>
          </label>
          <label className="form-label">
            Finish
            <select
              className="text-input"
              value={frosting}
              onChange={(e) => setFrosting(e.target.value)}
            >
              {[
                "Midnight ganache",
                "Vanilla cream",
                "Berry blush",
                "Pistachio silk",
              ].map((x) => (
                <option>{x}</option>
              ))}
            </select>
          </label>
          <label className="form-label">
            Message on cake
            <input
              className="text-input"
              value={customMessage}
              maxLength="45"
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Happy Birthday!"
            />
          </label>
          <div className="summary-line total">
            <span>Estimated price</span>
            <strong>{money(price)}</strong>
          </div>
          <Button
            className="full"
            onClick={() => {
              addToCart(
                {
                  ...products[0],
                  name: `Custom ${cakeFlavour} Cake (${occasion})`,
                  price,
                  desc: `${size}, ${frosting}`,
                  tag: "Custom order",
                },
                1,
                {
                  weight: size,
                  flavour: cakeFlavour,
                  message: customMessage,
                },
              );
              go("Cart");
            }}
            variant="primary"
          >
            Add custom cake <ArrowRight size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}
export function SupportPage() {
  const { notify, currentUser, profileName, accountEmail } = useCustomerAppContext();
  const [activeTopic, setActiveTopic] = useState("all");
  const [expandedFaq, setExpandedFaq] = useState(0);
  const [ticketName, setTicketName] = useState(currentUser?.name || "");
  const [ticketEmail, setTicketEmail] = useState(currentUser?.email || "");
  const [ticketSubject, setTicketSubject] = useState("Order Issue");
  const [ticketMessage, setTicketMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (currentUser) {
      if (currentUser.name) setTicketName(currentUser.name);
      if (currentUser.email) setTicketEmail(currentUser.email);
    }
  }, [currentUser]);

  const faqs = [
    {
      id: 0,
      topic: "orders",
      q: "How can I track my BakeFree order in real-time?",
      a: "Once you place an order, you can track it live by heading to the 'Track Order' page from the top navigation or from 'My orders' in your account. You'll see real-time status updates as your cake is being baked, decorated, packed, and out for delivery."
    },
    {
      id: 1,
      topic: "delivery",
      q: "What are your delivery hours and serviceable locations?",
      a: "We deliver every day between 9:00 AM and 11:30 PM. We currently serve Bangalore, Mumbai, Delhi NCR, Pune, and Hyderabad with express temperature-controlled vehicles. You can check city availability using the 'Deliver to' pill in the header."
    },
    {
      id: 2,
      topic: "custom",
      q: "Can I customize the cake design, flavor, or message?",
      a: "Absolutely! Use our 'Custom Cakes' studio in the top navigation. You can select cake size, sponge flavor, frosting style, write a personalized plaque message, and submit your dream design for special occasions."
    },
    {
      id: 3,
      topic: "payments",
      q: "What payment methods are supported and what is your refund policy?",
      a: "We accept all major UPI apps (Google Pay, PhonePe, Paytm), Credit & Debit cards, Net Banking, and Cash on Delivery. If you need to cancel an order before baking begins, a 100% refund is initiated immediately to your original payment method."
    },
    {
      id: 4,
      topic: "quality",
      q: "Are all BakeFree cakes 100% eggless / vegetarian friendly?",
      a: "We offer an extensive selection of 100% eggless treats baked in separate sanitized zones. Look for the green vegetarian leaf icon on each product card to easily identify eggless offerings."
    },
  ];

  const filteredFaqs = activeTopic === "all" ? faqs : faqs.filter(f => f.topic === activeTopic);

  function handleTicketSubmit(e) {
    e.preventDefault();
    if (!ticketMessage.trim()) {
      notify("Please enter your message or question.");
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
      notify("Thank you! Your support ticket has been received. Our team will contact you shortly.");
      setTicketMessage("");
    }, 700);
  }

  return (
    <section className="page-section">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">
            <span /> HERE FOR YOU
          </div>
          <h1>
            A little <em>help.</em>
          </h1>
          <p>We're here to make your BakeFree celebration seamless and sweet.</p>
        </div>
      </div>

      <div className="support-topics-row">
        {[
          ["all", "All FAQs", CircleHelp],
          ["orders", "Orders & Tracking", PackageCheck],
          ["delivery", "Delivery Areas", Truck],
          ["custom", "Custom Cakes", Sparkles],
          ["payments", "Payments & Refunds", CreditCard],
          ["quality", "Quality & Eggless", Leaf],
        ].map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            className={activeTopic === key ? "support-topic-pill active" : "support-topic-pill"}
            onClick={() => setActiveTopic(key)}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      <div className="support-faq-list">
        {filteredFaqs.map((faq) => {
          const isOpen = expandedFaq === faq.id;
          return (
            <div key={faq.id} className="faq-accordion-item">
              <button
                type="button"
                className="faq-question-btn"
                onClick={() => setExpandedFaq(isOpen ? null : faq.id)}
                aria-expanded={isOpen}
              >
                <span>{faq.q}</span>
                <ChevronDown
                  size={18}
                  style={{
                    transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 0.2s ease",
                  }}
                />
              </button>
              {isOpen && (
                <div className="faq-answer">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="support-contact-section">
        <div className="support-contact-panel">
          <h3>Send Us a Message</h3>
          <p>Have a question about an order, custom cake design, or dietary preferences? Reach out to our bakers.</p>
          <form onSubmit={handleTicketSubmit} className="auth-drawer-form">
            <label className="form-label">
              Your Name
              <input
                className="text-input"
                type="text"
                required
                value={ticketName}
                onChange={(e) => setTicketName(e.target.value)}
                placeholder="e.g. Ananya Patel"
                disabled={submitting}
              />
            </label>
            <label className="form-label">
              Email Address
              <input
                className="text-input"
                type="email"
                required
                value={ticketEmail}
                onChange={(e) => setTicketEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={submitting}
              />
            </label>
            <label className="form-label">
              Subject
              <select
                className="text-input"
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                disabled={submitting}
              >
                <option value="Order Issue">Order Issue or Tracking</option>
                <option value="Delivery Delay">Delivery Delay / Query</option>
                <option value="Custom Cake Inquiry">Custom Cake Inquiry</option>
                <option value="Payment or Refund">Payment or Refund</option>
                <option value="General Feedback">Feedback or Compliment</option>
              </select>
            </label>
            <label className="form-label">
              Your Message
              <textarea
                className="text-input"
                rows={4}
                required
                placeholder="Tell us what you need help with…"
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                disabled={submitting}
              />
            </label>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Sending message…" : "Send Message"} <ArrowRight size={15} />
            </Button>
            {submitted && (
              <p style={{ color: "#74d99f", fontSize: "12px", margin: "4px 0 0" }}>
                ✓ Your inquiry has been sent to our customer care team.
              </p>
            )}
          </form>
        </div>

        <div className="support-contact-panel">
          <h3>Direct Channels</h3>
          <p>Need urgent assistance with an active order? Connect directly with us.</p>
          <div className="support-direct-list">
            <div className="support-direct-item">
              <span>
                <Phone size={18} />
              </span>
              <div>
                <strong>Phone Support</strong>
                <div>
                  <a href="tel:0000000000" style={{ color: "var(--muted)", fontSize: "13px", textDecoration: "none" }}>0000000000</a>
                </div>
              </div>
            </div>
            <div className="support-direct-item">
              <span>
                <Mail size={18} />
              </span>
              <div>
                <strong>Email Support</strong>
                <div>
                  <a href="mailto:support@example.invalid" style={{ color: "var(--muted)", fontSize: "13px", textDecoration: "none" }}>support@example.invalid</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
export function CustomerRoutes() {
  const { page } = useCustomerAppContext();
  switch (page) {
    case "Home":
      return <HomePage />;
    case "Explore":
      return <ExplorePage />;
    case "Product":
      return <ProductPage />;
    case "Cart":
      return <CartPage />;
    case "Checkout":
      return <CheckoutPage />;
    case "Orders":
      return <OrdersPage />;
    case "Track Order":
      return <TrackPage />;
    case "Wishlist":
      return <WishlistPage />;
    case "Notifications":
      return <NotificationsPage />;
    case "Account":
    case "Rewards":
      return <AccountPage />;
    case "Preferences":
      return <PreferencesPage />;
    case "Offers":
      return <OffersPage />;
    case "Custom Cake":
      return <CustomCakePage />;
    case "Support":
      return <SupportPage />;
    default:
      return <HomePage />;
  }
}
