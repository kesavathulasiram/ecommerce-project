import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import useApi from "../hooks/useApi";
import { useWishlist } from "../context/WishlistContext";

import "../styles/pages.css";

const Wishlist = () => {
  const wishlist = useWishlist();

  const { data: products, loading, error, reload } = useApi("/wishlist", { initial: [] });
  const loaded = !loading;
  const failed = Boolean(error);

  // A product removed with its heart disappears from this page straight away.
  const visible = products.filter((product) => wishlist.has(product.id));

  return (
    <div className="ec-page">
      <div className="ec-container">

        <div className="ec-page-head">
          <div>
            <h1>My Wishlist</h1>
            <p>Products you saved for later</p>
          </div>

          {visible.length > 0 && (
            <span className="ec-pill">
              {visible.length} item{visible.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {!loaded ? (
          <div className="ec-product-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="ec-skel ec-skel-card" key={i} />
            ))}
          </div>
        ) : failed ? (
          <div className="ec-empty">
            <span className="ec-empty-icon">⚠️</span>
            <h3>Could not load your wishlist</h3>
            <p>Please try again in a moment.</p>
            <button className="ec-btn ec-btn-primary" onClick={reload}>Try again</button>
          </div>
        ) : visible.length === 0 ? (
          <div className="ec-empty">
            <span className="ec-empty-icon">🤍</span>
            <h3>Your wishlist is empty</h3>
            <p>Tap the heart on any product to save it here.</p>
            <Link to="/" className="ec-btn ec-btn-primary">Start Shopping</Link>
          </div>
        ) : (
          <div className="ec-product-grid">
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default Wishlist;
