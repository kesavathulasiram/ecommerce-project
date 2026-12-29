import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import PersonAddRoundedIcon from "@mui/icons-material/PersonAddRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import WarehouseRoundedIcon from "@mui/icons-material/WarehouseRounded";
import SearchGlyph from "./SearchGlyph";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

import useUser from "../hooks/useUser";
import { CART_CHANGED_EVENT } from "../utils/notify";
import useApi from "../hooks/useApi";
import Brand from "./Brand";
import { logout as logoutUser } from "../services/auth";

import "./Navbar.css";

/* Must match the desktop breakpoint in Navbar.css (min-width: 1081px) */
const DESKTOP_QUERY = "(min-width: 1081px)";

/* Categories the navbar search can be limited to (same names as the homepage filters) */
const SEARCH_SCOPES = ["All", "Electronics", "Fashion", "Shoes", "Accessories", "Home", "Furniture"];

const Navbar = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [term, setTerm] = useState("");
  const [scope, setScope] = useState("All");
  const [drawerTerm, setDrawerTerm] = useState("");

  const user = useUser();
  const isCustomer = Boolean(user) && user.role !== "ADMIN";

  const { data: unread } = useApi("/notifications/unread-count", {
    initial: { count: 0 },
    enabled: Boolean(user),
    refreshKey: `${user?.id || ""}${pathname}`
  });

  // Live cart count from the server (sum of quantities). Only customers have a cart.
  const { data: cartItems, reload: reloadCart } = useApi("/cart/my", {
    initial: [],
    enabled: isCustomer,
    refreshKey: `${user?.id || ""}${pathname}`
  });

  const cartCount = Array.isArray(cartItems)
    ? cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
    : 0;

  /* Recount the cart whenever any page changes it */
  useEffect(() => {
    window.addEventListener(CART_CHANGED_EVENT, reloadCart);
    return () => window.removeEventListener(CART_CHANGED_EVENT, reloadCart);
  }, [reloadCart]);

  /* Elevate the bar after the page scrolls */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Close the drawer automatically if the screen grows to desktop size
     (e.g. rotating a tablet or resizing a browser window) */
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const handleChange = (e) => {
      if (e.matches) setOpen(false);
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  const logout = async () => {
    setOpen(false);
    await logoutUser();
    navigate("/login");
  };

  const submitSearch = (event, value, scopeName = "All") => {
    event.preventDefault();
    const query = value.trim();
    setOpen(false);

    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (scopeName !== "All") params.set("category", scopeName);

    const search = params.toString();
    navigate(search ? `/?${search}#products` : "/");
  };

  const links = [
    { label: "Home", path: "/", icon: <HomeRoundedIcon /> },
    ...(user?.role === "ADMIN"
      ? [
          { label: "Products", path: "/products", icon: <Inventory2RoundedIcon /> },
          { label: "Dashboard", path: "/dashboard", icon: <DashboardRoundedIcon /> },
          { label: "Orders", path: "/admin/orders", icon: <ReceiptLongRoundedIcon /> },
          { label: "Inventory", path: "/admin/inventory", icon: <WarehouseRoundedIcon /> },
          { label: "Reports", path: "/admin/reports", icon: <BarChartRoundedIcon /> }
        ]
      : user
      ? [
          { label: "Cart", path: "/cart", icon: <ShoppingCartRoundedIcon />, badge: cartCount },
          { label: "Wishlist", path: "/wishlist", icon: <FavoriteBorderRoundedIcon /> },
          { label: "Orders", path: "/orders", icon: <ReceiptLongRoundedIcon /> },
          {
            label: "Alerts",
            path: "/notifications",
            icon: <NotificationsNoneRoundedIcon />,
            badge: unread?.count || 0
          }
        ]
      : []),
    ...(user ? [{ label: "Profile", path: "/profile", icon: <PersonRoundedIcon /> }] : []),
    ...(!user
      ? [
          { label: "Login", path: "/login", icon: <LoginRoundedIcon /> },
          { label: "Register", path: "/register", icon: <PersonAddRoundedIcon /> }
        ]
      : [])
  ];

  const displayName = user?.name || "User";
  const initial = displayName.trim().charAt(0).toUpperCase() || "U";

  return (
    <AppBar
      position="sticky"
      elevation={0}
      className={`main-navbar ${scrolled ? "is-scrolled" : ""}`}
    >
      <Toolbar className="navbar-toolbar" disableGutters>
        {/* ---------- Brand ---------- */}
        <Link to="/" className="brand-link" aria-label="SKP Shopping home">
          <Brand tone="light" size={42} />
        </Link>

        {/* ---------- Desktop / laptop navigation ---------- */}
        <Box component="nav" className="desktop-nav" aria-label="Main navigation">
          <div className="nav-links">
            {links.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                data-label={link.label}
                aria-label={link.badge > 0 ? `${link.label}, ${link.badge} new` : link.label}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="nav-icon-wrap" aria-hidden="true">
                  {link.icon}
                  {link.badge > 0 && (
                    <span className="nav-count-badge">{link.badge > 99 ? "99+" : link.badge}</span>
                  )}
                </span>
                <span className="nav-link-label">{link.label}</span>
              </NavLink>
            ))}
          </div>

          <form className="nav-search" role="search" onSubmit={(e) => submitSearch(e, term, scope)}>
            <select
              className="nav-search-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              aria-label="Search in category"
            >
              {SEARCH_SCOPES.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
            <button type="submit" className="nav-search-submit" aria-label="Search products"><SearchGlyph size={18} /></button>
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search"
              aria-label="Search products"
              maxLength={120}
            />
          </form>

          {user && (
            <div className="nav-user-section">
              <Link to="/profile" className="user-chip" title={displayName}>
                <span className="user-avatar">{initial}</span>
                <span className="user-meta">
                  <span className="user-greeting">Welcome back</span>
                  <span className="user-name">{displayName}</span>
                </span>
              </Link>

              <button type="button" className="logout-btn" onClick={logout} aria-label="Logout">
                <LogoutRoundedIcon fontSize="small" />
                <span className="logout-label">Logout</span>
              </button>
            </div>
          )}
        </Box>

        {/* ---------- Mobile / tablet hamburger ---------- */}
        <IconButton
          className="mobile-menu-button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation menu"
          aria-haspopup="true"
          aria-expanded={open}
        >
          <MenuIcon />
        </IconButton>

        {/* ---------- Mobile / tablet drawer ---------- */}
        <Drawer
          anchor="right"
          open={open}
          onClose={() => setOpen(false)}
          className="mobile-drawer-root"
        >
          <Box className="mobile-drawer" role="presentation">
            <div className="drawer-header">
              <div className="drawer-brand">
                <Brand tone="light" size={36} />
              </div>
              <IconButton
                className="drawer-close"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
              >
                <CloseRoundedIcon />
              </IconButton>
            </div>

            <form className="drawer-search" role="search" onSubmit={(e) => submitSearch(e, drawerTerm)}>
              <SearchGlyph size={18} />
              <input
                type="search"
                value={drawerTerm}
                onChange={(e) => setDrawerTerm(e.target.value)}
                placeholder="Search"
                aria-label="Search products"
                maxLength={120}
              />
              <button type="submit" aria-label="Search">
                <ArrowForwardRoundedIcon fontSize="small" />
              </button>
            </form>

            {user && (
              <div className="drawer-user">
                <span className="user-avatar large">{initial}</span>
                <div className="drawer-user-info">
                  <span className="user-greeting">Welcome back</span>
                  <Typography className="drawer-user-name">{displayName}</Typography>
                </div>
              </div>
            )}

            <List className="drawer-list" component="nav" aria-label="Mobile navigation">
              {links.map((link, index) => (
                <ListItemButton
                  key={link.path}
                  component={NavLink}
                  to={link.path}
                  end={link.path === "/"}
                  onClick={() => setOpen(false)}
                  className="drawer-link"
                  style={{ "--i": index }}
                >
                  <ListItemIcon className="drawer-link-icon">{link.icon}</ListItemIcon>
                  <ListItemText primary={link.label} />
                  {link.badge > 0 && <span className="drawer-badge">{link.badge > 99 ? "99+" : link.badge}</span>}
                </ListItemButton>
              ))}
            </List>

            {user && (
              <button type="button" className="drawer-logout" onClick={logout}>
                <LogoutRoundedIcon fontSize="small" />
                <span>Logout</span>
              </button>
            )}
          </Box>
        </Drawer>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
