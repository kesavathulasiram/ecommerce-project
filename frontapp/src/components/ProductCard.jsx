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

const ProductCard = ({ product }) => {

  const handleAddToCart = async () => {

    const loginUser = JSON.parse(localStorage.getItem("user"));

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

      await API.post("/cart", cart);

      alert("Product Added to Cart");

    } catch (error) {

      console.log(error);

      alert("Failed to Add Product");

    }

  };

  return (

    <div className="col-md-4 mb-4">

      <Card elevation={5}>

        <CardMedia
          component="img"
          height="250"
          image={product.image}
          alt={product.name}
        />

        <CardContent>

          <Typography variant="h6">
            {product.name}
          </Typography>

          <Typography
            variant="h6"
            color="success.main"
            fontWeight="bold"
          >
            ₹{product.price}
          </Typography>

        </CardContent>

        <CardActions>

          <Stack
            spacing={1}
            sx={{ width: "100%", p: 1 }}
          >

            <Button
              variant="contained"
              color="primary"
              startIcon={<ShoppingCartIcon />}
              onClick={handleAddToCart}
              fullWidth
            >
              Add to Cart
            </Button>

            <Button
              component={Link}
              to={`/product/${product.id}`}
              variant="outlined"
              color="success"
              startIcon={<VisibilityIcon />}
              fullWidth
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