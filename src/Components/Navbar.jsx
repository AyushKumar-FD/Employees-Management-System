import { Link, NavLink, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import api, { getToken } from "../services/api";
import { motion } from "motion/react";
import { logout } from "../features/authSlice";
import ThemeCustomizer from "./ThemeCustomizer";
import AnimatedIcon from "./AnimatedIcon";

function Navbar({ onMenuClick }) {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const location = useLocation();

  function handleLogout() {
    // the subscription plan is deactivated when the admin logs out
    queryClient.setQueryData(["subscription"], { subscription: null, employeeLimit: 15 });
    const headers = { Authorization: `Bearer ${getToken()}` }; // sent explicitly: the token is cleared right below
    api.post("/subscription/deactivate", null, { headers }).catch(() => {});
    api.post("/auth/logout", null, { headers }).catch(() => {});
    dispatch(logout());
  }

  const pageNameMap = {
    "/dashboard": "Dashboard",
    "/employees": "Employees",
    "/add-employee": "Add Employee",
    "/subscription": "Subscription",
    "/notifications": "Notifications",
    "/help-center": "HR Help Center",
  };
  const currentLabel = pageNameMap[location.pathname] || "Employee Details";

  return (
    <header className="navbar gsap-navbar">
      <div className="breadcrumb-bar">
        <motion.button
          type="button"
          className="navbar-menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          whileTap={{ scale: 0.9 }}
        >
          <AnimatedIcon name="menu" size={20} fallback={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          } />
        </motion.button>
        <Link to="/dashboard" className="navbar-logo">
          EmployeeMS
        </Link>
        <span className="navbar-sep">›</span>
        <span className="breadcrumb-pill">{currentLabel}</span>

        <nav className="navbar-nav-links" aria-label="Primary Top Navigation">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `btn btn-sm ${isActive ? "btn-accent" : ""}`}
          >
            <span className="btn-text">Dashboard</span>
          </NavLink>
          <NavLink
            to="/employees"
            className={({ isActive }) => `btn btn-sm ${isActive ? "btn-accent" : ""}`}
          >
            <span className="btn-text">Employees</span>
          </NavLink>
          <NavLink
            to="/add-employee"
            className={({ isActive }) => `btn btn-sm ${isActive ? "btn-accent" : ""}`}
          >
            <span className="btn-text">+ Add Employee</span>
          </NavLink>
        </nav>
      </div>

      <div className="navbar-right">
        <ThemeCustomizer />

        {user ? (
          <>
            <span className="navbar-user-pill">
              Welcome, {user.name}
            </span>
            <button type="button" className="btn" onClick={handleLogout}>
              <span className="btn-text">Logout</span>
            </button>
          </>
        ) : (
          <Link className="btn" to="/login">
            <span className="btn-text">Login</span>
          </Link>
        )}
      </div>
    </header>
  );
}

export default Navbar;
