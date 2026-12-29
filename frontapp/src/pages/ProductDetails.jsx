import ProductGallery from "../components/ProductGallery";
import { galleryOf } from "../utils/gallery";
import { useState } from "react";
import RatingSummary from "../components/RatingSummary";
import SearchGlyph from "../components/SearchGlyph";
import { Link, useParams } from "react-router-dom";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import useUser from "../hooks/useUser";
import { useWishlist } from "../context/WishlistContext";
import { formatDateTime, inr } from "../utils/format";

import AddShoppingCartRoundedIcon from "@mui/icons-material/AddShoppingCartRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import WorkspacePremiumRoundedIcon from "@mui/icons-material/WorkspacePremiumRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import StarBorderRoundedIcon from "@mui/icons-material/StarBorderRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";

import "../styles/pages.css";
import { notify, notifyCartChanged } from "../utils/notify";
import { confirmAction } from "../utils/confirm";

const Stars = ({ value, onPick, size = "medium" }) => (
  <span className="ec-stars" role={onPick ? "radiogroup" : undefined}>
    {[1, 2, 3, 4, 5].map((n) => {
      const Icon = n <= Math.round(value) ? StarRoundedIcon : StarBorderRoundedIcon;

      return onPick ? (
        <button
          type="button"
          key={n}
          className="ec-star-btn"
          onClick={() => onPick(n)}
          aria-label={`${n} star${n === 1 ? "" : "s"}`}
          role="radio"
          aria-checked={n === value}
        >
          <Icon fontSize={size} />
        </button>
      ) : (
        <Icon key={n} fontSize={size} />
      );
    })}
  </span>
);

