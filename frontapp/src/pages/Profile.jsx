 
import { Link, useNavigate } from "react-router-dom";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
 
import "../styles/pages.css";
 
const Profile = () => {
  const navigate = useNavigate();
 
  let user = null;
 
  try {
    user = JSON.parse(localStorage.getItem("user"));
  } catch {
    user = null;
  }
 
  if (!user) {
    return (
      <div className="ec-page">
        <div className="ec-container">
          <div className="ec-empty">
            <span className="ec-empty-icon">🔒</span>
            <h3>Please Login First</h3>
            <p>Sign in to view your profile and account details.</p>
            <Link to="/login" className="ec-btn ec-btn-primary">Go to Login</Link>
          </div>
        </div>
      </div>
    );
  }
 
  const logout = () => {
    localStorage.removeItem("user");
    navigate("/login");
    window.location.reload();
  };
 
  const initial = (user.name || "U").trim().charAt(0).toUpperCase() || "U";
  const isAdmin = user.role === "ADMIN";
 
  return (
    <div className="ec-page">
      <div className="ec-container">
 
        <div className="ec-profile">
 
          <div className="ec-profile-cover">
            <div className="ec-avatar-xl">{initial}</div>
            <h1>{user.name}</h1>
            <span className="ec-badge ec-badge-delivered" style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}>
              {user.role || "CUSTOMER"}
            </span>
          </div>
 
          <div className="ec-profile-body">
 
            <div className="ec-profile-card">
 
              <h3>Personal Information</h3>
 
              <div className="ec-info-row">
                <span className="ec-info-icon"><PersonRoundedIcon /></span>
                <div>
                  <small>Full Name</small>
                  <strong>{user.name}</strong>
                </div>
              </div>
 
              <div className="ec-info-row">
                <span className="ec-info-icon"><EmailRoundedIcon /></span>
                <div>
                  <small>Email Address</small>
                  <strong>{user.email}</strong>
                </div>
              </div>
 
              <div className="ec-info-row">
                <span className="ec-info-icon"><BadgeRoundedIcon /></span>
                <div>
                  <small>Account Type</small>
                  <strong>{user.role || "USER"}</strong>
                </div>
              </div>
 
              <div className="ec-profile-actions">
 
                <Link
                  to={isAdmin ? "/dashboard" : "/orders"}
                  className="ec-btn ec-btn-primary"
                >
                  <ShoppingBagIcon />
                  {isAdmin ? "Admin Dashboard" : "My Orders"}
                </Link>
 
                {!isAdmin && (
                  <Link to="/cart" className="ec-btn ec-btn-ghost">
                    <ShoppingCartRoundedIcon />
                    My Cart
                  </Link>
                )}
 
                <button className="ec-btn ec-btn-danger" onClick={logout}>
                  <LogoutIcon />
                  Logout
                </button>
 
              </div>
 
            </div>
 
          </div>
 
        </div>
 
      </div>
    </div>
  );
};
 
export default Profile;
 