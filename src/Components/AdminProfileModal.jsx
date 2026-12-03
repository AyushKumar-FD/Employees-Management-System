import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { updateProfile } from "../features/authSlice";
import { MotionButton } from "./MotionButton";

export const DEFAULT_ADMIN = {
  name: "Aarav Sharma",
  photo: "https://randomuser.me/api/portraits/women/44.jpg",
  jobTitle: "HR Admin",
  phone: "",
};

// Centre-crops the chosen image to a small square so it fits comfortably in localStorage
function resizePhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const size = 192;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const side = Math.min(img.width, img.height);
      canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    img.src = url;
  });
}

// Admin profile editor – opens over a blurred page. Editing needs an active subscription plan.
function AdminProfileModal({ user, canEdit, onClose }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: user?.profileEdited ? user.name : DEFAULT_ADMIN.name,
    email: user?.email || "",
    phone: user?.phone ?? DEFAULT_ADMIN.phone,
    jobTitle: user?.jobTitle ?? DEFAULT_ADMIN.jobTitle,
    photo: user?.photo || DEFAULT_ADMIN.photo,
  });
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
    setSaved(false);
  };

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setErrors((x) => ({ ...x, photo: "Choose an image file" }));
    try {
      const photo = await resizePhoto(file);
      setForm((f) => ({ ...f, photo }));
      setErrors((x) => ({ ...x, photo: undefined }));
      setSaved(false);
    } catch (err) {
      setErrors((x) => ({ ...x, photo: err.message }));
    }
  }

  function save(e) {
    e.preventDefault();
    if (!canEdit) return;
    const found = {};
    if (!form.name.trim()) found.name = "Name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = "Enter a valid email address";
    if (form.phone && !/^[+\d][\d\s()-]{5,19}$/.test(form.phone.trim())) found.phone = "Enter a valid phone number";
    setErrors(found);
    if (Object.keys(found).length) return;
    dispatch(
      updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        jobTitle: form.jobTitle.trim(),
        photo: form.photo,
      })
    );
    setSaved(true);
  }

  return createPortal(
    <motion.div
      className="ap-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      data-lenis-prevent
    >
      <motion.form
        className="ap-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Admin profile"
        onSubmit={save}
        initial={{ opacity: 0, y: 36, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
      >
        <button type="button" className="ap-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <h3 className="ap-title">Admin Profile</h3>
        <p className="ap-sub">{canEdit ? "Update your details and save." : "Your details are shown below."}</p>

        {!canEdit && (
          <div className="ap-lock">
            <span>🔒 Editing your profile is available after you purchase a subscription plan.</span>
            <button
              type="button"
              className="btn btn-sm btn-accent"
              onClick={() => {
                onClose();
                navigate("/subscription");
              }}
            >
              <span className="btn-text">View plans</span>
            </button>
          </div>
        )}

        <div className="ap-photo-row">
          <img src={form.photo} alt="Admin" className="ap-photo" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
          <div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
            <button type="button" className="btn btn-sm" disabled={!canEdit} onClick={() => fileRef.current?.click()}>
              <span className="btn-text">Change photo</span>
            </button>
            {errors.photo && <small className="ap-error">{errors.photo}</small>}
          </div>
        </div>

        <label className="ap-field">
          <span>Full name</span>
          <input value={form.name} onChange={set("name")} disabled={!canEdit} maxLength={60} />
          {errors.name && <small className="ap-error">{errors.name}</small>}
        </label>
        <label className="ap-field">
          <span>Email address</span>
          <input type="email" value={form.email} onChange={set("email")} disabled={!canEdit} maxLength={80} />
          {errors.email && <small className="ap-error">{errors.email}</small>}
        </label>
        <div className="ap-two">
          <label className="ap-field">
            <span>Phone</span>
            <input value={form.phone} onChange={set("phone")} disabled={!canEdit} placeholder="+91 98765 43210" maxLength={20} />
            {errors.phone && <small className="ap-error">{errors.phone}</small>}
          </label>
          <label className="ap-field">
            <span>Job title</span>
            <input value={form.jobTitle} onChange={set("jobTitle")} disabled={!canEdit} maxLength={40} />
          </label>
        </div>

        <div className="ap-actions">
          {saved && (
            <motion.span className="ap-saved" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
              ✓ Profile saved
            </motion.span>
          )}
          <button type="button" className="btn" onClick={onClose}>
            <span className="btn-text">Close</span>
          </button>
          <MotionButton type="submit" className="btn btn-accent" disabled={!canEdit}>
            <span className="btn-text">Save changes</span>
          </MotionButton>
        </div>
      </motion.form>
    </motion.div>,
    document.body
  );
}

export default AdminProfileModal;
