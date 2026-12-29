import { useEffect, useMemo, useState } from "react";
import ProductCard from "../components/ProductCard";
import CartHero from "../components/CartHero";
import CategoryArt from "../components/CategoryArt";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import API from "../services/api";
import useApi from "../hooks/useApi";
import { inr } from "../utils/format";

import SearchGlyph from "../components/SearchGlyph";
import CategoryIcon from "../components/CategoryIcon";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import GridViewRoundedIcon from "@mui/icons-material/GridViewRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";

import "../styles/pages.css";

const CATEGORIES = [
  { name: "All" },
  { name: "Electronics" },
  { name: "Fashion" },
  { name: "Shoes" },
  { name: "Accessories" },
  { name: "Home" },
  { name: "Furniture" }
];

/* The four big category cards under the hero (same categories as the reference design) */
const CATEGORY_CARDS = [
  { name: "Electronics", art: "electronics" },
  { name: "Fashion", art: "fashion" },
  { name: "Shoes", art: "shoes" },
  { name: "Accessories", art: "accessories" }
];

const PAGE_SIZE = 12;

const scrollToId = (id) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const Home = () => {
  // The search text lives in the URL (?q=...) so the navbar search can open this page filtered.
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const keyword = searchParams.get("q") || "";

  const [debouncedKeyword, setDebouncedKeyword] = useState(keyword.trim());
  const category = searchParams.get("category") || "All";
  const [sort, setSort] = useState("featured");
  const [inStock, setInStock] = useState(false);
  const [page, setPage] = useState(0);
  const [serverCategories, setServerCategories] = useState([]);

  // { key, items, totalItems, totalPages, failed } for the most recently finished request
  const [result, setResult] = useState({ key: null, items: [], totalItems: 0, totalPages: 0, failed: false });

  const writeKeyword = (value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set("q", value);
      else next.delete("q");
      return next;
    }, { replace: true });
  };

  // Wait for a short pause in typing before asking the server
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword.trim()), 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  // Categories that really exist in the database (added to the built-in shortcuts)
  useEffect(() => {
    API.get("/products/categories")
      .then((response) => setServerCategories(response.data || []))
      .catch(() => setServerCategories([]));
  }, []);

  // A search from the navbar links here with #products: bring the product list into view
  useEffect(() => {
    if (location.hash === "#products") scrollToId("products");
  }, [location.key, location.hash]);

  const queryKey = JSON.stringify([debouncedKeyword, category, sort, inStock, page]);
  const loading = result.key !== queryKey;

  useEffect(() => {
    let cancelled = false;

    API.get("/products/browse", {
      params: {
        keyword: debouncedKeyword || undefined,
        category: category === "All" ? undefined : category,
        sort,
        inStock: inStock || undefined,
        page,
        size: PAGE_SIZE
      }
    })
      .then((response) => {
        if (cancelled) return;
        const data = response.data;
        setResult({
          key: queryKey,
          items: data.items || [],
          totalItems: data.totalItems || 0,
          totalPages: data.totalPages || 0,
          failed: false
        });
      })
      .catch((error) => {
        if (cancelled) return;
        console.log(error);
        setResult({ key: queryKey, items: [], totalItems: 0, totalPages: 0, failed: true });
      });

    return () => {
      cancelled = true;
    };
  }, [queryKey, debouncedKeyword, category, sort, inStock, page]);

  const categories = useMemo(() => {
    const known = new Set(CATEGORIES.map((cat) => cat.name.toLowerCase()));
    const extra = serverCategories
      .filter((name) => name && !known.has(name.toLowerCase()))
      .map((name) => ({ name }));

    return [...CATEGORIES, ...extra];
  }, [serverCategories]);

  const products = result.items;

  const changeKeyword = (value) => {
    writeKeyword(value);
    setPage(0);
  };

  const changeCategory = (name) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (name === "All") next.delete("category");
      else next.set("category", name);
      return next;
    }, { replace: true });
    setPage(0);
  };

  const changeSort = (value) => {
    setSort(value);
    setPage(0);
  };

  const changeInStock = (value) => {
    setInStock(value);
    setPage(0);
  };

  const goToPage = (next) => {
    setPage(next);
    scrollToId("products");
  };

  const scrollToProducts = () => scrollToId("products");
  const scrollToCategories = () => scrollToId("categories");

  const pickCategory = (name) => {
    writeKeyword("");
    setDebouncedKeyword("");
    changeCategory(name);
    scrollToProducts();
  };

  // Active public offers come from the backend; nothing is hardcoded here.
  const { data: offers } = useApi("/coupons/public", { initial: [] });
  const [copied, setCopied] = useState("");

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
      window.prompt("Copy this coupon code:", code);
    }
  };

  const offerTitle = (o) =>
    o.type === "PERCENT" ? `${o.value}% off` : `₹${inr(o.value)} off`;

  return (
    <div className="ec-page ec-home">
      <div className="ec-container">

        {/* ---------- Hero ---------- */}
        <section className="ec-hero neon-frame">
          <div className="ec-hero-copy">
            <span className="ec-hero-badge">
              <AutoAwesomeRoundedIcon fontSize="inherit" aria-hidden="true" />
              New arrivals every week
            </span>

            <h1>
              Shop smarter.
              <br />
              Live <span className="gold-text">better.</span>
            </h1>

            <p>
              Discover electronics, fashion, shoes, accessories and home essentials
              all in one place, with a smooth, secure checkout.
            </p>

            <div className="ec-hero-cta">
              <button type="button" className="ec-btn ec-btn-accent ec-btn-lg" onClick={scrollToProducts}>
                Shop Now
                <ArrowForwardRoundedIcon fontSize="small" aria-hidden="true" />
              </button>
              <button type="button" className="ec-btn ec-btn-glass ec-btn-lg" onClick={scrollToCategories}>
                <GridViewRoundedIcon fontSize="small" aria-hidden="true" />
                Browse Categories
              </button>
            </div>
          </div>

          <div className="ec-hero-visual">
            <CartHero />
          </div>
        </section>

        {/* ---------- Category cards ---------- */}
        <section className="ec-cat-strip" id="categories" aria-label="Shop by category">
          {CATEGORY_CARDS.map((cat) => (
            <button
              key={cat.name}
              type="button"
              className="ec-cat-card"
              onClick={() => pickCategory(cat.name)}
            >
              <span className="ec-cat-art">
                <CategoryArt kind={cat.art} />
              </span>
              <span className="ec-cat-text">
                <strong>{cat.name}</strong>
                <small>Explore collection</small>
              </span>
              <span className="ec-cat-go" aria-hidden="true">
                <ArrowForwardRoundedIcon fontSize="small" />
              </span>
            </button>
          ))}
        </section>

        {/* ---------- Coupon offers (from the backend) ---------- */}
        {Array.isArray(offers) && offers.length > 0 && (
          <section className="ec-offers" aria-label="Current offers">
            <h2 className="ec-offers-title">Offers for you</h2>
            <div className="ec-offers-row">
              {offers.map((o) => (
                <div className="ec-offer" key={o.code}>
                  <div className="ec-offer-main">
                    <strong>{offerTitle(o)}</strong>
                    <span>{o.description || "Use this code at checkout"}</span>
                    {o.minOrderAmount > 0 && <small>On orders above ₹{inr(o.minOrderAmount)}</small>}
                  </div>
                  <code className="ec-offer-code">{o.code}</code>
                  <div className="ec-offer-actions">
                    <button type="button" className="ec-btn ec-btn-ghost ec-btn-sm" onClick={() => copyCode(o.code)}>
                      {copied === o.code ? "Copied ✓" : "Copy code"}
                    </button>
                    <button type="button" className="ec-btn ec-btn-accent ec-btn-sm" onClick={scrollToProducts}>
                      Shop now
                    </button>
                    <Link className="ec-offer-link" to={`/checkout?coupon=${encodeURIComponent(o.code)}`}>
                      Apply at checkout
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ---------- Products ---------- */}
        <section className="ec-section" id="products">

          <div className="ec-section-head ec-collection-head">
            <span className="ec-eyebrow">Curated for you</span>
            <h2>Discover Our <span className="gold-text">Collection</span></h2>
            <p>Electronics, fashion, shoes, accessories and home essentials, all in one place</p>
          </div>

          <div className="ec-cats">
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                className={`ec-cat ${category === cat.name ? "active" : ""}`}
                onClick={() => changeCategory(cat.name)}
                aria-pressed={category === cat.name}
              >
                <span className="ec-cat-ico" aria-hidden="true">
                  <CategoryIcon name={cat.name} size={24} />
                </span>
                <span className="ec-cat-label">{cat.name}</span>
              </button>
            ))}
          </div>

          <div className="ec-toolbar">

            <div className="ec-input-wrap has-toggle">
              <button type="button" className="ec-input-icon ec-search-ico-btn" aria-label="Focus the search box" onClick={() => document.getElementById("home-search")?.focus()}><SearchGlyph size={18} /></button>
              <input
                type="text"
                className="ec-input"
                id="home-search"
                placeholder="Search products..."
                value={keyword}
                onChange={(e) => changeKeyword(e.target.value)}
                aria-label="Search products"
              />
              {keyword && (
                <button
                  type="button"
                  className="ec-clear"
                  onClick={() => {
                    changeKeyword("");
                    setDebouncedKeyword("");
                  }}
                  aria-label="Clear search"
                >
                  <CloseRoundedIcon fontSize="small" />
                </button>
              )}
            </div>

            <select
              className="ec-select"
              value={sort}
              onChange={(e) => changeSort(e.target.value)}
              aria-label="Sort products"
            >
              <option value="featured">Sort: Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
              <option value="rating">Top rated</option>
              <option value="newest">Newest first</option>
            </select>

            <label className="ec-check">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => changeInStock(e.target.checked)}
              />
              In stock only
            </label>

            <span className="ec-toolbar-count" aria-live="polite">
              {loading ? "Loading..." : `${result.totalItems} product${result.totalItems === 1 ? "" : "s"}`}
            </span>

          </div>

          {loading ? (

            <div className="ec-product-grid" aria-busy="true" aria-label="Loading products">
              {Array.from({ length: 8 }).map((_, i) => (
                <div className="ec-skel ec-skel-card" key={i} />
              ))}
            </div>

          ) : products.length === 0 ? (

            <div className="ec-empty">
              <span className="ec-empty-icon"><SearchGlyph size={44} /></span>
              <h3>{result.failed ? "Could not load products" : "No products found"}</h3>
              <p>
                {result.failed
                  ? "The server did not respond. If it was asleep, wait a few seconds and try again."
                  : "Try a different search term or choose another category."}
              </p>
              <button
                type="button"
                className="ec-btn ec-btn-primary"
                onClick={() => {
                  changeKeyword("");
                  setDebouncedKeyword("");
                  changeCategory("All");
                  changeInStock(false);
                }}
              >
                Show all products
              </button>
            </div>

          ) : (

            <>
              <div className="ec-product-grid">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                  />
                ))}
              </div>

              {result.totalPages > 1 && (
                <nav className="ec-pager" aria-label="Product pages">
                  <button
                    type="button"
                    className="ec-btn ec-btn-ghost ec-btn-sm"
                    onClick={() => goToPage(page - 1)}
                    disabled={page === 0}
                  >
                    Previous
                  </button>

                  <span>Page {page + 1} of {result.totalPages}</span>

                  <button
                    type="button"
                    className="ec-btn ec-btn-ghost ec-btn-sm"
                    onClick={() => goToPage(page + 1)}
                    disabled={page + 1 >= result.totalPages}
                  >
                    Next
                  </button>
                </nav>
              )}
            </>

          )}

        </section>

      </div>
    </div>
  );
};

export default Home;
