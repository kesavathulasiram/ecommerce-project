export const MAX_IMAGES = 8;
const URL_RE = /^https?:\/\/\S+$/;

/** The images to show for a product: the gallery when it has one, otherwise the single legacy image. */
export const galleryOf = (product) => {
  if (!product) return [];
  const list = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  if (list.length > 0) return list;
  return product.image ? [product.image] : [];
};

/** Returns an error message for a gallery being edited, or "" when it is valid. */
export const validateGallery = (images) => {
  if (images.length > MAX_IMAGES) return `A product can have at most ${MAX_IMAGES} images`;
  const bad = images.find((u) => !URL_RE.test(String(u).trim()));
  if (bad !== undefined) return "Every image must be a link starting with http:// or https://";
  return "";
};

/** Adds a URL (trimmed, no duplicates). Returns { images, error }. */
export const addImage = (images, url) => {
  const clean = String(url || "").trim();
  if (!clean) return { images, error: "Paste an image link first" };
  if (!URL_RE.test(clean)) return { images, error: "The link must start with http:// or https://" };
  if (images.includes(clean)) return { images, error: "That image is already in the list" };
  if (images.length >= MAX_IMAGES) return { images, error: `At most ${MAX_IMAGES} images` };
  return { images: [...images, clean], error: "" };
};

export const removeImage = (images, index) => images.filter((_, i) => i !== index);

/** Moves image `from` to position `to`. Position 0 is the primary image. */
export const moveImage = (images, from, to) => {
  if (from === to || from < 0 || to < 0 || from >= images.length || to >= images.length) return images;
  const next = [...images];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/* ------------------------------------------------------------------ uploads (Cloudinary, via the backend) */

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const DEFAULT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const formatBytes = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** Checks a chosen file before anything is sent. Returns an error message, or "" when the file is fine. The server checks again. */
export const validateImageFile = (file, maxBytes = DEFAULT_MAX_IMAGE_BYTES, accepted = ACCEPTED_IMAGE_TYPES) => {
  if (!file) return "No file chosen";
  if (!accepted.includes(file.type)) return "Only JPG, PNG or WebP images are allowed";
  if (!file.size) return "The file is empty";
  if (file.size > maxBytes) return `Too large (${formatBytes(file.size)}). The limit is ${formatBytes(maxBytes)}`;
  return "";
};

/**
 * The editor works with items { url, publicId, fresh }.
 *  - publicId is set for images uploaded to Cloudinary (null for plain links),
 *  - fresh means "uploaded in this editing session and not saved on the product yet".
 */
export const itemsFromProduct = (product) => {
  const assets = new Map((product?.imageAssets || []).map((a) => [a.url, a.publicId]));
  return galleryOf(product).map((url) => ({ url, publicId: assets.get(url) || null, fresh: false }));
};

export const itemFromLink = (url) => ({ url, publicId: null, fresh: false });

/** What the backend expects when a product is saved. The first image is the main image. */
export const payloadFromItems = (items) => ({
  image: items[0]?.url || "",
  images: items.map((i) => i.url),
  uploadedImages: items.filter((i) => i.publicId).map((i) => ({ url: i.url, publicId: i.publicId })),
});

/**
 * Smaller, modern-format copy of a Cloudinary image (automatic format and quality, limited width) for fast pages.
 * Any other URL is returned untouched.
 */
export const optimizeUrl = (url, width) => {
  if (typeof url !== "string") return url;
  const marker = "://res.cloudinary.com/";
  const at = url.indexOf("/image/upload/");
  if (!url.includes(marker) || at === -1) return url;
  const rest = url.slice(at + "/image/upload/".length);
  if (/^(?:[a-z]{1,3}_[^/]+,?)+\//.test(rest)) return url; // already has a transformation
  return `${url.slice(0, at)}/image/upload/f_auto,q_auto,c_limit,w_${width}/${rest}`;
};

/** srcset for a Cloudinary image; empty for other URLs (the browser then just uses src). */
export const srcSetFor = (url, widths = [400, 800, 1200]) =>
  optimizeUrl(url, widths[0]) === url ? "" : widths.map((w) => `${optimizeUrl(url, w)} ${w}w`).join(", ");
