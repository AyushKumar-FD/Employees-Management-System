import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import LottieAnimation from "../Components/LottieAnimation";
import api, { assetUrl } from "../services/api";
import { getEmployeeAvatar } from "../utils/avatar";

function EmployeeDetails() {
  const { id } = useParams();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["employee", id],
    queryFn: async () => {
      const response = await api.get(`/employees/${id}`);
      return response.data;
    },
  });

  if (isLoading) return <div className="status-banner"><LottieAnimation name="loader" size={84} /><h2>Loading employee details...</h2></div>;
  if (isError) return <div className="status-banner"><h2>Error loading employee details!</h2></div>;

  const avatar = getEmployeeAvatar(data);

  return (
    <>
      <div className="entity-header gsap-hero">
        <div className="entity-identity">
          <img
            src={avatar.primary}
            alt={data.name}
            className="entity-profile-photo"
            onError={(e) => {
              if (e.currentTarget.dataset.fallback) return; // fallback already tried: stop (avoids an error loop)
                        e.currentTarget.dataset.fallback = "1";
              e.currentTarget.src = avatar.fallback;
            }}
          />
          <div className="entity-title-group">
            <h1>{data.name}</h1>
            <div className="entity-meta-row">
              <span className="badge-certified">ID: #{String(data.id).padStart(2, "0")}</span>
              <span>{data.email}</span>
            </div>
          </div>
        </div>

        <div className="toolbar-actions">
          <Link className="btn btn-accent" to={`/edit-employee/${data.id}`}>
            Edit Employee
          </Link>

          <Link className="btn" to="/employees">
            Back to Employees
          </Link>
        </div>
      </div>

      <div className="surface-card gsap-scroll-card">
        <div className="details-grid">
          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">ID</div>
            <div className="detail-box-value">{data.id}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Name</div>
            <div className="detail-box-value">{data.name}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Email</div>
            <div className="detail-box-value">{data.email}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Phone</div>
            <div className="detail-box-value">{data.phone || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Username</div>
            <div className="detail-box-value">{data.username || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Website</div>
            <div className="detail-box-value">{data.website || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">City</div>
            <div className="detail-box-value">{data.city || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Job Title</div>
            <div className="detail-box-value">{data.jobTitle || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Employee Type</div>
            <div className="detail-box-value">{data.employeeType || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Department</div>
            <div className="detail-box-value">{data.department || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Work Location</div>
            <div className="detail-box-value">{data.workLocation || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Reporting Manager</div>
            <div className="detail-box-value">{data.manager || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Status</div>
            <div className="detail-box-value">{data.status}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Date of Joining</div>
            <div className="detail-box-value">{data.joiningDate || "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">System Access</div>
            <div className="detail-box-value">{data.systemAccess ? "Enabled" : "Disabled"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Salary</div>
            <div className="detail-box-value">{data.salary ? `${data.salary} / ${data.payFrequency}` : "—"}</div>
          </div>

          <div className="detail-box gsap-stagger">
            <div className="detail-box-label">Work Schedule</div>
            <div className="detail-box-value">{`${data.workSchedule} (${data.shiftStart} - ${data.shiftEnd})`}</div>
          </div>
        </div>

        {data.certifications?.length > 0 && (
          <div style={{ marginTop: "16px" }}>
            <div className="detail-box-label">Certifications</div>
            <div className="ef-chips">
              {data.certifications.map((c) => (
                <span className="ef-chip" key={c.url}>
                  <a href={assetUrl(c.url)} target="_blank" rel="noreferrer">{c.name}</a>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default EmployeeDetails;
