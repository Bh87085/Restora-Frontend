import { NavLink } from "react-router-dom";

// Tab bar shared by the admin pages.
export default function AdminNav() {
  const tab = ({ isActive }) => `adminnav__tab${isActive ? " adminnav__tab--active" : ""}`;
  return (
    <nav className="adminnav" aria-label="Admin sections">
      <NavLink to="/admin/dashboard" className={tab}>Dashboard</NavLink>
      <NavLink to="/admin/orders" className={tab}>Orders</NavLink>
      <NavLink to="/admin/payments" className={tab}>Payments</NavLink>
      <NavLink to="/admin/menu" className={tab}>Menu</NavLink>
      <NavLink to="/admin/staff" className={tab}>Staff</NavLink>
      <NavLink to="/admin/tables" className={tab}>Tables</NavLink>
    </nav>
  );
}
