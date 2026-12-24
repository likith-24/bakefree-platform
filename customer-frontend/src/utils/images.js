export // Responsive variants for Unsplash assets; S3 URLs stay unchanged unless the backend
// already provides width-specific variants. Keep image URLs stable between renders.
// Warm the browser image cache when a product card is approached.
// URLs are kept exactly as returned by the API, including stable S3 presigned URLs.
const warmedImageUrls = new Set();
export function warmImage(src) {
  if (!src || warmedImageUrls.has(src)) return;
  // Keep this cache bounded without clearing every entry at once.
  if (warmedImageUrls.size >= 300) {
    const oldest = warmedImageUrls.values().next().value;
    if (oldest) warmedImageUrls.delete(oldest);
  }
  warmedImageUrls.add(src);
  const image = new Image();
  image.decoding = "async";
  image.src = src;
}
export function responsiveImageProps(
  src,
  sizes = "(max-width: 650px) 48vw, (max-width: 900px) 48vw, (max-width: 1200px) 31vw, 23vw",
) {
  if (!src || !src.includes("images.unsplash.com/"))
    return {
      src,
      sizes,
    };
  const makeUrl = (width) => {
    try {
      const url = new URL(src);
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "crop");
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", "92");
      return url.toString();
    } catch {
      return src;
    }
  };
  return {
    src: makeUrl(640),
    srcSet: [320, 480, 640, 960]
      .map((width) => `${makeUrl(width)} ${width}w`)
      .join(", "),
    sizes,
  };
}
