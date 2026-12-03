import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { getEmployeeAvatar } from "../utils/avatar";
import { CATEGORIES, formatStamp } from "../hooks/useInbox";
import AIcon from "./AnimIcons";

export function Avatar({ employee, size = 28 }) {
  const { primary, fallback } = getEmployeeAvatar(employee);
  return (
    <img
      className="nt-avatar"
      src={primary}
      alt={employee.name}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      onError={(e) => {
        if (e.currentTarget.dataset.fb !== "1") {
          e.currentTarget.dataset.fb = "1";
          e.currentTarget.src = fallback;
        }
      }}
    />
  );
}

export const NtIcon = ({ name, size }) => <AIcon name={name} size={size} />;

/* ------------------------------ thread panel ------------------------------ */
export function ThreadPanel({ conv, actions, onClose }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const bodyRef = useRef(null);
  const { employee } = conv;

  useEffect(() => {
    if (conv.unread) actions.setRead(conv.id, true); // opening a message marks it as read
  }, [conv.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [conv.thread.length]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function send() {
    const msg = text.trim();
    if (!msg) return;
    actions.reply(conv.id, msg);
    setText("");
  }

  const snooze = (hours) => {
    const until = hours === "tomorrow" ? new Date(new Date().setHours(33, 0, 0, 0)).getTime() : Date.now() + hours * 3600e3;
    actions.snooze(conv.id, until);
    onClose();
  };

  return createPortal(
    <motion.div className="ap-overlay nt-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()} data-lenis-prevent>
      <motion.aside
        className="nt-thread"
        role="dialog"
        aria-modal="true"
        aria-label={`Conversation with ${employee.name}`}
        initial={{ x: 60, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 60, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <header className="nt-thread-head">
          <Avatar employee={employee} size={44} />
          <div className="nt-thread-who">
            <b>{employee.name}</b>
            <span>
              {employee.jobTitle || "Employee"}
              {employee.department ? ` · ${employee.department}` : ""}
            </span>
          </div>
          <button type="button" className="nt-icon-btn" onClick={onClose} aria-label="Close">
            <NtIcon name="close" />
          </button>
        </header>

        <div className="nt-thread-sub">
          <span className="nt-ticket">{conv.ticket}</span>
          <h3>{conv.subject}</h3>
          <div className="nt-tags">
            {conv.tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>

        <div className="nt-actions">
          {conv.deleted ? (
            <>
              <button type="button" className="nt-action" onClick={() => actions.restore(conv.id)}>
                <NtIcon name="restore" /> Restore
              </button>
              <button type="button" className="nt-action nt-action--danger" onClick={() => { actions.purge(conv.id); onClose(); }}>
                <NtIcon name="trash" /> Delete forever
              </button>
            </>
          ) : (
            <>
              <button type="button" className={`nt-action ${conv.starred ? "is-on" : ""}`} onClick={() => actions.toggleStar(conv.id, conv.starred)}>
                <NtIcon name="star" /> {conv.starred ? "Starred" : "Star"}
              </button>
              <div className="nt-menu-wrap">
                <button type="button" className="nt-action" onClick={() => setSnoozeOpen((o) => !o)}>
                  <NtIcon name="clock" /> Snooze
                </button>
                <AnimatePresence>
                  {snoozeOpen && (
                    <motion.div className="nt-menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                      <button type="button" onClick={() => snooze(1)}>In 1 hour</button>
                      <button type="button" onClick={() => snooze("tomorrow")}>Tomorrow 9 AM</button>
                      <button type="button" onClick={() => snooze(24 * 7)}>Next week</button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <button type="button" className="nt-action" onClick={() => { actions.archive(conv.id, !conv.archived); onClose(); }}>
                <NtIcon name="archive" /> {conv.archived ? "Unarchive" : "Archive"}
              </button>
              <button type="button" className="nt-action" onClick={() => { actions.setRead(conv.id, false); onClose(); }}>
                <NtIcon name="mail" /> Mark unread
              </button>
              <button type="button" className="nt-action" onClick={() => navigate(`/employee/${employee.id}`)}>
                <NtIcon name="user" /> View profile
              </button>
              <button type="button" className="nt-action nt-action--danger" onClick={() => { actions.remove(conv.id); onClose(); }}>
                <NtIcon name="trash" /> Delete
              </button>
            </>
          )}
        </div>

        <div className="nt-chat" ref={bodyRef}>
          {conv.thread.map((m, i) => (
            <motion.div key={i} className={`nt-bubble ${m.from === "me" ? "is-me" : ""}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.05, 0.3) }}>
              {m.from !== "me" && <Avatar employee={employee} size={26} />}
              <div>
                <p>{m.text}</p>
                <time>{formatStamp(m.at)}</time>
              </div>
            </motion.div>
          ))}
        </div>

        {!conv.deleted && (
          <form
            className="nt-reply"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <textarea
              rows={2}
              value={text}
              placeholder={`Reply to ${String(employee.name).split(" ")[0]}…`}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <button type="submit" className="btn btn-accent" disabled={!text.trim()}>
              <NtIcon name="send" size={15} /> <span className="btn-text">Send</span>
            </button>
          </form>
        )}
      </motion.aside>
    </motion.div>,
    document.body
  );
}

/* ----------------------------- compose modal ----------------------------- */
export function ComposeModal({ employees, onSend, onClose }) {
  const [form, setForm] = useState({ employeeId: employees[0]?.id ?? "", cat: "general", subject: "", text: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setError("");
  };

  function submit(e) {
    e.preventDefault();
    if (!form.subject.trim() || !form.text.trim()) return setError("Add a subject and a message.");
    onSend({ ...form, employeeId: Number(form.employeeId), subject: form.subject.trim(), text: form.text.trim() });
  }

  return createPortal(
    <motion.div className="ap-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()} data-lenis-prevent>
      <motion.form
        className="ap-modal nt-compose"
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label="New message"
        initial={{ opacity: 0, y: 36, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
      >
        <button type="button" className="ap-close" onClick={onClose} aria-label="Close">✕</button>
        <h3 className="ap-title">New message</h3>
        <p className="ap-sub">Start a conversation with an employee.</p>

        <label className="ap-field">
          <span>To</span>
          <select value={form.employeeId} onChange={set("employeeId")}>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
                {e.jobTitle ? ` – ${e.jobTitle}` : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="ap-two">
          <label className="ap-field">
            <span>Topic</span>
            <select value={form.cat} onChange={set("cat")}>
              {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
          <label className="ap-field">
            <span>Subject</span>
            <input value={form.subject} onChange={set("subject")} maxLength={80} placeholder="e.g. Contract renewal" />
          </label>
        </div>
        <label className="ap-field">
          <span>Message</span>
          <textarea rows={4} value={form.text} onChange={set("text")} maxLength={1000} placeholder="Write your message…" />
        </label>
        {error && <small className="ap-error">{error}</small>}

        <div className="ap-actions">
          <button type="button" className="btn" onClick={onClose}><span className="btn-text">Cancel</span></button>
          <button type="submit" className="btn btn-accent"><span className="btn-text">Send message</span></button>
        </div>
      </motion.form>
    </motion.div>,
    document.body
  );
}
