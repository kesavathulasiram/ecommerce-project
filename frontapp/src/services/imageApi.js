import API from "./api.js";

/** Upload rules and availability, from the server. { enabled, maxFileBytes, allowedTypes } */
export const getImageConfig = () => API.get("/admin/products/images/config").then((r) => r.data);

/** Uploads ONE image through the backend (the browser never talks to Cloudinary). Resolves { url, publicId }. */
export const uploadImage = (file, onProgress) => {
  const form = new FormData();
  form.append("file", file);

  return API.post("/admin/products/images", form, {
    timeout: 120000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) onProgress(Math.round((event.loaded * 100) / event.total));
    },
  }).then((r) => r.data);
};

/** Deletes an image that was uploaded but never saved on a product. */
export const deleteUploadedImage = (publicId) =>
  API.delete("/admin/products/images", { params: { publicId } }).then((r) => r.data);

/** Best-effort cleanup of images uploaded in a dialog that was cancelled. Never throws. */
export const discardFreshUploads = (items) =>
  Promise.all(
    (items || [])
      .filter((i) => i.fresh && i.publicId)
      .map((i) => deleteUploadedImage(i.publicId).catch(() => null))
  );
