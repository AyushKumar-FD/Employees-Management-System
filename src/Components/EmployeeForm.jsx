import { useState, useRef, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import gsap from "gsap";
import api, { assetUrl } from "../services/api";
import { MotionButton } from "./MotionButton";
import AnimatedIcon from "./AnimatedIcon";

const STEPS = [
  { title: "Basic Information" },
  { title: "Employment Details" },
  { title: "Compensation" },
  { title: "Attendance" },
];

const EMPLOYEE_TYPES = [
  {
    value: "Full-Time",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="10" width="14" height="10" rx="3" />
        <path d="M8.5 10V8a3.5 3.5 0 0 1 7 0v2" />
      </svg>
    ),
  },
  {
    value: "Part-time",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="4" />
        <path d="M8.5 10h7M8.5 14h7" />
      </svg>
    ),
  },
  {
    value: "Contract",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </svg>
    ),
  },
];

const DEPARTMENTS = ["Product", "Design", "Engineering", "Marketing", "Sales", "Operations", "Finance", "HR", "Management"];
const LOCATIONS = ["Onsite", "Remote", "Hybrid"];
const STATUSES = ["Active", "On Leave", "Inactive"];
const PAY_FREQUENCIES = ["Monthly", "Bi-weekly", "Weekly"];
const SCHEDULES = ["Mon - Fri", "Mon - Sat", "Sun - Thu", "Shift based"];

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  name: "",
  email: "",
  phone: "",
  employeeType: "Full-Time",
  jobTitle: "",
  department: "",
  workLocation: "Hybrid",
  manager: "",
  status: "Active",
  joiningDate: today(),
  salary: "",
  payFrequency: "Monthly",
  workSchedule: "Mon - Fri",
  shiftStart: "09:00",
  shiftEnd: "17:00",
};

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Shrinks the chosen photo (max 640px, JPEG) so uploads stay small and fast
async function resizeImage(file, max = 640) {
  const src = await readAsDataUrl(file);
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.86);
}

