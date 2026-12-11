import { useEffect, useState } from "react";
import API from "../services/api";

const Orders = () => {

  const [orders, setOrders] = useState([]);

  useEffect(() => {

    getOrders()

  }, []);

  const getOrders = async () => {

    try {

      const user = JSON.parse(localStorage.getItem("user"));

      const response = await API.get(`/orders/${user.id}`);

      setOrders(response.data);

    } catch (error) {

      console.log(error);

    }

  }
  const cancelOrder = async (orderId) => {

    try {

      await API.put(`/orders/cancel/${orderId}`);

      alert("Order Cancelled");

      getOrders();

    } catch (error) {

      console.log(error);

    }

  }
  const deleteOrder = async (orderId) => {

    try {

      await API.delete(`/orders/${orderId}`);

      alert("Order Deleted");

      getOrders();

    } catch (error) {

      console.log(error);

    }

  };

  return (

    <div className="container mt-4">

      <h2 className="mb-4">My Orders</h2>

      {
        orders.length === 0 ? (

          <h4>No Orders Found</h4>

        ) : (

          orders.map((order) => (

            <div className="card mb-4 p-3 shadow" key={order.orderId}>

              <h5>Order ID : {order.orderId}</h5>

              <p>
                <strong>Status :</strong> {
                  order.status === "CANCELLED" && (

                    <button
                      className="btn btn-dark"
                      onClick={() => deleteOrder(order.orderId)}
                    >
                      Delete Order
                    </button>

                  )
                }
              </p>

              {
                order.items.length === 0 ? (

                  <p className="text-muted">
                    No products found for this order.
                  </p>

                ) : (

                  order.items.map((item, index) => (

                    <div
                      className="row align-items-center mb-3"
                      key={index}
                    >

                      <div className="col-md-2">

                        <img
                          src={item.image}
                          alt={item.productName}
                          className="img-fluid rounded"
                          style={{
                            height: "100px",
                            objectFit: "cover"
                          }}
                        />

                      </div>

                      <div className="col-md-10">

                        <h5>{item.productName}</h5>

                        <p>Price : ₹{item.price}</p>

                        <p>Quantity : {item.quantity}</p>

                      </div>

                    </div>

                  ))

                )
              }
            </div>

          ))

        )
      }

    </div>

  );
};

export default Orders;