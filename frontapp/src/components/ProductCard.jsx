import { optimizeUrl } from "../utils/gallery";
import { useState } from "react";
import API, { getErrorMessage } from "../services/api";
import { Link } from "react-router-dom";
import useUser from "../hooks/useUser";
import { useWishlist } from "../context/WishlistContext";
 
import {
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Typography,
  Button,
  Stack,
  IconButton,
} from "@mui/material";
 
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import VisibilityIcon from "@mui/icons-material/Visibility";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { notify, notifyCartChanged } from "../utils/notify";
 
const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'>
      <rect width='400' height='300' fill='#0b1d44'/>
      <text x='200' y='158' font-family='Arial' font-size='18' fill='#8fa3c9' text-anchor='middle'>No image available</text>
    </svg>`
  );
 
const ProductCard = ({ product }) => {
  const [adding, setAdding] = useState(false);
  const user = useUser();
  const wishlist = useWishlist();

  const outOfStock = product.stock === 0;
  const isSaved = wishlist.has(product.id);
  const ratingCount = product.ratingCount || 0;

  const handleAddToCart = async () => {
    if (!user) {
      notify("Please Login First");
      return;
    }

    if (user.role === "ADMIN") {
      notify("Admin accounts cannot place orders");
      return;
    }

    try {
      setAdding(true);

      // The user is taken from the login token on the server; only the product and quantity are sent.
      await API.post("/cart", { productId: product.id, quantity: 1 });
      notifyCartChanged();

      notify("Product Added to Cart");
    } catch (error) {
      notify(getErrorMessage(error, "Failed to Add Product"), "error");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="col-md-4 mb-4 product-col">
      <Card elevation={0} className="product-card">
        {wishlist.enabled && (
          <IconButton
            className={`product-wish ${isSaved ? "is-saved" : ""}`}
            onClick={() => wishlist.toggle(product.id)}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={isSaved}
            size="small"
          >
            {isSaved ? <FavoriteRoundedIcon fontSize="small" /> : <FavoriteBorderRoundedIcon fontSize="small" />}
          </IconButton>
        )}

        <Link
          to={`/product/${product.id}`}
          className="product-image-link"
          aria-label={`View ${product.name}`}
        >
          <CardMedia
            component="img"
            height="250"
            image={optimizeUrl(product.image, 600) || FALLBACK_IMAGE}
            alt={product.name}
            loading="lazy"
            className="product-image"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
          />
        </Link>
 
        <CardContent className="product-content">
          <Typography variant="h6" className="product-name" title={product.name}>
            {product.name}
          </Typography>
 
          <Typography variant="h6" className="product-price">
            ₹{product.price}
          </Typography>

          {ratingCount > 0 && (
            <span className="product-rating" title={`${ratingCount} review${ratingCount === 1 ? "" : "s"}`}>
              <StarRoundedIcon fontSize="inherit" /> {Number(product.ratingAverage || 0).toFixed(1)}
              <small>({ratingCount})</small>
            </span>
          )}

          {outOfStock && <span className="ec-badge ec-badge-danger">Out of Stock</span>}
          {!outOfStock && product.stock > 0 && product.stock <= 5 && (
            <span className="ec-low-stock">Only {product.stock} left in stock</span>
          )}
        </CardContent>
 
        <CardActions className="product-actions">
          <Stack spacing={1} sx={{ width: "100%" }}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<ShoppingCartIcon />}
              onClick={handleAddToCart}
              disabled={adding || outOfStock}
              fullWidth
              className="product-btn product-btn-primary"
            >
              {outOfStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
            </Button>
 
            <Button
              component={Link}
              to={`/product/${product.id}`}
              variant="outlined"
              color="primary"
              startIcon={<VisibilityIcon />}
              fullWidth
              className="product-btn product-btn-outline"
            >
              View Details
            </Button>
          </Stack>
        </CardActions>
      </Card>
    </div>
  );
};
 
export default ProductCard;
 