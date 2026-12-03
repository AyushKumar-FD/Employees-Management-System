import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import AIcon from "../Components/AnimIcons";
import { PLANS, REFUND_WINDOW_MS, TAX_RATE, savePercent } from "../config/plans";

const refundHours = REFUND_WINDOW_MS / 3600000;
const planLine = PLANS.map((p) => `${p.name} – ${p.monthly ? `$${p.monthly}/month ($${p.yearly}/month billed yearly)` : "free"}`).join("; ");
const seatLine = PLANS.map((p) => `${p.name}: ${p.employeeLimit ?? "unlimited"}`).join(" · ");

const CATS = [
  { id: "start", title: "Get started", icon: "rocket", blurb: "Add your first employees, find your way around the dashboard and search the directory." },
  { id: "team", title: "Team roster & seats", icon: "users", blurb: "Seat limits per plan, the Team Roster Overview and what happens when seats run out." },
  { id: "profile", title: "Profile & preferences", icon: "idcard", blurb: "Edit your admin profile, reset your password, theme colours and notification habits." },
  { id: "privacy", title: "Data privacy & permissions", icon: "shield", blurb: "Who can see employee data, where it is stored and how roles control access." },
  { id: "billing", title: "Billing & refunds", icon: "card", blurb: "Plans, monthly vs yearly billing, add-ons, payment verification and the refund window." },
  { id: "support", title: "Support & messages", icon: "lifebuoy", blurb: "Reach your team from the Notifications inbox and get help when something looks wrong." },
];

const FAQS = [
  { cat: "start", q: "How do I add my first employee?", a: "Open Add Employee in the sidebar, fill in the personal and job details, upload a photo or certificates if you have them, and save. The new employee appears in Employees and in the Staff Directory straight away." },
  { cat: "start", q: "What can I see on the Dashboard?", a: "The Dashboard summarises your workforce – headcount, payroll figures and the company profit / loss chart. Payroll Analytics and Performance Reports in the sidebar open the same numbers in more detail." },
  { cat: "start", q: "How do I find a specific employee quickly?", a: "Use the search box at the top of the sidebar, or open Employees and filter the table. Departments and Staff Directory group people by team so you can browse instead of searching." },
  { cat: "team", q: "How many employees can I add on my plan?", a: `Seats depend on your plan – ${seatLine}. The counter next to Employees in the sidebar (for example 10/15) shows how many seats are used right now.` },
  { cat: "team", q: "What happens when I reach my seat limit?", a: "Add Employee is blocked until a seat is free. Remove an employee you no longer need, or upgrade from the Subscription page – the new limit applies as soon as the purchase is verified." },
  { cat: "team", q: "What is the Team Roster Overview?", a: "It is the card at the bottom of the sidebar. It shows how many active seats are filled out of the seats your plan allows and follows the plan you bought. Manage Team takes you to the Employees list." },
  { cat: "team", q: "Can I edit or remove an employee?", a: "Yes. Open an employee from the table or the details page and choose Edit, or delete them from the table. Removing someone frees up their seat immediately." },
  { cat: "profile", q: "How do I edit my admin profile?", a: "Click your name at the bottom of the sidebar. The profile editor opens over a blurred background. Editing is unlocked once a subscription plan has been purchased, and changes are saved for the email you signed in with." },
  { cat: "profile", q: "Where are Theme & Colors?", a: "Theme & Colors customisation is part of the Enterprise plan and shows a PRO badge until you upgrade. Every other plan keeps the default theme." },
  { cat: "profile", q: "I forgot my password. What now?", a: "On the sign-in screen choose the password reset option and follow the steps. You will be able to sign in with the new password straight away." },
  { cat: "profile", q: "How do I manage my notification preferences?", a: "Open Notifications. Star important conversations, snooze ones you want to see later, archive finished ones and mark a message unread to come back to it. The badge in the sidebar always shows how many are unread." },
  { cat: "privacy", q: "Who can see employee data?", a: "Only people who are signed in to the app. Business and Enterprise add team roles & access control so you decide who may view and who may change records; Enterprise also allows multiple admin accounts." },
  { cat: "privacy", q: "Where is employee data stored?", a: "Employee records, photos and certificates are stored by the HR server that runs with this app – they are not shared with other companies. Keep access to that server restricted to the people who administer it." },
  { cat: "privacy", q: "What do role permissions control?", a: "Roles decide who can only look at employee records and who can add, edit or delete them. Role-based access is included in the Business and Enterprise plans; Starter has a single admin." },
  { cat: "privacy", q: "What happens to my plan when I log out?", a: "Your active plan is deactivated when the admin logs out, so paid features are locked again until a plan is activated after the next sign-in." },
  { cat: "billing", q: "Which plans are available and what do they cost?", a: `${planLine}. Prices exclude ${Math.round(TAX_RATE * 100)}% tax, which is added at checkout. Yearly billing saves up to ${Math.max(...PLANS.map(savePercent))}% compared to monthly.` },
  { cat: "billing", q: "How do I buy or upgrade a plan?", a: "Open Subscription, pick a plan with Monthly or Yearly billing and continue to checkout. Review the Order Summary, choose Start My Subscription and enter the 6-digit verification code. A confirmation shows the exact start and expiry dates." },
  { cat: "billing", q: "What does the + Add on button do?", a: "It adds the plan's add-on (extra seats or features) to your subscription, and the price goes up by the add-on amount. You can see the updated total in the Order Summary before paying." },
  { cat: "billing", q: "Can I get a refund?", a: `Yes – within ${refundHours} hours of purchase. Open Subscription and use the refund panel on your active plan. After ${refundHours} hours the refund option is no longer available.` },
  { cat: "support", q: "How do I contact someone on my team?", a: "Go to Notifications and choose New message. Pick the employee, a topic, write your message and send – it opens as a conversation you can follow up on." },
  { cat: "support", q: "Where do employee requests show up?", a: "In Notifications. Leave, payroll, onboarding and IT requests arrive as conversations, sorted by category, and the unread count appears on the sidebar link." },
  { cat: "support", q: "Is there a keyboard shortcut for searching?", a: "Yes. Press Ctrl + K (⌘ + K on Mac) on this page to jump straight to the help search." },
];

