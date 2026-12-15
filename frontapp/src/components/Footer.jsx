import { Link } from "react-router-dom";
 
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import TwitterIcon from "@mui/icons-material/Twitter";
import YouTubeIcon from "@mui/icons-material/YouTube";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
 
const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};
 
const perks = [
  {
    icon: <LocalShippingOutlinedIcon />,
    title: "Fast Delivery",
    text: "Quick and reliable shipping",
  },
  {
    icon: <VerifiedUserOutlinedIcon />,
    title: "Secure Payments",
    text: "Your data stays protected",
  },
  {
    icon: <AutorenewIcon />,
    title: "Easy Returns",
    text: "Simple, hassle-free process",
  },
  {
    icon: <SupportAgentIcon />,
    title: "Friendly Support",
    text: "Here whenever you need us",
  },
];
 
const Footer = () => {
  const user = getUser();
  const isAdmin = user?.role === "ADMIN";
 
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
 
  return (
    <footer className="site-footer">
      <div className="footer-perks">
        <div className="footer-inner footer-perks-grid">
          {perks.map((perk) => (
            <div className="footer-perk" key={perk.title}>
              <span className="footer-perk-icon">{perk.icon}</span>
              <div>
                <strong>{perk.title}</strong>
                <p>{perk.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
 
      <div className="footer-inner footer-grid">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            <ShoppingBagIcon />
            <span>E-Commerce</span>
          </Link>
          <p>
            Discover quality products at great prices, delivered to your
            doorstep with care.
          </p>
 
          <div className="footer-social">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">
              <FacebookIcon fontSize="small" />
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              <InstagramIcon fontSize="small" />
            </a>
            <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter">
              <TwitterIcon fontSize="small" />
            </a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube">
              <YouTubeIcon fontSize="small" />
            </a>
          </div>
        </div>
 
        <div className="footer-col">
          <h4>Shop</h4>
          <Link to="/">Home</Link>
          {user && !isAdmin && <Link to="/cart">My Cart</Link>}
          {user && !isAdmin && <Link to="/orders">My Orders</Link>}
        </div>
 
        <div className="footer-col">
          <h4>Account</h4>
          {user ? (
            <>
              <Link to="/profile">My Profile</Link>
              {isAdmin && <Link to="/dashboard">Dashboard</Link>}
              {isAdmin && <Link to="/products">Manage Products</Link>}
              {isAdmin && <Link to="/admin/orders">Manage Orders</Link>}
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Create Account</Link>
            </>
          )}
        </div>
 
        <div className="footer-col">
          <h4>Contact</h4>
          <span className="footer-text">support@ecommerce.com</span>
          <span className="footer-text">Coimbatore, Tamil Nadu</span>
          <span className="footer-text">Mon – Sat, 9 AM to 6 PM</span>
        </div>
      </div>
 
      <div className="footer-bottom">
        <div className="footer-inner footer-bottom-inner">
          <p>© {new Date().getFullYear()} E-Commerce. All Rights Reserved.</p>
 
          <button
            type="button"
            className="back-to-top"
            onClick={scrollToTop}
            aria-label="Back to top"
          >
            <KeyboardArrowUpIcon fontSize="small" />
            Back to top
          </button>
        </div>
      </div>
    </footer>
  );
};
 
export default Footer;
 