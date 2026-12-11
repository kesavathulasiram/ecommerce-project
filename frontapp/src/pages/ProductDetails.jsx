
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../services/api";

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
    return <h3 className="text-center mt-5">Loading...</h3>;
  }

  return (
    <div className="container mt-5">
      <div className="row">

        <div className="col-md-5">
          <img
            src={product.image}
            alt={product.name}
            className="img-fluid rounded shadow"
          />
        </div>

        <div className="col-md-7">
          <h2>{product.name}</h2>

          <h3 className="text-success">
            ₹{product.price}
          </h3>

          <p>
            <strong>Category :</strong> {product.category}
          </p>

          <p>
            <strong>Description :</strong> {product.description}
          </p>

          <p>
            <strong>Stock :</strong> {product.stock ?? "Not Available"}
          </p>

          <button
            className="btn btn-primary"
            onClick={addToCart}
            disabled={product.stock === 0}
          >
            {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
          </button>

        </div>
      </div>
    </div>
  );
};

export default ProductDetails;