const POPULAR = ["Profile", "Seats", "Refunds"];
const FILTERS = [{ id: "all", title: "All" }, ...CATS.map((c) => ({ id: c.id, title: c.title.split(" & ")[0] }))];
const count = (id) => FAQS.filter((f) => f.cat === id).length;

export default function HelpCenter() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(0);
  const inputRef = useRef(null);
  const faqRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.map((f, i) => ({ ...f, i })).filter((f) => (filter === "all" || f.cat === filter) && (!q || `${f.q} ${f.a}`.toLowerCase().includes(q)));
  }, [query, filter]);

  const toFaq = () => faqRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const pickCategory = (id) => {
    setFilter(id);
    setQuery("");
    setOpen(null);
    setTimeout(toFaq, 60);
  };
  const pickTopic = (t) => {
    setFilter("all");
    setQuery(t);
    setOpen(null);
    setTimeout(toFaq, 60);
  };

  return (
    <div className="hc-page">
      <motion.div className="hc-announce" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <AIcon name="sparkle" size={14} idle /> Welcome to the HR Help Center – answers about your team, plan and settings in one place
      </motion.div>

      <section className="hc-hero">
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>Need some help?</motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>Search the guides below or browse by topic.</motion.p>
        <motion.form
          className="hc-search"
          role="search"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          onSubmit={(e) => {
            e.preventDefault();
            setFilter("all");
            setOpen(null);
            toFaq();
          }}
        >
          <AIcon name="search" size={17} />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for articles…" aria-label="Search help articles" />
          <kbd className="hc-kbd">Ctrl K</kbd>
          <button type="submit" className="btn btn-accent hc-search-btn">
            <span className="btn-text">Search</span>
          </button>
        </motion.form>
        <div className="hc-popular">
          <span>Popular topics:</span>
          {POPULAR.map((t) => (
            <button key={t} type="button" className="hc-chip" onClick={() => pickTopic(t)}>{t}</button>
          ))}
        </div>
      </section>

      <section className="hc-cats" aria-label="Help topics">
        {CATS.map((c, i) => (
          <motion.button
            key={c.id}
            type="button"
            className="hc-card"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.4, delay: (i % 2) * 0.08 }}
            whileHover={{ y: -4 }}
            onClick={() => pickCategory(c.id)}
          >
            <span className="hc-card-head">
              <span className="hc-card-ico"><AIcon name={c.icon} size={18} /></span>
              <b>{c.title}</b>
            </span>
            <span className="hc-card-text">{c.blurb}</span>
            <span className="hc-card-foot">
              <span>Explore articles <AIcon name="arrow" size={13} /></span>
              <em>{count(c.id)} articles</em>
            </span>
          </motion.button>
        ))}
      </section>

      <section className="hc-faq" id="hc-faq" ref={faqRef}>
        <h2>HR Help Center FAQs.</h2>
        <p className="hc-faq-sub">Find the answers to common questions about managing your team.</p>
        <div className="hc-filter" role="group" aria-label="Filter by topic">
          <span>Filter by:</span>
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className={`hc-chip ${filter === f.id ? "is-on" : ""}`} onClick={() => { setFilter(f.id); setOpen(null); }}>
              {f.title}
            </button>
          ))}
        </div>

        <ul className="hc-list">
          {results.map((f) => {
            const isOpen = open === f.i;
            return (
              <motion.li key={f.i} layout="position" className={`hc-q ${isOpen ? "is-open" : ""}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <button type="button" className="hc-q-btn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : f.i)}>
                  <span>{f.q}</span>
                  <span className="hc-q-chev"><AIcon name="chevron" size={16} strokeWidth={2.4} /></span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div className="hc-q-body" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                      <p>{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </ul>
        {!results.length && (
          <p className="hc-empty">No articles match “{query}”. Try another word, or message your team below.</p>
        )}
      </section>

      <section className="hc-contact">
        <span className="hc-contact-ico"><AIcon name="lifebuoy" size={22} idle /></span>
        <div>
          <b>Still need help?</b>
          <span>Send a message from the Notifications inbox, or review your plan and refund options.</span>
        </div>
        <div className="hc-contact-btns">
          <Link to="/notifications" className="btn hc-contact-btn"><AIcon name="message" size={14} /> <span className="btn-text">Open inbox</span></Link>
          <Link to="/subscription" className="btn hc-contact-btn hc-contact-btn--ghost"><AIcon name="card" size={14} /> <span className="btn-text">Subscription</span></Link>
        </div>
      </section>
    </div>
  );
}
