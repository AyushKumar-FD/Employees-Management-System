import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import api from "../services/api";
import useInbox, { CATEGORIES, formatStamp } from "../hooks/useInbox";
import AIcon from "../Components/AnimIcons";
import { Avatar, NtIcon, ThreadPanel, ComposeModal } from "../Components/InboxPanels";

const TABS = [
  ["all", "All messages"],
  ["unread", "Unread"],
  ["starred", "Starred"],
  ["snoozed", "Snoozed"],
  ["archived", "Archived"],
  ["trash", "Trash"],
];
const SORTS = [
  ["newest", "Newest"],
  ["oldest", "Oldest"],
  ["az", "Name A–Z"],
  ["za", "Name Z–A"],
];
const CAT_ICON = { all: "message", leave: "calendar", payroll: "wallet", onboarding: "userplus", it: "laptop", general: "sparkle" };
const CAT_COLOR = { leave: "#3b82f6", payroll: "#22a559", onboarding: "#f59e0b", it: "#8b5cf6", general: "#ec4899" };

function Notifications() {
  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => (await api.get("/employees")).data,
  });
  const { conversations, counts, catCounts, actions } = useInbox(employees);

  const [tab, setTab] = useState("all");
  const [cat, setCat] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("list");
  const [sortOpen, setSortOpen] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [composing, setComposing] = useState(false);
  const [, tick] = useState(0);
  const sortRef = useRef(null);

  // snoozed messages come back on their own
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const close = (e) => sortRef.current && !sortRef.current.contains(e.target) && setSortOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const visible = useMemo(() => {
    const now = Date.now();
    const q = query.trim().toLowerCase();
    const inTab = (c) => {
      if (tab === "trash") return c.deleted;
      if (c.deleted) return false;
      if (tab === "archived") return c.archived;
      if (tab === "starred") return c.starred;
      if (c.archived) return false;
      if (tab === "snoozed") return c.snoozedUntil > now;
      if (c.snoozedUntil > now) return false;
      return tab === "unread" ? c.unread : true;
    };
    const list = conversations.filter(
      (c) =>
        inTab(c) &&
        (cat === "all" || c.cat === cat) &&
        (!q || [c.subject, c.employee.name, c.ticket, c.tags.join(" "), c.thread.map((m) => m.text).join(" ")].join(" ").toLowerCase().includes(q))
    );
    const by = {
      newest: (a, b) => b.lastAt - a.lastAt,
      oldest: (a, b) => a.lastAt - b.lastAt,
      az: (a, b) => a.employee.name.localeCompare(b.employee.name),
      za: (a, b) => b.employee.name.localeCompare(a.employee.name),
    }[sort];
    return list.sort(by);
  }, [conversations, tab, cat, query, sort]);

  const openConv = conversations.find((c) => c.id === openId) || null;
  const emptyText = { unread: "You're all caught up.", starred: "No starred messages yet.", snoozed: "Nothing is snoozed.", archived: "No archived messages.", trash: "Trash is empty." }[tab] || "No messages match your search.";

  return (
    <div className="nt-shell">
      {/* ------------------------------ left panel ------------------------------ */}
      <motion.aside className="nt-side" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: "easeOut" }}>
        <div className="nt-side-brand">
          <span className="nt-badge"><AIcon name="bell" size={16} idle /></span>
          <div>
            <b>HR Inbox</b>
            <small>Messages from your team</small>
          </div>
        </div>

        <h2 className="nt-side-title">Search messages</h2>
        <p className="nt-side-sub">Type a name, subject or keyword</p>
        <label className="nt-search">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Start typing…" aria-label="Search messages" />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><NtIcon name="close" size={14} /></button>
          ) : (
            <AIcon name="search" size={15} />
          )}
        </label>

        <ul className="nt-cats">
          {CATEGORIES.map((c) => (
            <li key={c.id}>
              <button type="button" className={`nt-cat ${cat === c.id ? "is-on" : ""}`} onClick={() => setCat(c.id)}>
                {cat === c.id && <motion.span layoutId="nt-cat-bg" className="nt-cat-bg" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="nt-cat-label"><AIcon name={CAT_ICON[c.id]} size={14} /> {c.label}</span>
                <span className="nt-cat-count">{catCounts[c.id]}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="nt-help">
          <b><AIcon name="message" size={15} idle /> Need to reach someone?</b>
          <span>Start a new conversation with any employee.</span>
          <button type="button" className="btn nt-help-btn" onClick={() => setComposing(true)}>
            <span className="btn-text">New message</span>
          </button>
        </div>
      </motion.aside>

      {/* ------------------------------ right panel ----------------------------- */}
      <section className="nt-main">
        <motion.nav className="nt-tabs" aria-label="Message folders" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          {TABS.map(([id, label]) => (
            <button key={id} type="button" className={`nt-tab ${tab === id ? "is-on" : ""}`} onClick={() => setTab(id)}>
              {label}
              {id !== "all" && counts[id] > 0 && <span className="nt-tab-count">{counts[id]}</span>}
              {tab === id && <motion.span layoutId="nt-tab-line" className="nt-tab-line" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            </button>
          ))}
        </motion.nav>

        <div className="nt-toolbar">
          <button type="button" className="btn btn-sm nt-new" onClick={() => setComposing(true)}>
            <NtIcon name="send" size={13} /> <span className="btn-text">New message</span>
          </button>

          <div className="nt-toolbar-right">
            <div className="nt-sort" ref={sortRef}>
              <button type="button" className="nt-sort-btn" onClick={() => setSortOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={sortOpen}>
                SORT: <b>{SORTS.find((s) => s[0] === sort)[1]}</b>
                <AIcon name="chevron" size={10} strokeWidth={3} />
              </button>
              <AnimatePresence>
                {sortOpen && (
                  <motion.ul className="nt-menu nt-sort-menu" role="listbox" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                    {SORTS.map(([id, label]) => (
                      <li key={id}>
                        <button type="button" role="option" aria-selected={sort === id} className={sort === id ? "is-on" : ""} onClick={() => { setSort(id); setSortOpen(false); }}>
                          {label}
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
            <div className="nt-view" role="group" aria-label="Layout">
              <button type="button" className={view === "grid" ? "is-on" : ""} onClick={() => setView("grid")} aria-label="Grid view" aria-pressed={view === "grid"}>
                <AIcon name="grid" size={14} strokeWidth={2.2} />
              </button>
              <button type="button" className={view === "list" ? "is-on" : ""} onClick={() => setView("list")} aria-label="List view" aria-pressed={view === "list"}>
                <AIcon name="list" size={14} strokeWidth={2.4} />
              </button>
            </div>
          </div>
        </div>

        <ul className={`nt-list ${view === "grid" ? "nt-list--grid" : ""}`}>
          <AnimatePresence mode="popLayout" initial>
            {visible.map((c, i) => (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.35, delay: Math.min(i * 0.05, 0.4) }}
              >
                <article className={`nt-card ${c.unread ? "is-unread" : ""}`} onClick={() => setOpenId(c.id)} tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpenId(c.id))}>
                  <div className="nt-card-top">
                    <span className="nt-card-icon" style={{ background: `color-mix(in srgb, ${CAT_COLOR[c.cat]} 16%, transparent)`, color: CAT_COLOR[c.cat] }}>
                      <NtIcon name="mail" size={14} />
                    </span>
                    <span className="nt-ticket">{c.ticket}</span>
                    <time>{formatStamp(c.lastAt)}</time>
                    <button
                      type="button"
                      className={`nt-star ${c.starred ? "is-on" : ""}`}
                      aria-label={c.starred ? "Remove star" : "Star message"}
                      aria-pressed={c.starred}
                      onClick={(e) => {
                        e.stopPropagation();
                        actions.toggleStar(c.id, c.starred);
                      }}
                    >
                      <NtIcon name="star" size={15} />
                    </button>
                  </div>
                  <h3>
                    {c.unread && <i className="nt-dot" aria-label="Unread" />}
                    {c.subject}
                  </h3>
                  <p>{c.thread[c.thread.length - 1].from === "me" ? "You: " : ""}{c.thread[c.thread.length - 1].text}</p>
                  <div className="nt-card-foot">
                    <span className="nt-person">
                      <Avatar employee={c.employee} />
                      {c.employee.name}
                    </span>
                    <span className="nt-meta">
                      <span className="nt-tags">{c.tags.join(", ")}</span>
                      <span title="Attachments">📎 {c.attachments}</span>
                      <span title="Replies">💬 {c.thread.length - 1}</span>
                    </span>
                  </div>
                </article>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {visible.length === 0 && (
          <motion.p className="nt-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {emptyText}
          </motion.p>
        )}
      </section>

      <AnimatePresence>{openConv && <ThreadPanel key={openConv.id} conv={openConv} actions={actions} onClose={() => setOpenId(null)} />}</AnimatePresence>
      <AnimatePresence>
        {composing && (
          <ComposeModal
            employees={employees}
            onClose={() => setComposing(false)}
            onSend={(msg) => {
              const id = actions.create(msg);
              setComposing(false);
              setTab("all");
              setCat("all");
              setQuery("");
              setOpenId(id);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default Notifications;
