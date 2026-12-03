import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion, AnimatePresence } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import AnimatedIcon from "./AnimatedIcon";
import AdminProfileModal, { DEFAULT_ADMIN } from "./AdminProfileModal";
import useMediaQuery from "../hooks/useMediaQuery";
import useSubscription from "../hooks/useSubscription";
import useInbox, { useInboxLive } from "../hooks/useInbox";

// Below this width the sidebar becomes a slide-in drawer (opened from the navbar menu button)
const DRAWER_QUERY = "(max-width: 1024px)";

function Sidebar({ mobileOpen = false, onMobileClose }) {
  const [collapsedPref, setIsCollapsed] = useState(false);
  const isMobile = useMediaQuery(DRAWER_QUERY);
  const isCollapsed = collapsedPref && !isMobile;

  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const res = await api.get("/employees");
      return res.data;
    },
  });

  const totalEmployees = employees?.length ?? 10;
  const { unreadCount, conversations } = useInbox(employees); // unread messages from employees (Notifications)
  useInboxLive(employees, conversations); // new messages arrive over time and when employees are added / edited
  const { employeeLimit, subscription, plan } = useSubscription(); // plan feature: employee cap (null = unlimited)
  const user = useSelector((state) => state.auth.user);
  const [profileOpen, setProfileOpen] = useState(false);
  const adminName = user?.profileEdited ? user.name : DEFAULT_ADMIN.name;
  const adminPhoto = user?.photo || DEFAULT_ADMIN.photo;

  // Team Roster Overview follows the purchased plan
  const filledFolders = employeeLimit === null ? Math.min(5, Math.ceil(totalEmployees / 20)) : Math.min(5, Math.ceil((totalEmployees / employeeLimit) * 5));

  return (
    <>
    <AnimatePresence>
      {isMobile && mobileOpen && (
        <motion.div
          className="sidebar-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onMobileClose}
        />
      )}
    </AnimatePresence>

    <motion.aside
      className={`sidebar ${isCollapsed ? "sidebar--collapsed" : ""} ${isMobile && mobileOpen ? "sidebar--open" : ""}`}
      initial={false}
      animate={isMobile ? { x: mobileOpen ? 0 : "-105%" } : { x: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      inert={isMobile && !mobileOpen ? true : undefined}
      onClick={(e) => {
        if (isMobile && e.target.closest("a")) onMobileClose?.();
      }}
    >
      <div className="sidebar-top-stack">
        {/* Brand Row + Top-Right Collapse Toggle Icon */}
        <div className="sidebar-brand gsap-sidebar-item">
          {!isCollapsed && (
            <div className="brand-left">
              <span className="brand-logo-sq">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 2L14.8 8.5L21.5 9.2L16.4 13.8L17.9 20.5L12 16.9L6.1 20.5L7.6 13.8L2.5 9.2L9.2 8.5L12 2Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <span className="brand-title-text">EmpPro</span>
            </div>
          )}

          <button
            type="button"
            className="sidebar-collapse-icon"
            title={isMobile ? "Close menu" : isCollapsed ? "Expand Sidebar" : "Collapse Sidebar (Icons Only)"}
            aria-label={isMobile ? "Close menu" : "Toggle Sidebar"}
            onClick={() => (isMobile ? onMobileClose?.() : setIsCollapsed((prev) => !prev))}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <line x1="9" y1="4" x2="9" y2="20" />
            </svg>
          </button>
        </div>

        {/* Search Box (Hidden in Icons-Only mode) */}
        {!isCollapsed && (
          <div className="sidebar-search-box gsap-sidebar-item">
            <span className="search-left-label">
              <AnimatedIcon name="search" size={14} fallback={
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.5" y2="16.5" />
              </svg>
              } />
              <span>Search...</span>
            </span>
            <span className="kbd-tag">⌘F</span>
          </div>
        )}

        {/* Primary Menu */}
        <nav className="sidebar-links">
          <NavLink
            to="/dashboard"
            title="Dashboard"
            className={({ isActive }) => `sidebar-link gsap-sidebar-item ${isActive ? "active" : ""}`}
          >
            <span className="sidebar-link-left">
              <AnimatedIcon name="layout-dashboard" size={17} className="sb-icon" fallback={
                <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              } />
              {!isCollapsed && <span>Dashboard</span>}
            </span>
          </NavLink>

          <NavLink
            to="/employees"
            title="Employees"
            className={({ isActive }) => `sidebar-link gsap-sidebar-item ${isActive ? "active" : ""}`}
          >
            <span className="sidebar-link-left">
              <AnimatedIcon name="users" size={17} className="sb-icon" fallback={
                <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
              </svg>
              } />
              {!isCollapsed && <span>Employees</span>}
            </span>
            {!isCollapsed && <span className="sb-count">{totalEmployees}/{employeeLimit ?? "∞"}</span>}
          </NavLink>

          <NavLink
            to="/add-employee"
            title="Add Employee"
            className={({ isActive }) => `sidebar-link gsap-sidebar-item ${isActive ? "active" : ""}`}
          >
            <span className="sidebar-link-left">
              <AnimatedIcon name="plus" size={17} className="sb-icon" fallback={
                <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="16" y1="11" x2="22" y2="11" />
              </svg>
              } />
              {!isCollapsed && <span>Add Employee</span>}
            </span>
            {!isCollapsed && <span className="sb-pill-new">New</span>}
          </NavLink>

          <NavLink to="/dashboard" title="Payroll Analytics" className="sidebar-link gsap-sidebar-item">
            <span className="sidebar-link-left">
              <AnimatedIcon name="chart-column" size={17} className="sb-icon" fallback={
                <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              } />
              {!isCollapsed && <span>Payroll Analytics</span>}
            </span>
          </NavLink>

          <NavLink to="/employees?view=departments" title="Performance Reports" className="sidebar-link gsap-sidebar-item">
            <span className="sidebar-link-left">
              <AnimatedIcon name="file-text" size={17} className="sb-icon" fallback={
                <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              } />
              {!isCollapsed && <span>Performance Reports</span>}
            </span>
          </NavLink>
        </nav>

        <div className="sidebar-divider" />

        {/* Secondary Group */}
        <nav className="sidebar-links">
          <NavLink to="/employees" title="Departments" className="sidebar-link gsap-sidebar-item">
            <span className="sidebar-link-left">
              <AnimatedIcon name="house" size={17} className="sb-icon" fallback={
                <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
              } />
              {!isCollapsed && <span>Departments</span>}
            </span>
            {!isCollapsed && <span className="sb-count">8</span>}
          </NavLink>

          <NavLink to="/employees" title="Staff Directory" className="sidebar-link gsap-sidebar-item">
            <span className="sidebar-link-left">
              <AnimatedIcon name="folder" size={17} className="sb-icon" fallback={
                <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <circle cx="9" cy="10" r="2" />
                <path d="M15 8h2" />
                <path d="M15 12h2" />
                <path d="M7 16h10" />
              </svg>
              } />
              {!isCollapsed && <span>Staff Directory</span>}
            </span>
            {!isCollapsed && <span className="sb-count">{totalEmployees}</span>}
          </NavLink>
        </nav>
      </div>

      {/* Bottom Stack */}
      <div className="sidebar-bottom-stack">
        <div className="sidebar-links">
          <NavLink to="/help-center" title="HR Help Center" className={({ isActive }) => `sidebar-link gsap-sidebar-item ${isActive ? "active" : ""}`}>
            <span className="sidebar-link-left">
              <AnimatedIcon name="circle-question-mark" size={17} className="sb-icon" fallback={
                <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              } />
              {!isCollapsed && <span>HR Help Center</span>}
            </span>
          </NavLink>

          <NavLink
            to="/notifications"
            title={`Notifications (${unreadCount})`}
            className={({ isActive }) => `sidebar-link gsap-sidebar-item ${isActive ? "active" : ""}`}
          >
            <span className="sidebar-link-left">
              <AnimatedIcon name="bell" size={17} className="sb-icon sb-bell" fallback={
                <svg className="sb-icon sb-bell" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              } />
              {!isCollapsed && <span>Notifications</span>}
            </span>
            {!isCollapsed && unreadCount > 0 && <span className="nav-badge-solid">{unreadCount}</span>}
          </NavLink>

          <NavLink
            to="/subscription"
            title="Subscription"
            className={({ isActive }) => `sidebar-link gsap-sidebar-item ${isActive ? "active" : ""}`}
          >
            <span className="sidebar-link-left">
              <svg className="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2.5" />
                <path d="M2 10h20M6 15h4" />
              </svg>
              {!isCollapsed && <span>Subscription</span>}
            </span>
            {!isCollapsed && <span className="sb-pill-new">Pro</span>}
          </NavLink>

          <div
            className="sidebar-link gsap-sidebar-item"
            title={`${adminName} – edit profile`}
            role="button"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onClick={() => setProfileOpen(true)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setProfileOpen(true))}
          >
            <span className="sidebar-link-left">
              <img src={adminPhoto} alt="HR Admin" className="sb-profile-thumb" />
              {!isCollapsed && (
                <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{adminName}</span>
              )}
            </span>
          </div>
        </div>

        {!isCollapsed && (
          <div className="sidebar-footer-card gsap-sidebar-item">
            <div style={{ fontWeight: 600, fontSize: "12.5px", color: "var(--text-primary)" }}>
              Team Roster Overview
            </div>
            <p>
              {employeeLimit === null
                ? `${totalEmployees} employees · unlimited seats`
                : `${totalEmployees} of ${employeeLimit} active seats filled`}
            </p>
            {subscription && (
              <p className="roster-plan">
                {plan.name} plan{subscription.addons?.length ? ` + ${subscription.addons.map((x) => x.name).join(", ")}` : ""}
              </p>
            )}

            <div className="folder-strip">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={`mini-folder ${i < filledFolders ? "filled" : "empty"}`}>
                  {i < filledFolders ? "📁" : "📂"}
                </span>
              ))}
            </div>

            <NavLink to="/add-employee" className="btn btn-sm" style={{ width: "100%", justifyContent: "center" }}>
              <span className="btn-text">Manage Team 🚀</span>
            </NavLink>
          </div>
        )}
      </div>
    </motion.aside>
    <AnimatePresence>
      {profileOpen && <AdminProfileModal user={user} canEdit={Boolean(subscription)} onClose={() => setProfileOpen(false)} />}
    </AnimatePresence>
    </>
  );
}

export default Sidebar;
