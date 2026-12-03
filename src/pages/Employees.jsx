import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import api from "../services/api";
import EmployeeTable from "../Components/EmployeeTable";
import { motion, AnimatePresence } from "motion/react";
import LottieAnimation from "../Components/LottieAnimation";
import AnimatedIcon from "../Components/AnimatedIcon";
import CompanyProfitLossChart from "../Components/CompanyProfitLossChart";
import { MotionButton, MotionLink } from "../Components/MotionButton";

const DROPDOWN_MOTION = {
  initial: { opacity: 0, y: -6, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -6, scale: 0.97 },
  transition: { duration: 0.16, ease: "easeOut" },
};

function Employees() {
  const [search, setSearch] = useState("");
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("All"); // status filter
  const [sortBy, setSortBy] = useState("id-asc");
  const [openMenu, setOpenMenu] = useState(null); // "filter" | "sort" | null

  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const response = await api.get("/employees");
      return response.data;
    },
  });

  // PATCH: toggle System Access (optimistic so the switch responds instantly)
  const accessMutation = useMutation({
    mutationFn: async ({ id, systemAccess }) => {
      const response = await api.patch(`/employees/${id}`, { systemAccess });
      return response.data;
    },
    onMutate: async ({ id, systemAccess }) => {
      await queryClient.cancelQueries({ queryKey: ["employees"] });
      const previous = queryClient.getQueryData(["employees"]);
      queryClient.setQueryData(["employees"], (old = []) =>
        old.map((e) => (e.id === id ? { ...e, systemAccess } : e))
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(["employees"], context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["employees"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (employeeId) => {
      const response = await api.delete(`/employees/${employeeId}`);
      return response.data;
    },
    onSuccess: () => {
      alert("Employee deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const statuses = ["All", "Active", "On Leave", "Inactive"];

  const processedEmployees = useMemo(() => {
    if (!data) return [];
    let list = data.filter((employee) => {
      const matchesSearch =
        employee.name.toLowerCase().includes(search.toLowerCase()) ||
        employee.email.toLowerCase().includes(search.toLowerCase()) ||
        (employee.jobTitle || "").toLowerCase().includes(search.toLowerCase()) ||
        (employee.phone || "").toLowerCase().includes(search.toLowerCase());

      const matchesStatus = selectedStatus === "All" || employee.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      if (sortBy === "name-desc") return b.name.localeCompare(a.name);
      if (sortBy === "date-desc") return (b.joiningDate || "").localeCompare(a.joiningDate || "");
      if (sortBy === "id-desc") return Number(b.id) - Number(a.id);
      return Number(a.id) - Number(b.id);
    });

    return list;
  }, [data, search, selectedStatus, sortBy]);

  function handleDelete(employeeId) {
    if (window.confirm("Are you sure you want to delete this employee?")) {
      deleteMutation.mutate(employeeId);
    }
  }

  function handleExportCsv() {
    const rows = [
      ["ID", "Name", "Job Title", "Email", "Phone", "Joining Date", "Status", "System Access"],
      ...processedEmployees.map((e) => [e.id, e.name, e.jobTitle, e.email, e.phone, e.joiningDate, e.status, e.systemAccess ? "Enabled" : "Disabled"]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "employees-list.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) return <div className="status-banner"><LottieAnimation name="loader" size={84} /><h2>Loading employees...</h2></div>;
  if (isError) return <div className="status-banner"><h2>Error fetching employees!</h2>
        <p>The backend is not reachable. Start it with <code>npm run server</code> (or just use <code>npm run dev</code>).</p></div>;

  return (
    <>
      <div className="entity-header gsap-hero">
        <div className="entity-identity">
          <div className="entity-avatar-box">EM</div>
          <div className="entity-title-group">
            <h1>All Employees</h1>
            <div className="entity-meta-row">
              <span className="badge-certified">● Active Directory</span>
              <span>Showing {processedEmployees.length} team members</span>
            </div>
          </div>
        </div>
      </div>

      <CompanyProfitLossChart />

      {/* Table Action Bar matching image: All employees v | Filter | Sort | Search | Export | + Add New */}
      <div className="toolbar-row gsap-scroll-card" style={{ position: "relative", zIndex: 25 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "14px" }}>
          <span>▤ All employees</span>
          {selectedStatus !== "All" && (
            <span className="nav-badge" onClick={() => setSelectedStatus("All")} style={{ cursor: "pointer" }}>
              Status: {selectedStatus} ✕
            </span>
          )}
        </div>

        <div className="toolbar-actions">
          {showSearchInput && (
            <input
              className="input-control"
              type="text"
              placeholder="Search name, email, role, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          )}

          {/* Working Filter Dropdown */}
          <div style={{ position: "relative" }}>
            <MotionButton
              type="button"
              className="btn"
              onClick={() => setOpenMenu((m) => (m === "filter" ? null : "filter"))}
            >
              <span><AnimatedIcon name="list-filter" size={14} fallback="☰" /> Filter</span>
              {selectedStatus !== "All" && <span className="nav-badge">1</span>}
            </MotionButton>

            <AnimatePresence>
            {openMenu === "filter" && (
              <motion.div className="dropdown-card" {...DROPDOWN_MOTION}>
                <div className="dropdown-title">Filter by Status</div>
                {statuses.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`dropdown-item ${selectedStatus === status ? "active" : ""}`}
                    onClick={() => {
                      setSelectedStatus(status);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{status}</span>
                    {selectedStatus === status && <span>✓</span>}
                  </button>
                ))}
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          {/* Working Sort Dropdown */}
          <div style={{ position: "relative" }}>
            <MotionButton
              type="button"
              className="btn"
              onClick={() => setOpenMenu((m) => (m === "sort" ? null : "sort"))}
            >
              <span>⇅ Sort</span>
            </MotionButton>

            <AnimatePresence>
            {openMenu === "sort" && (
              <motion.div className="dropdown-card" {...DROPDOWN_MOTION}>
                <div className="dropdown-title">Sort Employees</div>
                {[
                  { id: "id-asc", label: "ID: Low to High" },
                  { id: "id-desc", label: "ID: High to Low" },
                  { id: "name-asc", label: "Name: A → Z" },
                  { id: "name-desc", label: "Name: Z → A" },
                  { id: "date-desc", label: "Newest joined" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`dropdown-item ${sortBy === opt.id ? "active" : ""}`}
                    onClick={() => {
                      setSortBy(opt.id);
                      setOpenMenu(null);
                    }}
                  >
                    <span>{opt.label}</span>
                    {sortBy === opt.id && <span>✓</span>}
                  </button>
                ))}
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          <MotionButton
            type="button"
            className="btn"
            onClick={() => setShowSearchInput((s) => !s)}
          >
            <AnimatedIcon name="search" size={14} fallback="🔍" /> Search
          </MotionButton>

          <MotionButton type="button" className="btn" onClick={handleExportCsv}>
            <AnimatedIcon name="download" size={14} fallback="⭱" /> Export
          </MotionButton>

          <MotionLink className="btn btn-accent" to="/add-employee">
            + Add New
          </MotionLink>
        </div>
      </div>

      <EmployeeTable
        employees={processedEmployees}
        onDelete={handleDelete}
        onToggleAccess={(employee) =>
          accessMutation.mutate({ id: employee.id, systemAccess: !employee.systemAccess })
        }
      />
    </>
  );
}

export default Employees;
