import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "./features/authSlice";
import { MotionConfig, motion } from "motion/react";

import Sidebar from "./Components/Sidebar";
import Navbar from "./Components/Navbar";
import useGsapScrollAnimations from "./hooks/useGsapScrollAnimations";
import useLenis, { getLenis } from "./hooks/useLenis";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Employee from "./pages/Employees";
import EditEmployee from "./pages/EditEmployee";
import AddEmployee from "./pages/AddEmployee";
import Subscription from "./pages/Subscription";
import Notifications from "./pages/Notifications";
import HelpCenter from "./pages/HelpCenter";
import Employeedetails from "./pages/EmployeeDetails";

function App() {
  const shellRef = useRef(null);
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();

  // the server rejected the session (expired / signed out elsewhere) -> back to the login page
  useEffect(() => {
    const onUnauthorized = () => dispatch(logout());
    window.addEventListener("emp:unauthorized", onUnauthorized);
    return () => window.removeEventListener("emp:unauthorized", onUnauthorized);
  }, [dispatch]);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useGsapScrollAnimations(shellRef, `${location.pathname}-${Boolean(user)}`);
  useLenis(location.pathname);

  // Freeze page scrolling while the mobile menu is open
  useEffect(() => {
    if (!mobileNavOpen) return;
    getLenis()?.stop();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      getLenis()?.start();
      document.body.style.overflow = previous;
    };
  }, [mobileNavOpen]);

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="app-frame" ref={shellRef}>
      <div className="app-window">
        <Sidebar mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />

        <div className="main-workspace">
          <Navbar onMenuClick={() => setMobileNavOpen(true)} />

          <main className="page-content">
            <motion.div
              key={location.pathname}
              className="page-transition"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/login" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/employees" element={<Employee />} />
              <Route path="/add-employee" element={<AddEmployee />} />
              <Route path="/subscription" element={<Subscription />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/help-center" element={<HelpCenter />} />
              <Route path="/employee/:id" element={<Employeedetails />} />
              <Route path="/edit-employee/:id" element={<EditEmployee />} />
            </Routes>
            </motion.div>
          </main>
        </div>
      </div>
    </div>
    </MotionConfig>
  );
}

export default App;