// 12-point scalloped "seal" badge (green when reached, grey otherwise)
const SEAL_POINTS = Array.from({ length: 24 }, (_, i) => {
  const r = i % 2 === 0 ? 14 : 11.6;
  const a = (Math.PI * 2 * i) / 24 - Math.PI / 2;
  return `${(16 + r * Math.cos(a)).toFixed(2)},${(16 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

function StepBadge({ reached }) {
  const color = reached ? "#16a34a" : "#d4d4d8";
  return (
    <svg className="ef-seal" width="44" height="44" viewBox="0 0 32 32" aria-hidden="true">
      <polygon points={SEAL_POINTS} fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M10.5 16.4l3.6 3.6 7.4-7.6" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ChevronDown = () => (
  <svg className="ef-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

function Field({ label, error, children, className = "" }) {
  return (
    <div className={`ef-field ${className}`}>
      <label className="ef-label">{label}</label>
      {children}
      {error && <span className="ef-error">{error}</span>}
    </div>
  );
}

function Select({ value, onChange, children, invalid }) {
  return (
    <div className="ef-select-wrap">
      <select className={`ef-input ef-select ${invalid ? "invalid" : ""}`} value={value} onChange={onChange}>
        {children}
      </select>
      <ChevronDown />
    </div>
  );
}

function EmployeeForm({ mode = "add", initial, onSubmit, onCancel, isSubmitting, serverError }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => ({ ...EMPTY, ...(initial ? pickFields(initial) : {}) }));
  const [errors, setErrors] = useState({});

  // Photo: `upload` is a newly chosen image (data URL); `removed` marks deleting the stored one
  const [photoPreview, setPhotoPreview] = useState(() => (initial?.photo ? assetUrl(initial.photo) : ""));
  const [photoUpload, setPhotoUpload] = useState(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);

  const [existingCerts, setExistingCerts] = useState(() => initial?.certifications || []);
  const [newCerts, setNewCerts] = useState([]);
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);

  const rootRef = useRef(null);
  const bodyRef = useRef(null);
  const prevStep = useRef(0);
  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const lineRefs = useRef([]);

  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => (await api.get("/employees")).data,
  });

  const managers = useMemo(() => {
    const names = (employees || []).filter((e) => e.id !== initial?.id).map((e) => e.name);
    return Array.from(new Set(names));
  }, [employees, initial?.id]);

  function pickFields(emp) {
    const out = {};
    Object.keys(EMPTY).forEach((k) => {
      if (emp[k] !== undefined && emp[k] !== null) out[k] = emp[k];
    });
    return out;
  }

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }

  /* ---------------------------- GSAP animations --------------------------- */

  // Card entrance (header, stepper, footer cascade in)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".ef-anim-in",
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: "power3.out", clearProps: "transform,opacity" }
      );
      gsap.fromTo(
        ".ef-seal",
        { scale: 0, rotation: -60 },
        { scale: 1, rotation: 0, duration: 0.55, stagger: 0.09, delay: 0.25, ease: "back.out(2)", clearProps: "transform" }
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  // Step content slide + connector line fill
  useEffect(() => {
    const dir = step >= prevStep.current ? 1 : -1;
    prevStep.current = step;
    if (bodyRef.current) {
      gsap.fromTo(
        bodyRef.current.children,
        { x: dir * 26, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.38, stagger: 0.05, ease: "power2.out", clearProps: "transform,opacity" }
      );
    }
    lineRefs.current.forEach((el, i) => {
      if (!el) return;
      const target = i < step ? 100 : i === step ? 45 : 0;
      gsap.to(el, { width: `${target}%`, duration: 0.55, ease: "power2.inOut" });
    });
  }, [step]);

  function shake() {
    if (rootRef.current) {
      gsap.fromTo(
        rootRef.current.querySelector(".ef-card"),
        { x: -8 },
        { x: 0, duration: 0.45, ease: "elastic.out(1, 0.3)", clearProps: "transform" }
      );
    }
  }

  /* ------------------------------ validation ------------------------------ */
  function validateStep(i) {
    const e = {};
    if (i === 0) {
      if (!form.name.trim()) e.name = "Full name is required";
      if (!EMAIL_RE.test(form.email.trim())) e.email = "Enter a valid email address";
    }
    if (i === 1) {
      if (!form.jobTitle.trim()) e.jobTitle = "Job title is required";
      if (!form.department) e.department = "Select a department";
      if (!form.joiningDate) e.joiningDate = "Select the joining date";
    }
    return e;
  }

  function goTo(target) {
    if (target <= step) return setStep(target);
    // moving forward: every step in between must be valid
    for (let i = step; i < target; i++) {
      const e = validateStep(i);
      if (Object.keys(e).length) {
        setStep(i);
        setErrors(e);
        shake();
        return;
      }
    }
    setErrors({});
    setStep(target);
  }

  function handleNext() {
    goTo(Math.min(step + 1, STEPS.length - 1));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (step < STEPS.length - 1) return handleNext();

    for (let i = 0; i < 2; i++) {
      const errs = validateStep(i);
      if (Object.keys(errs).length) {
        setStep(i);
        setErrors(errs);
        shake();
        return;
      }
    }

    const payload = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      jobTitle: form.jobTitle.trim(),
      newCertifications: newCerts,
    };
    if (photoUpload) payload.photo = photoUpload;
    else if (photoRemoved) payload.photo = null;
    if (mode === "edit") payload.certifications = existingCerts;
    onSubmit(payload);
  }

  /* ------------------------------- uploads -------------------------------- */
  async function handlePhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFileError("Please choose an image file (JPG, PNG or WEBP) for the photo.");
      return;
    }
    try {
      const dataUrl = await resizeImage(file);
      setPhotoUpload({ name: file.name.replace(/\.[^.]+$/, "") + ".jpg", dataUrl });
      setPhotoPreview(dataUrl);
      setPhotoRemoved(false);
      setFileError("");
      requestAnimationFrame(() => {
        gsap.fromTo(".ef-photo-circle", { scale: 0.8 }, { scale: 1, duration: 0.5, ease: "back.out(2.2)", clearProps: "transform" });
      });
    } catch {
      setFileError("That image could not be read. Try a different file.");
    }
  }

  function removePhoto() {
    setPhotoPreview("");
    setPhotoUpload(null);
    setPhotoRemoved(Boolean(initial?.photo));
  }

  async function addCertFiles(fileList) {
    const accepted = [];
    for (const file of Array.from(fileList || [])) {
      const okType = /^(application\/pdf|image\/(jpeg|png))$/.test(file.type);
      if (!okType) {
        setFileError(`"${file.name}" is not supported. Use PDF, JPG or PNG.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setFileError(`"${file.name}" is larger than 8 MB.`);
        continue;
      }
      accepted.push({ name: file.name, dataUrl: await readAsDataUrl(file) });
    }
    if (accepted.length) {
      setFileError("");
      setNewCerts((c) => [...c, ...accepted]);
      requestAnimationFrame(() => {
        gsap.fromTo(".ef-chip:last-child", { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2)", clearProps: "transform,opacity" });
      });
    }
  }

  /* -------------------------------- render -------------------------------- */
  const isLast = step === STEPS.length - 1;
  const title = mode === "edit" ? "Edit Employee" : "Add Employee";
  const subtitle =
    mode === "edit" ? "Update this employee's details and photo." : "Effortlessly onboard new employees with key job details.";

  return (
    <div className="ef-wrap" ref={rootRef}>
      <form className="ef-card gsap-scroll-card" onSubmit={handleSubmit} noValidate>
        <div className="ef-header ef-anim-in">
          <div>
            <h2 className="ef-title">{title}</h2>
            <p className="ef-subtitle">{subtitle}</p>
          </div>
          <button type="button" className="ef-close" onClick={onCancel} aria-label="Close">
            <AnimatedIcon name="x" size={18} fallback={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            } />
          </button>
        </div>

        {/* Stepper */}
        <ol className="ef-stepper ef-anim-in">
          {STEPS.map((s, i) => (
            <li key={s.title} className="ef-step">
              <button type="button" className="ef-step-btn" onClick={() => goTo(i)} aria-current={i === step ? "step" : undefined}>
                <StepBadge reached={i <= step} />
                <span className="ef-step-num">Step {i + 1}</span>
                <span className="ef-step-title">{s.title}</span>
              </button>
              {i < STEPS.length - 1 && (
                <span className="ef-line" aria-hidden="true">
                  <span className="ef-line-fill" ref={(el) => (lineRefs.current[i] = el)} />
                </span>
              )}
            </li>
          ))}
        </ol>

        {serverError && <div className="ef-banner">{serverError}</div>}
        {fileError && <div className="ef-banner">{fileError}</div>}

        <div className="ef-body" ref={bodyRef} key={step}>
          {step === 0 && (
            <>
              <div className="ef-photo-row">
                <div className="ef-photo-circle">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Employee preview" />
                  ) : (
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5" />
                    </svg>
                  )}
                </div>
                <div className="ef-photo-actions">
                  <span className="ef-label">Employee Photo</span>
                  <div className="ef-photo-btns">
                    <MotionButton type="button" className="ef-btn ef-btn-ghost" onClick={() => photoInputRef.current?.click()}>
                      {photoPreview ? "Change photo" : "Upload photo"}
                    </MotionButton>
                    {photoPreview && (
                      <MotionButton type="button" className="ef-btn ef-btn-ghost ef-danger" onClick={removePhoto}>
                        Remove
                      </MotionButton>
                    )}
                  </div>
                  <span className="ef-hint">JPG, PNG or WEBP. It is resized automatically.</span>
                  <input ref={photoInputRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
                </div>
              </div>

              <Field label="Full Name" error={errors.name}>
                <input className={`ef-input ${errors.name ? "invalid" : ""}`} type="text" placeholder="e.g. Sarah Saad" value={form.name} onChange={(e) => set("name", e.target.value)} autoFocus />
              </Field>

              <div className="ef-grid-2">
                <Field label="Email" error={errors.email}>
                  <input className={`ef-input ${errors.email ? "invalid" : ""}`} type="email" placeholder="name@company.com" value={form.email} onChange={(e) => set("email", e.target.value)} />
                </Field>
                <Field label="Phone">
                  <input className="ef-input" type="tel" placeholder="+966 561234567" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                </Field>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <Field label="Employee Type">
                <div className="ef-type-row" role="radiogroup" aria-label="Employee type">
                  {EMPLOYEE_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={form.employeeType === t.value}
                      className={`ef-type ${form.employeeType === t.value ? "active" : ""}`}
                      onClick={() => set("employeeType", t.value)}
                    >
                      <span className="ef-type-icon">{t.icon}</span>
                      <span className="ef-type-label">{t.value}</span>
                      <span className="ef-radio" />
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Job Title" error={errors.jobTitle}>
                <input className={`ef-input ${errors.jobTitle ? "invalid" : ""}`} type="text" placeholder="e.g. Product Designer" value={form.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} />
              </Field>

              <div className="ef-grid-2">
                <Field label="Department" error={errors.department}>
                  <Select value={form.department} onChange={(e) => set("department", e.target.value)} invalid={errors.department}>
                    <option value="">Select department</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Work Location">
                  <Select value={form.workLocation} onChange={(e) => set("workLocation", e.target.value)}>
                    {LOCATIONS.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Reporting Manager">
                <Select value={form.manager} onChange={(e) => set("manager", e.target.value)}>
                  <option value="">No manager</option>
                  {form.manager && !managers.includes(form.manager) && <option>{form.manager}</option>}
                  {managers.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </Select>
              </Field>

              <div className="ef-grid-2">
                <Field label="Employee Status">
                  <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
                    {STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Date of Joining" error={errors.joiningDate}>
                  <input className={`ef-input ${errors.joiningDate ? "invalid" : ""}`} type="date" value={form.joiningDate} onChange={(e) => set("joiningDate", e.target.value)} />
                </Field>
              </div>

              <Field label="Import Certification">
                <div
                  className={`ef-drop ${dragging ? "dragging" : ""}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    addCertFiles(e.dataTransfer.files);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInputRef.current?.click()}
                >
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 3H8a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8z" />
                    <path d="M14 3v5h5M12 11v6M9 14h6" />
                  </svg>
                  <p className="ef-drop-title">Drop File Here or Click to browse</p>
                  <p className="ef-drop-sub">Accepted Files types: PDF (Recommended), JPG, PNG</p>
                  <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple hidden onChange={(e) => { addCertFiles(e.target.files); e.target.value = ""; }} />
                </div>

                {(existingCerts.length > 0 || newCerts.length > 0) && (
                  <div className="ef-chips">
                    {existingCerts.map((c) => (
                      <span className="ef-chip" key={c.url}>
                        <a href={assetUrl(c.url)} target="_blank" rel="noreferrer">{c.name}</a>
                        <button type="button" aria-label={`Remove ${c.name}`} onClick={() => setExistingCerts((l) => l.filter((x) => x.url !== c.url))}>×</button>
                      </span>
                    ))}
                    {newCerts.map((c, i) => (
                      <span className="ef-chip" key={`${c.name}-${i}`}>
                        <span>{c.name}</span>
                        <button type="button" aria-label={`Remove ${c.name}`} onClick={() => setNewCerts((l) => l.filter((_, j) => j !== i))}>×</button>
                      </span>
                    ))}
                  </div>
                )}
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <div className="ef-grid-2">
                <Field label="Salary">
                  <input className="ef-input" type="number" min="0" step="any" placeholder="e.g. 5000" value={form.salary} onChange={(e) => set("salary", e.target.value)} />
                </Field>
                <Field label="Pay Frequency">
                  <Select value={form.payFrequency} onChange={(e) => set("payFrequency", e.target.value)}>
                    {PAY_FREQUENCIES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </Select>
                </Field>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <Field label="Work Schedule">
                <Select value={form.workSchedule} onChange={(e) => set("workSchedule", e.target.value)}>
                  {SCHEDULES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <div className="ef-grid-2">
                <Field label="Shift Start">
                  <input className="ef-input" type="time" value={form.shiftStart} onChange={(e) => set("shiftStart", e.target.value)} />
                </Field>
                <Field label="Shift End">
                  <input className="ef-input" type="time" value={form.shiftEnd} onChange={(e) => set("shiftEnd", e.target.value)} />
                </Field>
              </div>
            </>
          )}
        </div>

        <div className="ef-footer ef-anim-in">
          <MotionButton type="button" className="ef-btn ef-btn-ghost" onClick={onCancel}>
            Cancel
          </MotionButton>
          {step > 0 && (
            <MotionButton type="button" className="ef-btn ef-btn-ghost" onClick={() => setStep(step - 1)}>
              Back
            </MotionButton>
          )}
          {isLast ? (
            <MotionButton type="submit" className="ef-btn ef-btn-primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : mode === "edit" ? "Save Changes" : "Submit"}
            </MotionButton>
          ) : (
            <MotionButton type="submit" className="ef-btn ef-btn-primary">
              Next
            </MotionButton>
          )}
        </div>
      </form>
    </div>
  );
}

export default EmployeeForm;