const ProductDetails = () => {
  const { id } = useParams();
  const user = useUser();
  const wishlist = useWishlist();
  const isAdmin = user?.role === "ADMIN";

  const [adding, setAdding] = useState(false);
  const [quantity, setQuantity] = useState(1);

  // The "mine" flag on each review depends on who is logged in, so refetch when the user changes.
  const { data: product, error: productError, reload: reloadProduct } = useApi(`/products/${id}`);
  const { data: reviews, reload: reloadReviews } = useApi(`/products/${id}/reviews`, {
    initial: [],
    refreshKey: user?.id ?? "",
  });
  const notFound = Boolean(productError);

  // What the review form shows: the visitor's edits, otherwise their saved review, otherwise defaults.
  const [draft, setDraft] = useState(null);
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const myReview = reviews.find((review) => review.mine);
  const rating = draft?.rating ?? myReview?.rating ?? 5;
  const comment = draft?.comment ?? myReview?.comment ?? "";

  const setRating = (value) => setDraft({ rating: value, comment });
  const setComment = (value) => setDraft({ rating, comment: value });

  const refreshAfterReviewChange = () => {
    setDraft(null);
    reloadReviews();
    reloadProduct();
  };

  // Add to Cart
  const addToCart = async () => {
    if (!user) {
      notify("Please Login First");
      return;
    }

    if (isAdmin) {
      notify("Admin accounts cannot place orders");
      return;
    }

    try {
      setAdding(true);

      await API.post("/cart", { productId: product.id, quantity: Math.min(quantity, product.stock) });
      notifyCartChanged();

      notify("Product Added to Cart Successfully!");
    } catch (error) {
      notify(getErrorMessage(error, "Failed to Add Product to Cart"), "error");
    } finally {
      setAdding(false);
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    setReviewError("");

    try {
      setSavingReview(true);

      await API.post(`/products/${id}/reviews`, { rating, comment: comment.trim() });
      notify("Thanks! Your review has been saved.", "success");

      refreshAfterReviewChange();
    } catch (error) {
      setReviewError(getErrorMessage(error, "Could not save your review"));
    } finally {
      setSavingReview(false);
    }
  };

  const deleteReview = async (reviewId) => {
    if (!(await confirmAction("Delete this review?", { confirmLabel: "Delete" }))) return;

    try {
      await API.delete(`/products/${id}/reviews/${reviewId}`);

      refreshAfterReviewChange();
    } catch (error) {
      notify(getErrorMessage(error, "Could not delete the review"), "error");
    }
  };

  if (notFound) {
    return (
      <div className="ec-page">
        <div className="ec-container">
          <div className="ec-empty">
            <span className="ec-empty-icon"><SearchGlyph size={44} /></span>
            <h3>Product not found</h3>
            <p>This product may have been removed.</p>
            <Link to="/" className="ec-btn ec-btn-primary">Back to shop</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="ec-page">
        <div className="ec-container">
          <div className="ec-details">
            <div className="ec-skel" style={{ height: 420 }} />
            <div className="ec-skel" style={{ height: 420 }} />
          </div>
        </div>
      </div>
    );
  }

  const stock = product.stock;
  const isSaved = wishlist.has(product.id);
  const ratingCount = product.ratingCount || 0;

  const stockBadge =
    stock === 0
      ? { cls: "danger", label: "Out of Stock" }
      : stock != null && stock <= 5
        ? { cls: "warning", label: `Only ${stock} left` }
        : stock != null
          ? { cls: "success", label: "In Stock" }
          : null;

  return (
    <div className="ec-page">

      <div className="ec-container">

        <nav className="ec-crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>{product.category || "Products"}</span>
          <span>/</span>
          <span>{product.name}</span>
        </nav>

        <div className="ec-details">

          <div className="ec-details-media">
            <ProductGallery key={product.id} images={galleryOf(product)} name={product.name} />
          </div>

          <div className="ec-details-info">

            <span className="ec-pill">{product.category || "Product"}</span>

            <h1>{product.name}</h1>

            {ratingCount > 0 && (
              <div className="ec-rating-line">
                <Stars value={product.ratingAverage || 0} size="small" />
                <strong>{Number(product.ratingAverage || 0).toFixed(1)}</strong>
                <span>({ratingCount} review{ratingCount === 1 ? "" : "s"})</span>
              </div>
            )}

            <div className="ec-details-price">
              <strong>₹{inr(product.price)}</strong>
              {stockBadge && (
                <span className={`ec-badge ec-badge-${stockBadge.cls}`}>
                  {stockBadge.label}
                </span>
              )}
            </div>

            <div className="ec-details-desc">
              <h4>Description</h4>
              {product.description || "No description available."}
            </div>

            <div className="ec-details-meta">
              <div>
                <small>Category</small>
                <strong>{product.category || "-"}</strong>
              </div>
              <div>
                <small>Stock</small>
                <strong>{product.stock ?? "Not Available"}</strong>
              </div>
            </div>

            {product.stock > 0 && (
              <div className="ec-qty-pick">
                <label className="ec-label" htmlFor="pd-qty">Quantity</label>
                <select
                  id="pd-qty"
                  className="ec-select ec-qty-select"
                  value={quantity}
                  onChange={(event) => setQuantity(Number(event.target.value))}
                >
                  {Array.from({ length: Math.min(10, product.stock) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            )}

            <button
              className="ec-btn ec-btn-accent ec-btn-lg ec-btn-block"
              onClick={addToCart}
              disabled={product.stock === 0 || adding}
            >
              <AddShoppingCartRoundedIcon />
              {product.stock === 0 ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
            </button>

            {wishlist.enabled && (
              <button
                type="button"
                className="ec-btn ec-btn-ghost ec-btn-block"
                onClick={() => wishlist.toggle(product.id)}
                aria-pressed={isSaved}
              >
                {isSaved ? <FavoriteRoundedIcon /> : <FavoriteBorderRoundedIcon />}
                {isSaved ? "Saved to wishlist" : "Add to wishlist"}
              </button>
            )}

            <div className="ec-perks">
              <div className="ec-perk"><LocalShippingRoundedIcon /> Fast Delivery</div>
              <div className="ec-perk"><VerifiedUserRoundedIcon /> Secure Payment</div>
              <div className="ec-perk"><WorkspacePremiumRoundedIcon /> Quality Assured</div>
            </div>

          </div>

        </div>

        {product.stock !== 0 && (
          <div className="ec-sticky-buy" aria-label="Buy box">
            <div className="ec-sticky-buy-price">
              <small>Price</small>
              <strong>₹{inr(product.price)}</strong>
            </div>
            <button type="button" className="ec-btn ec-btn-accent" onClick={addToCart} disabled={adding}>
              <AddShoppingCartRoundedIcon />
              {adding ? "Adding..." : "Add to Cart"}
            </button>
          </div>
        )}

        {/* ---------- Reviews ---------- */}
        <section className="ec-reviews" aria-labelledby="reviews-heading">

          <h2 id="reviews-heading">Customer reviews</h2>

          {reviews.length > 0 && <RatingSummary reviews={reviews} />}

          {user ? (
            <form className="ec-review-form" onSubmit={submitReview}>
              <h4>{myReview ? "Edit your review" : "Write a review"}</h4>

              <Stars value={rating} onPick={setRating} />

              <textarea
                className="ec-input"
                rows={3}
                maxLength={1000}
                placeholder="Share what you liked or did not like (optional)"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                aria-label="Review comment"
              />

              {reviewError && (
                <div className="ec-alert ec-alert-danger" role="alert">{reviewError}</div>
              )}

              <button type="submit" className="ec-btn ec-btn-primary" disabled={savingReview}>
                {savingReview ? "Saving..." : myReview ? "Update review" : "Post review"}
              </button>
            </form>
          ) : (
            <p className="ec-muted">
              <Link to="/login" className="ec-link">Log in</Link> to write a review.
            </p>
          )}

          {reviews.length === 0 ? (
            <p className="ec-muted">No reviews yet. Be the first to review this product.</p>
          ) : (
            <ul className="ec-review-list">
              {reviews.map((review) => (
                <li key={review.id} className="ec-review">
                  <div className="ec-review-head">
                    <strong>{review.userName || "Customer"}</strong>
                    <Stars value={review.rating} size="small" />
                    <small>{formatDateTime(review.createdAt)}</small>

                    {(review.mine || isAdmin) && (
                      <button
                        type="button"
                        className="ec-icon-btn"
                        onClick={() => deleteReview(review.id)}
                        aria-label="Delete review"
                      >
                        <DeleteOutlineRoundedIcon fontSize="small" />
                      </button>
                    )}
                  </div>

                  {review.comment && <p>{review.comment}</p>}
                </li>
              ))}
            </ul>
          )}

        </section>

      </div>

    </div>
  );
};

export default ProductDetails;
