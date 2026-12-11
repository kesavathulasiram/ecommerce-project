import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import AdminOrders from "./pages/AdminOrders";

import { Navigate } from "react-router-dom";
const App = () => {
  const user =
    JSON.parse(localStorage.getItem("user"));
  return (
    <BrowserRouter>
      <Navbar></Navbar>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/products"
          element={
            user?.role === "ADMIN"
              ? <Products />
              : <Navigate to="/" />
          }
        />
        <Route
          path="/dashboard"
          element={
            user?.role === "ADMIN"
              ? <Dashboard />
              : <Navigate to="/" />
          }
        />
        <Route
          path="/admin/orders"
          element={
            user?.role === "ADMIN"
              ? <AdminOrders />
              : <Navigate to="/" />
          }
        />
        <Route path="/cart" element={<Cart />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/product/:id" element={<ProductDetails />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;