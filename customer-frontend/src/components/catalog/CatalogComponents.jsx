import { Button } from "../ui/Button.jsx";
import React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CakeSlice,
  Heart,
  ArrowRight,
  ArrowUpRight,
  Star,
  Clock3,
  Sparkles,
  ShoppingBag,
} from "lucide-react";
import { useCustomerAppContext } from "../../app/CustomerAppContext.jsx";
import { cats, demoProducts, money } from "../../data/catalog.js";
import { responsiveImageProps, warmImage } from "../../utils/images.js";
export const ProductCard = React.memo(function ProductCard({
  p,
  index = 0,
  priority = false,
  isWishlisted,
  reducedMotion = false,
  onToggleWish,
  onOpenProduct,
  onAddToCart,
}) {
  const imageSource = p.image || demoProducts[0].image;
  const imageRef = React.useRef(null);
  const [loadedImageSource, setLoadedImageSource] = React.useState("");
  const [failedImageSource, setFailedImageSource] = React.useState("");
  const imageLoaded = loadedImageSource === imageSource;
  const imageFailed = failedImageSource === imageSource;
  const showImagePlaceholder = !imageLoaded || imageFailed;

  React.useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth > 0) {
      setLoadedImageSource(imageSource);
    }
  }, [imageSource]);

  return (
    <motion.article
      className="product-card"
      initial={false}
      exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8, scale: 0.97 }}
      layout={!reducedMotion}
      transition={
        reducedMotion
          ? { duration: 0 }
          : {
              layout: { type: "spring", stiffness: 360, damping: 34 },
              opacity: { duration: 0.16 },
              scale: { duration: 0.16 },
              y: { duration: 0.16 },
            }
      }
    >
      <div
        className={
          showImagePlaceholder ? "product-photo is-loading" : "product-photo"
        }
        role="button"
        tabIndex={0}
        onPointerEnter={() => warmImage(p.image || demoProducts[0].image)}
        onFocus={() => warmImage(p.image || demoProducts[0].image)}
        onClick={() => onOpenProduct(p)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenProduct(p);
          }
        }}
      >
        <img
          key={imageSource}
          ref={imageRef}
          {...responsiveImageProps(imageSource)}
          className={imageLoaded && !imageFailed ? "is-loaded" : "is-loading"}
          alt={p.name}
          width="640"
          height="480"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          draggable={false}
          onLoad={() => {
            setFailedImageSource("");
            setLoadedImageSource(imageSource);
          }}
          onError={(e) => {
            const image = e.currentTarget;
            if (image.dataset.fallbackAttempted === "true") {
              setFailedImageSource(imageSource);
              setLoadedImageSource(imageSource);
              return;
            }
            image.dataset.fallbackAttempted = "true";
            image.removeAttribute("srcset");
            image.src = demoProducts[0].image;
          }}
        />
        {showImagePlaceholder && (
          <span
            className={
              imageFailed
                ? "cloud-image-placeholder is-error"
                : "cloud-image-placeholder"
            }
            aria-hidden="true"
          >
            <span className="cloud-image-placeholder-mark">
              <CakeSlice size={21} strokeWidth={1.7} />
            </span>
          </span>
        )}
        <span className="product-tag">{p.tag}</span>
        <span className="photo-shade" />
        <button
          type="button"
          className={isWishlisted ? "wish-btn saved" : "wish-btn"}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWish(p.id);
          }}
          aria-label={isWishlisted ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
          aria-pressed={isWishlisted}
        >
          <Heart size={17} fill={isWishlisted ? "currentColor" : "none"} />
        </button>
        <span className="quick-view">
          Quick view <ArrowUpRight size={14} />
        </span>
      </div>
      <div className="product-info">
        <div className="product-meta">
          <span className="rating">
            <Star size={12} fill="currentColor" />
            {p.rating}
          </span>
          <span>
            <Clock3 size={12} />
            {p.time}
          </span>
        </div>
        <button className="product-title" onClick={() => onOpenProduct(p)}>
          {p.name}
        </button>
        <p className="product-desc">{p.desc}</p>
        <div className="product-buy">
          <strong>{money(p.price)}</strong>
          <button
            type="button"
            className="add-btn"
            onClick={() => onAddToCart(p)}
            aria-label={`Add ${p.name} to cart`}
            title={`Add ${p.name} to cart`}
          >
            <ShoppingBag size={17} strokeWidth={2} />
            <span className="add-btn-plus" aria-hidden="true">+</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
});
export function CategoryTiles() {
  const { category, filteredCategory, products } = useCustomerAppContext();

  const renderCategory = (c, isClone) => {
    const categoryImage =
      products.find((product) => product.category === c.name)?.image ||
      demoProducts.find((product) => product.category === c.name)?.image;

    return (
    <button
      type="button"
      className={category === c.name ? "category-tile selected" : "category-tile"}
      key={`${isClone ? "clone-" : ""}${c.name}`}
      onClick={isClone ? undefined : () => filteredCategory(c.name)}
      tabIndex={isClone ? -1 : 0}
    >
      <span className="category-art">
        {categoryImage ? (
          <img src={categoryImage} loading="lazy" decoding="async" alt="" />
        ) : <Sparkles />}
      </span>
      <span>{c.name}</span>
      {category === c.name && <span className="category-beam" />}
    </button>
    );
  };

  return (
    <div className="category-row" role="region" aria-label="Browse treat categories">
      <div className="category-marquee-track">
        {[true, false].map((isClone) => (
          <div
            className={`category-marquee-group${isClone ? " is-clone" : ""}`}
            key={isClone ? "category-clone" : "category-original"}
            aria-hidden={isClone ? "true" : undefined}
          >
            {cats.map((c) => renderCategory(c, isClone))}
          </div>
        ))}
      </div>
    </div>
  );
}
export function ProductGrid({ items, priority = false }) {
  const {
    addToCart,
    filtered,
    prefs,
    routeToProduct,
    setCategory,
    setMaxPrice,
    setSearch,
    toggleWish,
    wishlist,
  } = useCustomerAppContext();
  const visibleItems = items ?? filtered;
  if (!visibleItems.length) {
    return (
      <div className="empty-state">
        <CakeSlice size={30} />
        <h3>No treats found</h3>
        <p>Try a different search or reset your filters.</p>
        <Button
          onClick={() => {
            setSearch("");
            setCategory("All");
            setMaxPrice(2000);
          }}
          variant="primary"
        >
          Show all treats
        </Button>
      </div>
    );
  }
  return (
    <div className="product-grid">
      <AnimatePresence initial={false}>
        {visibleItems.map((p, i) => (
          <ProductCard
            key={p.id}
            p={p}
            index={i}
            priority={priority && i < 2}
            isWishlisted={wishlist.includes(p.id)}
            reducedMotion={Boolean(prefs.reducedMotion)}
            onToggleWish={toggleWish}
            onOpenProduct={routeToProduct}
            onAddToCart={addToCart}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
export function SectionTitle({ eyebrow, title, action, click }) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">
          <span />
          {eyebrow}
        </div>
        <h2>{title}</h2>
      </div>
      {action && (
        <button className="text-action" onClick={click}>
          {action}
          <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}
