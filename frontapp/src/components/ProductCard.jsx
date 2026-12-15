import { useState } from "react";
import API from "../services/api";
import { Link } from "react-router-dom";
 
import {
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Typography,
  Button,
  Stack,
} from "@mui/material";
 
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import VisibilityIcon from "@mui/icons-material/Visibility";
 
const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'>
      <rect width='400' height='300' fill='#eef2f9'/>
      <text x='200' y='158' font-family='Arial' font-size='18' fill='#94a3b8' text-anchor='middle'>No image available</text>
    </svg>`
  );
 
const ProductCard = ({ product }) => {
  const [adding, setAdding] = useState(false);
 
  const handleAddToCart = async () => {
    let loginUser = null;
 
    try {
      loginUser = JSON.parse(localStorage.getItem("user"));
    } catch {
      loginUser = null;
    }
 
    if (!loginUser) {
      alert("Please Login First");
      return;
    }
 
    const cart = {
      userId: loginUser.id,
      productId: product.id,
      quantity: 1,
    };
 
    try {
      setAdding(true);
 
      await API.post("/cart", cart);
 
      alert("Product Added to Cart");
    } catch (error) {
      console.log(error);
 
      alert("Failed to Add Product");
    } finally {
      setAdding(false);
    }
  };
 
  return (
    <div className="col-md-4 mb-4 product-col">
      <Card elevation={0} className="product-card">
        <Link
          to={`/product/${product.id}`}
          className="product-image-link"
          aria-label={`View ${product.name}`}
        >
          <CardMedia
            component="img"
            height="250"
            image={product.image || FALLBACK_IMAGE}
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
        </CardContent>
 
        <CardActions className="product-actions">
          <Stack spacing={1} sx={{ width: "100%" }}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<ShoppingCartIcon />}
              onClick={handleAddToCart}
              disabled={adding}
              fullWidth
              className="product-btn product-btn-primary"
            >
              {adding ? "Adding..." : "Add to Cart"}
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
 