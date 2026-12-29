import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API, { getErrorMessage } from "../services/api";
import { logout as logoutUser } from "../services/auth";
import { updateStoredUser } from "../services/session";
import useUser from "../hooks/useUser";
import PhoneSection from "../components/PhoneSection";
import AccountVerification from "../components/AccountVerification";

import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";

import "../styles/pages.css";

const Profile = () => {
  const navigate = useNavigate();
  const user = useUser();

  const [name, setName] = useState(user?.name || "");
  const [nameMessage, setNameMessage] = useState({ type: "", text: "" });
  const [savingName, setSavingName] = useState(false);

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

  const logout = async () => {
    await logoutUser();
    navigate("/login");
  };

  const saveName = async (event) => {
    event.preventDefault();
    setNameMessage({ type: "", text: "" });

    if (!name.trim()) {
      setNameMessage({ type: "danger", text: "Name is required" });
      return;
    }

    try {
      setSavingName(true);

      const response = await API.put("/users/me", { name: name.trim() });

      updateStoredUser(response.data);
      setNameMessage({ type: "success", text: "Your name was updated" });
    } catch (error) {
      setNameMessage({ type: "danger", text: getErrorMessage(error, "Could not update your name") });
    } finally {
      setSavingName(false);
    }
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

                {!isAdmin && (
                  <Link to="/wishlist" className="ec-btn ec-btn-ghost">
                    <FavoriteBorderRoundedIcon />
                    Wishlist
                  </Link>
                )}

                <button className="ec-btn ec-btn-danger" onClick={logout}>
                  <LogoutIcon />
                  Logout
                </button>

              </div>

            </div>

            <div className="ec-profile-card">

              <h3>Edit name</h3>

              <form className="ec-form-stack" onSubmit={saveName}>
                <label className="ec-label" htmlFor="profile-name">Full name</label>
                <input
                  id="profile-name"
                  className="ec-input"
                  value={name}
                  maxLength={80}
                  onChange={(event) => setName(event.target.value)}
                />

                {nameMessage.text && (
                  <div className={`ec-alert ec-alert-${nameMessage.type}`} role="status">{nameMessage.text}</div>
                )}

                <button type="submit" className="ec-btn ec-btn-primary" disabled={savingName}>
                  {savingName ? "Saving..." : "Save name"}
                </button>
              </form>

            </div>

            
          </div>

        </div>

        <AccountVerification />

        <PhoneSection />

      </div>
    </div>
  );
};

export default Profile;
