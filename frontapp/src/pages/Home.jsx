import { useEffect, useMemo, useState } from "react";
import ProductCard from "../components/ProductCard";
import API from "../services/api";
 
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import WorkspacePremiumRoundedIcon from "@mui/icons-material/WorkspacePremiumRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
 
import "../styles/pages.css";
 
const CATEGORIES = [
  { name: "All", emoji: "🛍️" },
  { name: "Electronics", emoji: "💻" },
  { name: "Fashion", emoji: "👗" },
  { name: "Shoes", emoji: "👟" },
  { name: "Accessories", emoji: "⌚" },
  { name: "Home", emoji: "🏠" },
  { name: "Furniture", emoji: "🛋️" }
];
 
const TRUST = [
  { icon: <LocalShippingRoundedIcon />, title: "Fast Delivery", text: "Quick doorstep shipping" },
  { icon: <VerifiedUserRoundedIcon />, title: "Secure Shopping", text: "Your data stays protected" },
  { icon: <WorkspacePremiumRoundedIcon />, title: "Quality Products", text: "Curated for you" },
  { icon: <SupportAgentRoundedIcon />, title: "Friendly Support", text: "Here when you need us" }
];
 
const Home = () => {
 
  const [products, setProducts] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);
 
  const getProducts = async () => {
 
    try {
 
      let response;
 
      if (keyword.trim() !== "") {
 
        response = await API.get(`/products/search?keyword=${keyword}`);
 
      } else if (category !== "All") {
 
        response = await API.get(`/products/category?category=${category}`);
 
      } else {
 
        response = await API.get("/products");
 
      }
 
      setProducts(response.data);
 
    } catch (error) {
 
      console.log(error);
 
    } finally {
 
      setLoading(false);
 
    }
 
  };
 
  useEffect(() => {
 
    getProducts();
 
  }, [keyword, category]);
 
  // UI-only sorting of whatever the API returned
  const sortedProducts = useMemo(() => {
    const list = [...products];
 
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    if (sort === "name") list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
 
    return list;
  }, [products, sort]);
 
  const scrollToProducts = () => {
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
 
  const pickCategory = (name) => {
    setKeyword("");
    setCategory(name);
    scrollToProducts();
  };
 
  return (
 
    <div className="ec-page">
 
      <div className="ec-container">
 
        {/* ---------- Hero ---------- */}
        <section className="ec-hero">
 
          <div className="ec-hero-copy">
 
            <span className="ec-hero-badge">✨ New arrivals every week</span>
 
            <h1>
              Shop smarter.<br />
              Live <span>better.</span>
            </h1>
 
            <p>
              Discover electronics, fashion, shoes, accessories and home essentials
              all in one place, with a smooth, secure checkout.
            </p>
 
            <div className="ec-hero-cta">
              <button className="ec-btn ec-btn-accent ec-btn-lg" onClick={scrollToProducts}>
                Shop Now
              </button>
              <button className="ec-btn ec-btn-glass ec-btn-lg" onClick={() => pickCategory("Electronics")}>
                Browse Electronics
              </button>
            </div>
 
          </div>
 
          <div className="ec-hero-visual">
            {CATEGORIES.slice(1, 5).map((cat) => (
              <button
                key={cat.name}
                className="ec-hero-tile"
                onClick={() => pickCategory(cat.name)}
              >
                <span className="emoji">{cat.emoji}</span>
                <strong>{cat.name}</strong>
                <small>Explore collection</small>
              </button>
            ))}
          </div>
 
        </section>
 
        {/* ---------- Trust strip ---------- */}
        <section className="ec-trust">
          {TRUST.map((item) => (
            <div className="ec-trust-item" key={item.title}>
              <span className="ec-trust-icon">{item.icon}</span>
              <div>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </div>
            </div>
          ))}
        </section>
 
        {/* ---------- Products ---------- */}
        <section className="ec-section" id="products">
 
          <div className="ec-section-head">
            <h2>Our Products</h2>
            <p>Find exactly what you are looking for</p>
          </div>
 
          <div className="ec-cats">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                className={`ec-cat ${category === cat.name ? "active" : ""}`}
                onClick={() => setCategory(cat.name)}
              >
                <span className="emoji">{cat.emoji}</span>
                {cat.name}
              </button>
            ))}
          </div>
 
          <div className="ec-toolbar">
 
            <div className="ec-input-wrap has-toggle">
              <span className="ec-input-icon"><SearchRoundedIcon fontSize="small" /></span>
              <input
                type="text"
                className="ec-input"
                placeholder="Search products..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                aria-label="Search products"
              />
              {keyword && (
                <button
                  type="button"
                  className="ec-clear"
                  onClick={() => setKeyword("")}
                  aria-label="Clear search"
                >
                  <CloseRoundedIcon fontSize="small" />
                </button>
              )}
            </div>
 
            <select
              className="ec-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
            >
              <option value="featured">Sort: Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
 
            <span className="ec-toolbar-count">
              {loading ? "Loading..." : `${sortedProducts.length} product${sortedProducts.length === 1 ? "" : "s"}`}
            </span>
 
          </div>
 
          {loading ? (
 
            <div className="ec-product-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div className="ec-skel ec-skel-card" key={i} />
              ))}
            </div>
 
          ) : sortedProducts.length === 0 ? (
 
            <div className="ec-empty">
              <span className="ec-empty-icon">🔎</span>
              <h3>No products found</h3>
              <p>Try a different search term or choose another category.</p>
              <button
                className="ec-btn ec-btn-primary"
                onClick={() => { setKeyword(""); setCategory("All"); }}
              >
                Show all products
              </button>
            </div>
 
          ) : (
 
            <div className="ec-product-grid">
              {sortedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>
 
          )}
 
        </section>
 
      </div>
 
    </div>
 
  );
};
 
export default Home;
 