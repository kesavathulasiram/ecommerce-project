import { useState } from "react";
import API from "../services/api";
import { Link, useNavigate } from "react-router-dom";
import {
  FaEye,
  FaEyeSlash,
  FaEnvelope,
  FaLock,
  FaShoppingBag,
  FaCheckCircle,
  FaSignInAlt
} from "react-icons/fa";
 
import "../styles/pages.css";
 
const Login = () => {
 
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false);
 
  const handleSubmit = async (event) => {
    event.preventDefault();
 
    try {
 
      const response = await API.post("/login", {
        email,
        password
      });
 
      localStorage.setItem("user", JSON.stringify(response.data));
 
      alert("Login Successful");
 
      navigate("/");
 
      window.location.reload();
 
    } catch (error) {
 
      alert("Invalid Email or Password");
 
    }
  };
 
  return (
    <div className="ec-auth">
 
      <div className="ec-auth-shell">
 
        {/* Brand panel */}
        <aside className="ec-auth-side">
 
          <div className="ec-auth-brand">
            <span className="mark"><FaShoppingBag /></span>
            E-Commerce
          </div>
 
          <div>
            <h2>Welcome back to your store.</h2>
            <p>Sign in to continue shopping, manage your cart and follow your orders.</p>
          </div>
 
          <ul className="ec-auth-perks">
            <li><FaCheckCircle /> Track your orders in one place</li>
            <li><FaCheckCircle /> Fast and secure checkout</li>
            <li><FaCheckCircle /> Your cart is always saved</li>
          </ul>
 
        </aside>
 
        {/* Form panel */}
        <section className="ec-auth-panel">
 
          <div className="ec-auth-icon"><FaSignInAlt /></div>
 
          <h1>Login</h1>
          <p className="ec-auth-sub">Enter your details to access your account.</p>
 
          <form onSubmit={handleSubmit}>
 
            <div className="ec-field">
              <label className="ec-label" htmlFor="login-email">Email</label>
              <div className="ec-input-wrap">
                <span className="ec-input-icon"><FaEnvelope /></span>
                <input
                  id="login-email"
                  type="email"
                  className="ec-input"
                  placeholder="Enter Email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>
 
            <div className="ec-field">
              <label className="ec-label" htmlFor="login-password">Password</label>
              <div className="ec-input-wrap has-toggle">
                <span className="ec-input-icon"><FaLock /></span>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className="ec-input"
                  placeholder="Enter Password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="ec-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
 
            <button
              type="submit"
              className="ec-btn ec-btn-primary ec-btn-lg ec-btn-block"
            >
              Login
            </button>
 
          </form>
 
          <p className="ec-auth-switch">
            New here? <Link to="/register" className="ec-link">Create an account</Link>
          </p>
 
        </section>
 
      </div>
 
    </div>
  );
}
 
export default Login;
 