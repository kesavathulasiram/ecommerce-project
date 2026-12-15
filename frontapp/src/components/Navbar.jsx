import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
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
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import PersonAddRoundedIcon from "@mui/icons-material/PersonAddRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
 
import "./Navbar.css";
 
/* Must match the desktop breakpoint in Navbar.css (min-width: 1081px) */
const DESKTOP_QUERY = "(min-width: 1081px)";
 
const Navbar = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
 
  let user = null;
 
  try {
    user = JSON.parse(localStorage.getItem("user"));
  } catch {
    user = null;
  }
 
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
 
  const logout = () => {
    localStorage.removeItem("user");
    setOpen(false);
    navigate("/login");
    window.location.reload();
  };
 
  const links = [
    { label: "Home", path: "/", icon: <HomeRoundedIcon /> },
    ...(user?.role === "ADMIN"
      ? [
          { label: "Products", path: "/products", icon: <Inventory2RoundedIcon /> },
          { label: "Dashboard", path: "/dashboard", icon: <DashboardRoundedIcon /> },
          { label: "Admin Orders", path: "/admin/orders", icon: <ReceiptLongRoundedIcon /> }
        ]
      : user
      ? [
          { label: "Cart", path: "/cart", icon: <ShoppingCartRoundedIcon /> },
          { label: "Orders", path: "/orders", icon: <ReceiptLongRoundedIcon /> }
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
        <Link to="/" className="brand-link" aria-label="E-Commerce home">
          <span className="brand-icon">
            <ShoppingBagIcon />
          </span>
          <span className="brand-text">
            E<span>-Commerce</span>
          </span>
        </Link>
 
        {/* ---------- Desktop / laptop navigation ---------- */}
        <Box component="nav" className="desktop-nav" aria-label="Main navigation">
          <div className="nav-links">
            {links.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
 
          {user && (
            <div className="nav-user-section">
              <Link to="/profile" className="user-chip" title={displayName}>
                <span className="user-avatar">{initial}</span>
                <span className="user-meta">
                  <span className="user-greeting">Welcome back</span>
                  <span className="user-name">{displayName}</span>
                </span>
              </Link>
 
              <button
                type="button"
                className="logout-btn"
                onClick={logout}
                aria-label="Logout"
              >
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
                <span className="brand-icon">
                  <ShoppingBagIcon />
                </span>
                <Typography className="drawer-title">E-Commerce</Typography>
              </div>
              <IconButton
                className="drawer-close"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
              >
                <CloseRoundedIcon />
              </IconButton>
            </div>
 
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
 