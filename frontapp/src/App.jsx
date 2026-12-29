import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ToastHost from "./components/ToastHost";
import ConfirmHost from "./components/ConfirmHost";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import OrderDetails from "./pages/OrderDetails";
import Wishlist from "./pages/Wishlist";
import Dashboard from "./pages/Dashboard";
import AdminOrders from "./pages/AdminOrders";
import Checkout from "./pages/Checkout";
import Profile from "./pages/Profile";
import VerifyEmail from "./pages/VerifyEmail";
import Contact from "./pages/Contact";
import Policy from "./pages/Policy";
import Addresses from "./pages/Addresses";
import Notifications from "./pages/Notifications";
import Support from "./pages/Support";
import AdminInventory from "./pages/admin/AdminInventory";
import AdminCoupons from "./pages/admin/AdminCoupons";
import AdminReturns from "./pages/admin/AdminReturns";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminSupport from "./pages/admin/AdminSupport";
import AdminReports from "./pages/admin/AdminReports";

import useUser from "./hooks/useUser";
import { WishlistProvider } from "./context/WishlistContext";
import { getUser } from "./services/session";
import { refreshSession } from "./services/api";
import theme from "./theme";
import "./styles/pages.css";
import "./styles/shop.css";
import "./App.css";

/* Scrolls to the top whenever the route changes */
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
};

/* Navbar, routes and footer. Lives inside the router so it can read the current path. */
const AppRoutes = () => {
  const user = useUser();
  const { pathname } = useLocation();
  const isAdmin = user?.role === "ADMIN";
  const isCustomer = Boolean(user) && !isAdmin;

  return (
    <div className="app-shell">
      <Navbar />

      <main className="app-main">
        {/* Keyed by path so every page plays its entrance animation on navigation */}
        <div className="route-stage" key={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<Navigate to="/login" replace />} />
            <Route path="/reset-password" element={<Navigate to="/login" replace />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/about" element={<Policy page="about" />} />
            <Route path="/privacy-policy" element={<Policy page="privacy" />} />
            <Route path="/terms" element={<Policy page="terms" />} />
            <Route path="/shipping-policy" element={<Policy page="shipping" />} />
            <Route path="/return-policy" element={<Policy page="returns" />} />

            <Route path="/product/:id" element={<ProductDetails />} />

            <Route
              path="/products"
              element={isAdmin ? <Products /> : <Navigate to="/" />}
            />

            <Route
              path="/dashboard"
              element={isAdmin ? <Dashboard /> : <Navigate to="/" />}
            />

            <Route
              path="/admin/orders"
              element={isAdmin ? <AdminOrders /> : <Navigate to="/" />}
            />

            <Route
              path="/cart"
              element={isCustomer ? <Cart /> : <Navigate to={user ? "/" : "/login"} />}
            />

            <Route
              path="/wishlist"
              element={isCustomer ? <Wishlist /> : <Navigate to={user ? "/" : "/login"} />}
            />

            <Route
              path="/checkout"
              element={isCustomer ? <Checkout /> : <Navigate to="/" />}
            />

            <Route
              path="/orders"
              element={isCustomer ? <Orders /> : <Navigate to={user ? "/" : "/login"} />}
            />

            <Route
              path="/orders/:orderId"
              element={user ? <OrderDetails /> : <Navigate to="/login" />}
            />

            <Route
              path="/profile"
              element={user ? <Profile /> : <Navigate to="/login" />}
            />

            <Route
              path="/admin/inventory"
              element={isAdmin ? <AdminInventory /> : <Navigate to="/" />}
            />

            <Route
              path="/admin/coupons"
              element={isAdmin ? <AdminCoupons /> : <Navigate to="/" />}
            />

            <Route
              path="/admin/returns"
              element={isAdmin ? <AdminReturns /> : <Navigate to="/" />}
            />

            <Route
              path="/admin/customers"
              element={isAdmin ? <AdminCustomers /> : <Navigate to="/" />}
            />

            <Route
              path="/admin/support"
              element={isAdmin ? <AdminSupport /> : <Navigate to="/" />}
            />

            <Route
              path="/admin/reports"
              element={isAdmin ? <AdminReports /> : <Navigate to="/" />}
            />

            <Route
              path="/addresses"
              element={user ? <Addresses /> : <Navigate to="/login" />}
            />

            <Route
              path="/notifications"
              element={user ? <Notifications /> : <Navigate to="/login" />}
            />

            <Route
              path="/support"
              element={user ? <Support /> : <Navigate to="/login" />}
            />

            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </main>

      <Footer />
    </div>
  );
};

const App = () => {
  /*
   * After a page reload the in-memory access token is gone. If a profile is remembered, quietly get a
   * new token from the HttpOnly refresh cookie. If the cookie has expired the session is cleared and the
   * route guards below send the visitor to the login page.
   */
  useEffect(() => {
    if (getUser()) {
      refreshSession().catch(() => {});
    }
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <BrowserRouter>
        <WishlistProvider>
          <ScrollToTop />
          <AppRoutes />
          <ToastHost />
          <ConfirmHost />
        </WishlistProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
