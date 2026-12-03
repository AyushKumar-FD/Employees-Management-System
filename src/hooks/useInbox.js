import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";

// Notifications inbox: conversations with existing employees.
// Messages are generated from the employee list (stable "random" content per browser) and the admin's own actions
// (read / starred / archived / replies / new messages) are kept in localStorage.

const KEY = "emp_inbox_v1";

export const CATEGORIES = [
  { id: "all", label: "All messages" },
  { id: "leave", label: "Leave & time off" },
  { id: "payroll", label: "Payroll & benefits" },
  { id: "onboarding", label: "Onboarding" },
  { id: "it", label: "IT & access" },
  { id: "general", label: "General" },
];

/* ------------------------------- store ------------------------------- */
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && s.seed) return { flags: {}, extra: {}, created: [], ...s };
  } catch {
    /* ignore */
  }
  return { seed: Math.floor(Math.random() * 1e9), flags: {}, extra: {}, created: [] };
}
let state = load();
const listeners = new Set();
function update(fn) {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSnapshot = () => state;

/* ----------------------------- generation ----------------------------- */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const first = (e) => String(e.name || "there").split(" ")[0];

const TEMPLATES = [
  { cat: "leave", tags: ["Leave", "Time off"], subject: () => "Leave request for next week", body: (e) => `Hi, I would like to take leave from ${day(4)} to ${day(6)}. My tasks are up to date and I'll hand over anything pending before I go. Could you approve it, please?` },
  { cat: "leave", tags: ["Leave", "Sick"], subject: () => "Sick leave tomorrow", body: (e) => `Good morning, I'm not feeling well and won't be able to come in tomorrow. I'll keep my phone on in case something urgent comes up. - ${first(e)}` },
  { cat: "payroll", tags: ["Payroll", "Payslip"], subject: () => "Question about my latest payslip", body: (e) => `Hello, I noticed the tax deduction on my latest payslip looks higher than last month. Could you check this with finance and explain the difference?` },
  { cat: "payroll", tags: ["Payroll", "Overtime"], subject: () => "Overtime hours not reflected", body: (e) => `Hi, I worked 6 extra hours last Friday for the ${e.department || "team"} release but they don't show up in the salary summary. Can you take a look?` },
  { cat: "payroll", tags: ["Benefits", "Insurance"], subject: () => "Health insurance enrolment", body: (e) => `I'd like to add my spouse to my health insurance plan. Which documents do I need to submit and what is the deadline?` },
  { cat: "onboarding", tags: ["Onboarding", "Documents"], subject: () => "Onboarding documents uploaded", body: (e) => `I've uploaded my ID proof, address proof and signed contract. Please let me know if anything else is missing so my onboarding can be completed.` },
  { cat: "onboarding", tags: ["Onboarding", "Schedule"], subject: () => "First-week schedule", body: (e) => `Could you share the plan for my first week? I'd like to know who I should meet and which trainings I need to finish as a ${e.jobTitle || "new team member"}.` },
  { cat: "it", tags: ["IT", "Access"], subject: () => "Can't log in to the HR portal", body: (e) => `Hi, my login to the HR portal keeps saying the password is wrong even after resetting it twice. Could you check my access?` },
  { cat: "it", tags: ["IT", "Hardware"], subject: () => "Laptop replacement request", body: (e) => `My laptop battery only lasts about 40 minutes now. Is it possible to get a replacement or at least a new battery? Thanks!` },
  { cat: "general", tags: ["Training", "Certification"], subject: () => "Certification renewal reminder", body: (e) => `My professional certification expires next month. Can the company cover the renewal fee as per the training policy?` },
  { cat: "general", tags: ["Team", "Event"], subject: () => "Idea for a team lunch", body: (e) => `The ${e.department || "whole"} team was thinking of a team lunch this Friday to celebrate the release. Would it be okay to book it on the company card?` },
  { cat: "general", tags: ["Profile", "Contact"], subject: () => "Update my emergency contact", body: (e) => `I need to change my emergency contact details in my profile. Should I send the new number here or update it on my own?` },
];
const MY_REPLIES = [
  (e) => `Thanks ${first(e)}, I'm looking into this and will get back to you today.`,
  () => "Approved. Please confirm once everything is handed over.",
  () => "Could you share a few more details so I can check with the right team?",
  () => "Noted – I've raised it and will keep you posted.",
];
const THEIR_REPLIES = ["Thank you so much!", "Perfect, I appreciate the quick response.", "Sure, I'll send the details shortly.", "Great, thanks for the help."];

function generate(employees, seed) {
  const list = [...employees].sort((a, b) => a.id - b.id);
  if (!list.length) return [];
  const total = Math.min(12, Math.max(list.length, 6));
  const out = [];
  for (let n = 0; n < total; n++) {
    const e = list[n % list.length];
    const round = Math.floor(n / list.length);
    const r = rng(seed + e.id * 9973 + round * 131);
    const t = TEMPLATES[Math.floor(r() * TEMPLATES.length)];
    const startAgo = Math.floor(r() * 60 * 72) + 5; // minutes ago (up to ~3 days)
    const at = (m) => Date.now() - m * 60000;
    const thread = [{ from: "them", text: t.body(e), at: at(startAgo) }];
    if (r() < 0.55) thread.push({ from: "me", text: MY_REPLIES[Math.floor(r() * MY_REPLIES.length)](e), at: at(Math.max(1, startAgo - 20)) });
    if (thread.length === 2 && r() < 0.5) thread.push({ from: "them", text: THEIR_REPLIES[Math.floor(r() * THEIR_REPLIES.length)], at: at(Math.max(1, startAgo - 40)) });
    out.push({
      id: `m-${e.id}-${round}`,
      employeeId: e.id,
      cat: t.cat,
      subject: t.subject(e),
      tags: t.tags,
      attachments: Math.floor(r() * 5),
      ticket: `#MSG-2026-${String(1000 + ((e.id * 37 + round * 101 + Math.floor(r() * 50)) % 9000)).padStart(4, "0")}`,
      thread,
      unreadByDefault: thread[thread.length - 1].from === "them" && r() < 0.5,
    });
  }
  return out;
}

/* ------------------------------- hook -------------------------------- */
export default function useInbox(employees) {
  const s = useSyncExternalStore(subscribe, getSnapshot);

  const conversations = useMemo(() => {
    const byId = new Map((employees || []).map((e) => [e.id, e]));
    const generated = generate(employees || [], s.seed);
    const created = s.created.map((c) => ({ ...c, unreadByDefault: false }));
    return [...generated, ...created]
      .filter((c) => byId.has(c.employeeId))
      .map((c) => {
        const f = s.flags[c.id] || {};
        const thread = [...c.thread, ...(s.extra[c.id] || [])];
        const last = thread[thread.length - 1];
        const read = f.read !== undefined ? f.read : !c.unreadByDefault;
        return {
          ...c,
          employee: byId.get(c.employeeId),
          thread,
          lastAt: last.at,
          lastFrom: last.from,
          read,
          unread: !read && last.from === "them",
          starred: Boolean(f.starred),
          archived: Boolean(f.archived),
          deleted: Boolean(f.deleted),
          purged: Boolean(f.purged),
          snoozedUntil: f.snoozedUntil || 0,
        };
      })
      .filter((c) => !c.purged);
  }, [employees, s]);

  const actions = useMemo(() => {
    const flag = (id, patch) => update((st) => ({ ...st, flags: { ...st.flags, [id]: { ...st.flags[id], ...patch } } }));
    return {
      setRead: (id, read) => flag(id, { read }),
      toggleStar: (id, current) => flag(id, { starred: !current }),
      archive: (id, archived) => flag(id, { archived }),
      remove: (id) => flag(id, { deleted: true }),
      restore: (id) => flag(id, { deleted: false, archived: false }),
      purge: (id) => flag(id, { purged: true }),
      snooze: (id, until) => flag(id, { snoozedUntil: until, read: true }),
      unsnooze: (id) => flag(id, { snoozedUntil: 0 }),
      reply: (id, text) =>
        update((st) => ({
          ...st,
          extra: { ...st.extra, [id]: [...(st.extra[id] || []), { from: "me", text, at: Date.now() }] },
          flags: { ...st.flags, [id]: { ...st.flags[id], read: true } },
        })),
      create: ({ employeeId, cat, subject, text }) => {
        const id = `c-${Date.now()}`;
        update((st) => ({
          ...st,
          created: [
            ...st.created,
            { id, employeeId, cat, subject, tags: ["Direct message"], attachments: 0, ticket: `#MSG-2026-${String(Date.now()).slice(-4)}`, thread: [{ from: "me", text, at: Date.now() }] },
          ],
          flags: { ...st.flags, [id]: { read: true } },
        }));
        return id;
      },
    };
  }, []);

  const now = Date.now();
  const live = conversations.filter((c) => !c.deleted && !c.archived);
  const inbox = live.filter((c) => c.snoozedUntil <= now);
  const counts = {
    all: inbox.length,
    unread: inbox.filter((c) => c.unread).length,
    starred: conversations.filter((c) => c.starred && !c.deleted).length,
    snoozed: live.filter((c) => c.snoozedUntil > now).length,
    archived: conversations.filter((c) => c.archived && !c.deleted).length,
    trash: conversations.filter((c) => c.deleted).length,
  };
  const catCounts = Object.fromEntries(CATEGORIES.map((k) => [k.id, k.id === "all" ? inbox.length : inbox.filter((c) => c.cat === k.id).length]));

  return { conversations, counts, catCounts, unreadCount: counts.unread, actions };
}

/* ------------------------------ helpers ------------------------------ */
export function formatStamp(ts) {
  const d = new Date(ts);
  const now = new Date();
  const days = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  if (days <= 0) return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (days === 1) return "Yesterday";
  if (days < 7) return d.toLocaleDateString(undefined, { weekday: "short" });
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/* ------------------------- live incoming messages ------------------------- */
// 1) Timed arrivals: every 30-60 s a random employee sends a new message (or follows up on an existing thread).
// 2) Event-based: when the employee list changes (someone added / profile edited) the affected employee writes in.
const SEEN_KEY = "emp_inbox_seen_v1";
const MAX_LIVE = 30;
const FOLLOW_UPS = [
  "Just following up on my earlier message - any update?",
  "Sorry to chase, could you let me know when this will be sorted?",
  "Thanks for the update. One more question on this when you have a minute.",
  "Hi again, I've sent the extra details you asked for.",
];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const ticket = () => `#MSG-2026-${1000 + Math.floor(Math.random() * 9000)}`;

function pushNew(employee, { cat, subject, tags, text, attachments = 0 }) {
  const id = `l-${employee.id}-${Date.now()}`;
  update((st) => ({
    ...st,
    created: [...st.created, { id, employeeId: employee.id, cat, subject, tags, attachments, ticket: ticket(), thread: [{ from: "them", text, at: Date.now() }] }],
    flags: { ...st.flags, [id]: { read: false } },
  }));
}
function pushFollowUp(id) {
  update((st) => ({
    ...st,
    extra: { ...st.extra, [id]: [...(st.extra[id] || []), { from: "them", text: pick(FOLLOW_UPS), at: Date.now() }] },
    flags: { ...st.flags, [id]: { ...st.flags[id], read: false } },
  }));
}
const signature = (e) => [e.name, e.jobTitle, e.department, e.salary, e.email, e.phone].join("|");

export function useInboxLive(employees, conversations) {
  const ref = useRef({ employees, conversations });
  ref.current = { employees, conversations };
  const ready = Boolean(employees && employees.length);

  // timed arrivals
  useEffect(() => {
    if (!ready) return undefined;
    let timer;
    const arrive = () => {
      if (document.hidden) return;
      const { employees: emps, conversations: convs } = ref.current;
      if (!emps?.length) return;
      const open = (convs || []).filter((c) => !c.deleted && !c.purged && c.lastFrom === "me");
      const liveCount = state.created.filter((c) => c.id.startsWith("l-")).length;
      if (open.length && (Math.random() < 0.4 || liveCount >= MAX_LIVE)) {
        pushFollowUp(pick(open).id);
        return;
      }
      if (liveCount >= MAX_LIVE) return;
      const e = pick(emps);
      const t = pick(TEMPLATES);
      pushNew(e, { cat: t.cat, subject: t.subject(e), tags: t.tags, text: t.body(e), attachments: Math.floor(Math.random() * 4) });
    };
    const schedule = () => {
      timer = setTimeout(() => {
        arrive();
        schedule();
      }, 30000 + Math.random() * 30000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [ready]);

  // event-based: compare the employee list with the last one seen
  useEffect(() => {
    if (!ready) return;
    let seen = null;
    try {
      seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "null");
    } catch {
      seen = null;
    }
    const now = {};
    employees.forEach((e) => (now[e.id] = signature(e)));
    if (seen) {
      employees.forEach((e) => {
        if (!(e.id in seen)) {
          pushNew(e, {
            cat: "onboarding",
            subject: "Just joined - need my onboarding checklist",
            tags: ["Onboarding", "New joiner"],
            text: `Hi, I'm ${first(e)} and I've just joined${e.department ? ` the ${e.department} team` : ""} as ${e.jobTitle || "a new team member"}. Could you share my onboarding checklist and the first steps?`,
          });
        } else if (seen[e.id] !== now[e.id]) {
          pushNew(e, {
            cat: "general",
            subject: "My profile details were updated",
            tags: ["Profile", "Update"],
            text: `Hi, I noticed my profile details were just updated. Could you confirm everything is correct, including my role and department?`,
          });
        }
      });
    }
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(now));
    } catch {
      /* ignore */
    }
  }, [employees, ready]);
}
