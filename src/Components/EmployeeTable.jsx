import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "motion/react";
import LottieAnimation from "./LottieAnimation";
import AnimatedIcon from "./AnimatedIcon";
import { getEmployeeAvatar } from "../utils/avatar";

gsap.registerPlugin(ScrollTrigger);

const STATUS_CLASS = {
  Active: "emp-status--active",
  "On Leave": "emp-status--leave",
  Inactive: "emp-status--inactive",
};

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

const EyeIcon = () => (
  <AnimatedIcon
    name="eye"
    size={16}
    fallback={
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
    }
  />
);
const PencilIcon = () => (
  <AnimatedIcon
    name="pencil"
    size={16}
    fallback={
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </svg>
    }
  />
);
const TrashIcon = () => (
  <AnimatedIcon
    name="trash-2"
    size={16}
    fallback={
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </svg>
    }
  />
);

function EmployeeTable({ employees, onDelete, onToggleAccess }) {
  const cardRef = useRef(null);

  // GSAP ScrollTrigger: the whole table animates in once as a single block (rows don't animate individually).
  // Cleanup restores full visibility, so an interrupted animation can never leave the table invisible.
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const tween = gsap.fromTo(
      el,
      { opacity: 0, y: 40, scale: 0.98 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.7,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
      }
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(el, { clearProps: "transform,opacity" });
    };
  }, []);

  return (
    <div className="table-container emp-table-card" ref={cardRef}>
      <table className="employee-table emp-table">
        <thead>
          <tr>
            <th>Employee Name &amp; Position</th>
            <th>Mail &amp; Phone</th>
            <th>Joining Date</th>
            <th>Status</th>
            <th>System Access</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {employees.map((employee) => {
            const avatar = getEmployeeAvatar(employee);
            const access = Boolean(employee.systemAccess);

            return (
              <tr key={employee.id} data-id={employee.id} className="emp-row">
                <td data-label="Employee">
                  <span className="emp-person">
                    <img
                      src={avatar.primary}
                      alt={employee.name}
                      className="emp-person-photo"
                      onError={(e) => {
                        if (e.currentTarget.dataset.fallback) return; // fallback already tried: stop (avoids an error loop)
                        e.currentTarget.dataset.fallback = "1";
                        e.currentTarget.src = avatar.fallback;
                      }}
                    />
                    <span className="emp-person-text">
                      <span className="emp-person-name">{employee.name}</span>
                      <span className="emp-person-role">{employee.jobTitle || "—"}</span>
                    </span>
                  </span>
                </td>

                <td data-label="Contact">
                  <span className="emp-contact">
                    <span className="emp-contact-mail">{employee.email}</span>
                    <span className="emp-contact-phone">{employee.phone || "—"}</span>
                  </span>
                </td>

                <td className="emp-date" data-label="Joining Date">{formatDate(employee.joiningDate)}</td>

                <td data-label="Status">
                  <span className={`emp-status ${STATUS_CLASS[employee.status] || STATUS_CLASS.Inactive}`}>
                    {employee.status}
                  </span>
                </td>

                <td data-label="System Access">
                  <span className="emp-access">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={access}
                      aria-label={`System access for ${employee.name}`}
                      className={`emp-switch ${access ? "on" : ""}`}
                      onClick={() => onToggleAccess(employee)}
                    >
                      <motion.span
                        layout
                        transition={{ type: "spring", stiffness: 520, damping: 32 }}
                        className="emp-switch-knob"
                      />
                    </button>
                    <span className="emp-access-label">{access ? "Enabled" : "Disabled"}</span>
                  </span>
                </td>

                <td data-label="Actions">
                  <div className="emp-actions">
                    <Link className="emp-icon-btn" data-icon="eye" to={`/employee/${employee.id}`} title="View" aria-label={`View ${employee.name}`}>
                      <EyeIcon />
                    </Link>
                    <Link className="emp-icon-btn" data-icon="edit" to={`/edit-employee/${employee.id}`} title="Edit" aria-label={`Edit ${employee.name}`}>
                      <PencilIcon />
                    </Link>
                    <button
                      type="button"
                      className="emp-icon-btn emp-icon-btn--danger"
                      data-icon="trash"
                      title="Delete"
                      aria-label={`Delete ${employee.name}`}
                      onClick={() => onDelete(employee.id)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}

          {employees.length === 0 && (
            <tr className="emp-empty-row">
              <td colSpan="6" style={{ textAlign: "center", padding: "26px", color: "var(--text-secondary)" }}>
                <LottieAnimation name="empty" size={120} className="lottie-center" />
                No matching employees found!
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default EmployeeTable;
