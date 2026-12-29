package ecommerce_backend.model;

/** One uploaded product image: where it is served from and the id needed to delete or replace it in Cloudinary. */
public record ImageAsset(String url, String publicId) {
}
