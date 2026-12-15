import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
 
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
 
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import Dashboard from "./pages/Dashboard";
import AdminOrders from "./pages/AdminOrders";
import Checkout from "./pages/Checkout";
import Profile from "./pages/Profile";
import "./App.css";
 
const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};
 
/* Scrolls to the top whenever the route changes */
const ScrollToTop = () => {
  const { pathname } = useLocation();
 
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);
 
  return null;
};
 
const App = () => {
  const user = getUser();
 
  return (
    <BrowserRouter>
      <ScrollToTop />
 
      <div className="app-shell">
        <Navbar />
 
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
 
            <Route path="/product/:id" element={<ProductDetails />} />
 
            <Route
              path="/products"
              element={user?.role === "ADMIN" ? <Products /> : <Navigate to="/" />}
            />
 
            <Route
              path="/dashboard"
              element={user?.role === "ADMIN" ? <Dashboard /> : <Navigate to="/" />}
            />
 
            <Route
              path="/admin/orders"
              element={user?.role === "ADMIN" ? <AdminOrders /> : <Navigate to="/" />}
            />
 
            <Route
              path="/cart"
              element={user ? <Cart /> : <Navigate to="/login" />}
            />
 
            <Route
              path="/checkout"
              element={user && user.role !== "ADMIN" ? <Checkout /> : <Navigate to="/" />}
            />
 
            <Route
              path="/orders"
              element={user && user.role !== "ADMIN" ? <Orders /> : <Navigate to="/login" />}
            />
 
            <Route
              path="/profile"
              element={user ? <Profile /> : <Navigate to="/login" />}
            />
 
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
 
        <Footer />
      </div>
    </BrowserRouter>
  );
};
 
export default App;
 