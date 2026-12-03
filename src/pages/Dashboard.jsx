import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import CompanyProfitLossChart from "../Components/CompanyProfitLossChart";
import AnimatedNumber from "../Components/AnimatedNumber";

function Dashboard() {
  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const response = await api.get("/employees");
      return response.data;
    },
  });

  const totalCount = employees?.length ?? 10;

  return (
    <>
      <div className="entity-header gsap-hero">
        <div className="entity-identity">
          <div className="entity-avatar-box">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2L14.8 8.5L21.5 9.2L16.4 13.8L17.9 20.5L12 16.9L6.1 20.5L7.6 13.8L2.5 9.2L9.2 8.5L12 2Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <div className="entity-title-group">
            <h1>Executive Dashboard</h1>
            <div className="entity-meta-row">
              <span className="badge-certified">🏅 Verified Org</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <img
                  src="https://randomuser.me/api/portraits/women/44.jpg"
                  alt="Manager"
                  style={{ width: "20px", height: "20px", borderRadius: "50%", objectFit: "cover" }}
                />
                Aarav Sharma
              </span>
              <span>• Live Analytics Overview</span>
            </div>
          </div>
        </div>

        <div className="kpi-meters">
          <div className="kpi-meter-item">
            <div className="meter-bar-track">
              <div className="meter-bar-fill" style={{ height: "54%", background: "var(--profit-line)" }} />
            </div>
            <div>
              <div className="meter-label">Profit</div>
              <div className="meter-value">5.3 <span>/ 10</span></div>
            </div>
          </div>

          <div className="kpi-meter-item">
            <div className="meter-bar-track">
              <div className="meter-bar-fill" style={{ height: "26%", background: "var(--loss-line)" }} />
            </div>
            <div>
              <div className="meter-label">Loss</div>
              <div className="meter-value">2.4 <span>/ 10</span></div>
            </div>
          </div>

          <div className="kpi-meter-item">
            <div className="meter-bar-track">
              <div className="meter-bar-fill" style={{ height: "78%", background: "var(--accent)" }} />
            </div>
            <div>
              <div className="meter-label">Team</div>
              <div className="meter-value">7.8 <span>/ 10</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Continuous Animated Profit & Loss Chart */}
      <CompanyProfitLossChart />

      {/* Overview Cards (No Employee List/Table on Dashboard) */}
      <div
        className="dashboard-summary-grid gsap-scroll-card"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "14px",
        }}
      >
        <div className="surface-card gsap-stagger" style={{ padding: "18px" }}>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: 600 }}>
            TOTAL WORKFORCE
          </div>
          <div style={{ fontSize: "26px", fontWeight: 700, margin: "6px 0", color: "var(--text-primary)" }}>
            <AnimatedNumber value={totalCount} /> / 15
          </div>
          <Link className="btn btn-sm" to="/employees">
            <span className="btn-text">Open Employees Directory →</span>
          </Link>
        </div>

        <div className="surface-card gsap-stagger" style={{ padding: "18px" }}>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: 600 }}>
            MONTHLY NET PROFIT
          </div>
          <div style={{ fontSize: "26px", fontWeight: 700, margin: "6px 0", color: "var(--profit-line)" }}>
            +$9,292
          </div>
          <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>+14.2% growth vs last cycle</span>
        </div>

        <div className="surface-card gsap-stagger" style={{ padding: "18px" }}>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: 600 }}>
            HIRING CAPACITY
          </div>
          <div style={{ fontSize: "26px", fontWeight: 700, margin: "6px 0", color: "var(--text-primary)" }}>
            <AnimatedNumber value={Math.max(0, 15 - totalCount)} /> Open Seats
          </div>
          <Link className="btn btn-sm btn-accent" to="/add-employee">
            <span className="btn-text">+ Add Employee</span>
          </Link>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
