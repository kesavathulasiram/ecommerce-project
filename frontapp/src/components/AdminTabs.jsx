import { NavLink } from "react-router-dom";

const TABS = [
  ["/dashboard", "Dashboard"],
  ["/admin/reports", "Reports"],
  ["/admin/orders", "Orders"],
  ["/products", "Products"],
  ["/admin/inventory", "Inventory"],
  ["/admin/returns", "Returns & refunds"],
  ["/admin/coupons", "Coupons"],
  ["/admin/customers", "Customers"],
  ["/admin/support", "Support"],
];

/** Shared navigation strip at the top of every admin page (scrolls sideways on small screens). */
const AdminTabs = () => (
  <nav className="ec-tabs" aria-label="Admin sections">
    {TABS.map(([path, label]) => (
      <NavLink key={path} to={path} className={({ isActive }) => `ec-tab ${isActive ? "active" : ""}`}>
        {label}
      </NavLink>
    ))}
  </nav>
);

export default AdminTabs;
