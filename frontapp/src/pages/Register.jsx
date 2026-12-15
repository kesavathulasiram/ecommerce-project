import { useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import {
  FaEye,
  FaEyeSlash,
  FaUser,
  FaEnvelope,
  FaLock,
  FaShoppingBag,
  FaCheckCircle,
  FaUserPlus
} from "react-icons/fa";
 
import "../styles/pages.css";
 
const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong"];
 
// UI-only password strength hint (does not affect registration)
const getStrength = (pwd) => {
  if (!pwd) return 0;
 
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++;
 
  return Math.max(1, score);
};
 
const Register = () => {
 
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
 
  const strength = getStrength(password);
 
  const handleSubmit = async (event) => {
    event.preventDefault();
 
    const user = {
      name: name,
      email: email,
      password: password
    };
 
    try {
 
      const response = await API.post("/register", user);
 
      alert("Registration Successful");
 
      console.log(response.data);
 
      setName("");
      setEmail("");
      setPassword("");
 
    } catch (error) {
 
      console.log(error);
 
      alert("Registration Failed");
 
    }
  }
 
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
            <h2>Join E-Commerce today.</h2>
            <p>Create your free account and start shopping in just a few seconds.</p>
          </div>
 
          <ul className="ec-auth-perks">
            <li><FaCheckCircle /> Quick and easy sign up</li>
            <li><FaCheckCircle /> Add products to your cart and check out</li>
            <li><FaCheckCircle /> View and manage all your orders</li>
          </ul>
 
        </aside>
 
        {/* Form panel */}
        <section className="ec-auth-panel">
 
          <div className="ec-auth-icon"><FaUserPlus /></div>
 
          <h1>Register</h1>
          <p className="ec-auth-sub">Fill in your details to create an account.</p>
 
          <form onSubmit={handleSubmit}>
 
            <div className="ec-field">
              <label className="ec-label" htmlFor="reg-name">Name</label>
              <div className="ec-input-wrap">
                <span className="ec-input-icon"><FaUser /></span>
                <input
                  id="reg-name"
                  type="text"
                  className="ec-input"
                  placeholder="Enter Name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            </div>
 
            <div className="ec-field">
              <label className="ec-label" htmlFor="reg-email">Email</label>
              <div className="ec-input-wrap">
                <span className="ec-input-icon"><FaEnvelope /></span>
                <input
                  id="reg-email"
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
              <label className="ec-label" htmlFor="reg-password">Password</label>
              <div className="ec-input-wrap has-toggle">
                <span className="ec-input-icon"><FaLock /></span>
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  className="ec-input"
                  placeholder="Enter Password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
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
 
              {password && (
                <div className="ec-strength">
                  <div className="ec-strength-bars">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className={n <= strength ? `on lvl-${strength}` : ""}
                      />
                    ))}
                  </div>
                  <small>{STRENGTH_LABELS[strength]}</small>
                </div>
              )}
            </div>
 
            <button
              type="submit"
              className="ec-btn ec-btn-success ec-btn-lg ec-btn-block"
            >
              Register
            </button>
 
          </form>
 
          <p className="ec-auth-switch">
            Already have an account? <Link to="/login" className="ec-link">Login</Link>
          </p>
 
        </section>
 
      </div>
 
    </div>
  );
}
 
export default Register;
 