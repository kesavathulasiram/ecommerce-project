import { useEffect, useState } from "react";
import API from "../services/api";

const Cart = () => {

  const [cartItems, setCartItems] = useState([]);

  useEffect(() => {

    getCart();

  }, []);


  const getCart = async () => {

    try {

      const user = JSON.parse(localStorage.getItem("user"));

      const response = await API.get(`/cart/${user.id}`);

      setCartItems(response.data);

    } catch (error) {

      console.log(error);

    }

  };
  const updateQuantity = async (cartId, quantity) => {

    try {

      if (quantity < 1) {
        return;
      }

      await API.put(`/cart/${cartId}?quantity=${quantity}`);

      getCart();

    } catch (error) {

      console.log(error);

    }

  }
  const removeCartItem = async (cartId) => {

    try {

      await API.delete(`/cart/${cartId}`);

      getCart();

    } catch (error) {

      console.log(error);

    }

  }
  const getTotal = () => {

    return cartItems.reduce(
      (total, item) =>
        total + (item.price * item.quantity),
      0
    )
  }
  const checkout = async () => {

    try {

      const user = JSON.parse(localStorage.getItem("user"));

      const orderData = {
        userId: user.id,
        totalAmount: getTotal()
      };


      await API.post("/orders", orderData);


      alert("Order Placed Successfully");


    } catch (error) {

      console.log(error);

      alert("Order Failed");

    }

  }

  return (

    <div className="container mt-4">

      <h2 className="mb-4">
        My Cart
      </h2>


      {
        cartItems.map((item) => (

          <div className="card mb-3 p-3" key={item.cartId}>

            <div className="row align-items-center">

              <div className="col-md-3">

                <img
                  src={item.image}
                  className="img-fluid"
                  style={{
                    height: "150px",
                    objectFit: "cover"
                  }}
                />

              </div>


              <div className="col-md-6">

                <h4>
                  {item.productName}
                </h4>

                <p>
                  Price : ₹{item.price}
                </p>

                <div className="d-flex align-items-center">

                  <button
                    className="btn btn-danger"
                    onClick={() =>
                      updateQuantity(
                        item.cartId,
                        item.quantity - 1
                      )
                    }
                  >
                    -
                  </button>


                  <span className="mx-3">
                    {item.quantity}
                  </span>


                  <button
                    className="btn btn-success"
                    onClick={() =>
                      updateQuantity(
                        item.cartId,
                        item.quantity + 1
                      )
                    }
                  >
                    +
                  </button>

                </div>
              </div>


              <div className="col-md-3">

                <h5>
                  Total : ₹{item.price * item.quantity}
                </h5>

              </div>
              <button
                className="btn btn-danger mt-2"
                onClick={() => removeCartItem(item.cartId)}
              >
                Remove
              </button>

            </div>

          </div>

        ))
      }
      <div className="card mt-4 p-3">

        <h4>
          Total Amount : ₹{getTotal()}
        </h4>


        <button
          className="btn btn-success"
          onClick={checkout}
        >
          Checkout
        </button>

      </div>


    </div>
  )


}


export default Cart;