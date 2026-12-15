 
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import API from "../services/api";
 
import AddShoppingCartRoundedIcon from "@mui/icons-material/AddShoppingCartRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import WorkspacePremiumRoundedIcon from "@mui/icons-material/WorkspacePremiumRounded";
 
import "../styles/pages.css";
 
const inr = (n) => Number(n || 0).toLocaleString("en-IN");
 
const ProductDetails = () => {
  const { id } = useParams();
 
  const [product, setProduct] = useState(null);
 
  useEffect(() => {
    getProduct();
  }, [id]);
 
  const getProduct = async () => {
    try {
      const response = await API.get(`/products/${id}`);
      setProduct(response.data);
    } catch (error) {
      console.log(error);
    }
  };
 
  // Add to Cart
  const addToCart = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
 
      if (!user) {
        alert("Please Login First");
        return;
      }
 
      const cartData = {
        userId: user.id,
        productId: product.id,
        quantity: 1
      };
 
      await API.post("/cart", cartData);
 
      alert("Product Added to Cart Successfully!");
 
    } catch (error) {
      console.log(error);
      alert("Failed to Add Product to Cart");
    }
  };
 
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
            <img
              src={product.image}
              alt={product.name}
            />
          </div>
 
          <div className="ec-details-info">
 
            <span className="ec-pill">{product.category || "Product"}</span>
 
            <h1>{product.name}</h1>
 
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
 
            <button
              className="ec-btn ec-btn-accent ec-btn-lg ec-btn-block"
              onClick={addToCart}
              disabled={product.stock === 0}
            >
              <AddShoppingCartRoundedIcon />
              {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
            </button>
 
            <div className="ec-perks">
              <div className="ec-perk"><LocalShippingRoundedIcon /> Fast Delivery</div>
              <div className="ec-perk"><VerifiedUserRoundedIcon /> Secure Payment</div>
              <div className="ec-perk"><WorkspacePremiumRoundedIcon /> Quality Assured</div>
            </div>
 
          </div>
 
        </div>
 
      </div>
 
    </div>
  );
};
 
export default ProductDetails;
 