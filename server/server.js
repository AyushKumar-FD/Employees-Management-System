// Employee Management backend — zero dependencies (Node 18+ built-ins only).
//
//   npm run server          -> http://localhost:5000
//
// Endpoints
//   POST   /auth/login          { identifier, password } -> { token, user }   (every other endpoint needs "Authorization: Bearer <token>")
//   POST   /auth/logout         end the session
//   GET    /auth/me             current session
//   POST   /auth/reset/request  { identifier } -> 5-digit reset code (printed here, shown in the app in demo mode)
//   POST   /auth/reset/check    { identifier, code }               check the code
//   POST   /auth/reset/confirm  { identifier, code, newPassword }  set a new password
//   GET    /employees            list all
//   GET    /employees/:id        one employee
//   POST   /employees            create   (JSON body, photo/certifications as base64 data URLs)
//   PUT    /employees/:id        update   (JSON body)
//   PATCH  /employees/:id        partial update (e.g. { systemAccess: false })
//   DELETE /employees/:id        delete   (also removes the employee's uploaded files)
//   GET    /uploads/<file>       uploaded photos / certification files
//   GET    /subscription         active subscription (null = free Starter plan)
//   POST   /subscription/checkout          { planId, billing, addon } -> checkout session + 6-digit code
//   GET    /subscription/session/:id       poll the session (pending | paid | expired | cancelled)
//   POST   /subscription/session/:id/verify    { code } confirm the payment with the 6-digit verification code
//   POST   /subscription/session/:id/resend    send a new verification code
//   POST   /subscription/addons         { planId } add the plan's add-on to the active subscription
//   POST   /subscription/refund          refund (only within 5 hours of purchase)
//   POST   /subscription/deactivate      deactivate the plan (admin logout)
//
// Data lives in server/data/employees.json, uploads in server/uploads/.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { PLAN_BY_ID, PLAN_RANK, REFUND_WINDOW_MS, MS_PER_MONTH, TAX_RATE, hasAddon, computeOrder, addMonths } from "../src/config/plans.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "employees.json");
const UPLOAD_DIR = path.join(__dirname, "uploads");
const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB (photo + certifications as base64)
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB per uploaded file

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};
const EXT_TO_MIME = Object.fromEntries(Object.entries(MIME_TO_EXT).map(([m, e]) => [e, m]));
const PHOTO_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* ------------------------------ seed data ------------------------------ */
// Original default employees (the same 10 the app showed before the backend existed)
const DEPT_BY_MOD = ["Engineering", "Design", "Operations", "Marketing", "Finance"]; // id % 5, as before
const TITLE_BY_DEPT = {
  Engineering: "Software Engineer",
  Design: "Product Designer",
  Operations: "Operations Specialist",
  Marketing: "Marketing Specialist",
  Finance: "Financial Analyst",
};
const seed = [
  ["Leanne Graham", "Bret", "Sincere@april.biz", "1-770-736-8031 x56442", "Gwenborough", "hildegard.org"],
  ["Ervin Howell", "Antonette", "Shanna@melissa.tv", "010-692-6593 x09125", "Wisokyburgh", "anastasia.net"],
  ["Clementine Bauch", "Samantha", "Nathan@yesenia.net", "1-463-123-4447", "McKenziehaven", "ramiro.info"],
  ["Patricia Lebsack", "Karianne", "Julianne.OConner@kory.org", "493-170-9623 x156", "South Elvis", "kale.biz"],
  ["Chelsey Dietrich", "Kamren", "Lucio_Hettinger@annie.ca", "(254)954-1289", "Roscoeview", "demarco.info"],
  ["Mrs. Dennis Schulist", "Leopoldo_Corkery", "Karley_Dach@jasper.info", "1-477-935-8478 x6430", "South Christy", "ola.org"],
  ["Kurtis Weissnatt", "Elwyn.Skiles", "Telly.Hoeger@billy.biz", "210.067.6132", "Howemouth", "elvis.io"],
  ["Nicholas Runolfsdottir V", "Maxime_Nienow", "Sherwood@rosa.name", "586.493.6943 x140", "Aliyaview", "jacynthe.com"],
  ["Glenna Reichert", "Delphine", "Chaim_McDermott@dana.io", "(775)976-6794 x41206", "Bartholomebury", "conrad.com"],
  ["Clementina DuBuque", "Moriah.Stanton", "Rey.Padberg@karina.biz", "024-648-3804", "Lebsackbury", "ambrose.net"],
].map(([name, username, email, phone, city, website], i) => {
  const id = i + 1;
  const department = DEPT_BY_MOD[id % 5];
  return {
    id,
    name,
    username,
    email,
    phone,
    city,
    website,
    // same portrait the app used for these employees before
    photo: `https://randomuser.me/api/portraits/${id % 2 === 0 ? "women" : "men"}/${((id * 13 + 7) % 90) + 1}.jpg`,
    jobTitle: TITLE_BY_DEPT[department],
    employeeType: "Full-Time",
    department,
    workLocation: "Onsite",
    manager: "",
    status: "Active",
    joiningDate: "",
    systemAccess: true,
    certifications: [],
    salary: "",
    payFrequency: "Monthly",
    workSchedule: "Mon - Fri",
    shiftStart: "09:00",
    shiftEnd: "17:00",
    createdAt: new Date().toISOString(),
  };
});

function loadDb() {
  if (!fs.existsSync(DATA_FILE)) saveDb({ nextId: seed.length + 1, employees: seed });
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}
function saveDb(db) {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE); // atomic write
}

/* ------------------------------ helpers -------------------------------- */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function send(res, status, body, headers = {}) {
  const isBuffer = Buffer.isBuffer(body);
  res.writeHead(status, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    ...(isBuffer ? {} : { "Content-Type": "application/json; charset=utf-8" }),
    ...headers,
  });
  res.end(isBuffer ? body : body === undefined ? undefined : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, "Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new HttpError(400, "Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

// Accepts a { name, dataUrl } object, writes it to /uploads and returns { name, url }
function saveUpload(file, allowedMimes) {
  const m = /^data:([\w/+.-]+);base64,(.+)$/s.exec(file?.dataUrl || "");
  if (!m) throw new HttpError(400, "Invalid file upload");
  const [, mime, b64] = m;
  const ext = MIME_TO_EXT[mime];
  if (!ext || (allowedMimes && !allowedMimes.has(mime))) {
    throw new HttpError(415, `Unsupported file type: ${mime}`);
  }
  const buf = Buffer.from(b64, "base64");
  if (buf.length > MAX_FILE_BYTES) throw new HttpError(413, "File is larger than 8 MB");
  const filename = `${Date.now()}-${crypto.randomBytes(5).toString("hex")}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buf);
  return { name: String(file.name || filename).slice(0, 120), url: `/uploads/${filename}` };
}

function removeUpload(url) {
  if (typeof url !== "string" || !url.startsWith("/uploads/")) return;
  const file = path.join(UPLOAD_DIR, path.basename(url));
  fs.rm(file, { force: true }, () => {});
}

const STATUSES = ["Active", "On Leave", "Inactive"];
const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Build a clean employee record from request input; `existing` is merged for updates.
function buildEmployee(input, existing = {}) {
  const e = { ...existing };
  const pick = (key, max) => {
    if (input[key] !== undefined) e[key] = str(input[key], max);
  };
  ["name", "email", "phone", "jobTitle", "employeeType", "department", "workLocation", "manager",
    "payFrequency", "workSchedule", "shiftStart", "shiftEnd"].forEach((k) => pick(k));
  if (input.salary !== undefined) e.salary = str(String(input.salary), 20);
  if (input.joiningDate !== undefined) e.joiningDate = str(input.joiningDate, 10);
  if (input.status !== undefined) e.status = str(input.status);
  if (input.systemAccess !== undefined) e.systemAccess = Boolean(input.systemAccess);

  if (!e.name) throw new HttpError(400, "Name is required");
  if (!e.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email)) throw new HttpError(400, "A valid email is required");
  if (e.joiningDate && !/^\d{4}-\d{2}-\d{2}$/.test(e.joiningDate)) throw new HttpError(400, "joiningDate must be YYYY-MM-DD");
  if (e.status && !STATUSES.includes(e.status)) throw new HttpError(400, `status must be one of: ${STATUSES.join(", ")}`);
  e.status = e.status || "Active";
  e.systemAccess = e.systemAccess ?? e.status === "Active";
  e.certifications = Array.isArray(e.certifications) ? e.certifications : [];
  return e;
}

// Applies photo / certification uploads from the request onto the record (and cleans up replaced files)
function applyUploads(input, employee, previous = {}) {
  // photo: { name, dataUrl } => new upload, null => remove, undefined => keep
  if (input.photo === null) {
    removeUpload(previous.photo);
    employee.photo = "";
  } else if (input.photo && typeof input.photo === "object") {
    employee.photo = saveUpload(input.photo, PHOTO_MIMES).url;
    removeUpload(previous.photo);
  } else {
    employee.photo = previous.photo || "";
  }

  // certifications: array of existing { name, url } to keep + newCertifications: [{ name, dataUrl }]
  if (input.certifications !== undefined || input.newCertifications !== undefined) {
    const keep = (Array.isArray(input.certifications) ? input.certifications : previous.certifications || [])
      .filter((c) => c && typeof c.url === "string" && (previous.certifications || []).some((p) => p.url === c.url))
      .map((c) => ({ name: str(c.name, 120), url: c.url }));
    (previous.certifications || [])
      .filter((p) => !keep.some((k) => k.url === p.url))
      .forEach((p) => removeUpload(p.url));
    const added = (Array.isArray(input.newCertifications) ? input.newCertifications : []).map((f) => saveUpload(f));
    employee.certifications = [...keep, ...added];
  } else {
    employee.certifications = previous.certifications || [];
  }
  return employee;
}

/* ---------------------------- subscriptions ---------------------------- */
// Checkout flow: POST /subscription/checkout -> a 6-digit verification code is issued -> the admin enters it
// (POST /subscription/session/:id/verify) -> session becomes "paid" -> the subscription is activated.
// Data lives in server/data/subscription.json.
// There is no SMS / email gateway or card processor connected, so the code is printed in this terminal and (unless
// PAYMENT_CODE_DISPLAY=off) shown in the checkout window. Plug a real gateway in at issueCode() when you have one.
const SUB_FILE = path.join(DATA_DIR, "subscription.json");
const SESSION_TTL_MS = 10 * 60 * 1000; // a checkout stays open for 10 minutes
const CODE_TTL_MS = 5 * 60 * 1000; // a verification code is valid for 5 minutes
const RESEND_WAIT_MS = 30 * 1000; // wait this long before asking for a new code
const MAX_ATTEMPTS = 5; // wrong codes allowed per code
const SHOW_CODE = process.env.PAYMENT_CODE_DISPLAY !== "off";
const BILLINGS = ["monthly", "yearly"];

function loadSub() {
  try {
    return JSON.parse(fs.readFileSync(SUB_FILE, "utf8"));
  } catch {
    return { active: null, sessions: {}, history: [] };
  }
}
function saveSub(sub) {
  const tmp = SUB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(sub, null, 2));
  fs.renameSync(tmp, SUB_FILE);
}

// Returns the active subscription, clearing it once its validity has ended
function getActive(sub) {
  if (sub.active && new Date(sub.active.endAt) <= new Date()) {
    sub.history.push({ ...sub.active, status: "expired" });
    sub.active = null;
    saveSub(sub);
  }
  return sub.active;
}

// Active subscription as sent to the browser (adds the refund deadline)
const publicSub = (a) => (a ? { ...a, refundableUntil: new Date(new Date(a.startAt).getTime() + REFUND_WINDOW_MS).toISOString() } : null);
const round2 = (n) => Math.round(n * 100) / 100;

const employeeLimitFor = (active) => PLAN_BY_ID[active?.planId || "starter"].employeeLimit;

// Issues a new one-time verification code for a checkout session (stored hashed, never in plain text)
const hashCode = (session, code) => crypto.createHash("sha256").update(`${session.id}:${code}`).digest("hex");
function issueCode(session) {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  session.codeHash = hashCode(session, code);
  session.codeExpiresAt = new Date(Date.now() + CODE_TTL_MS).toISOString();
  session.codeSentAt = new Date().toISOString();
  session.attempts = 0;
  console.log(`[payment] Verification code for order #${session.id.slice(0, 8).toUpperCase()}: ${code}  (valid 5 minutes)`);
  return code; // <- hand this to your SMS / email gateway
}

function currentStatus(session) {
  if (session.status === "pending" && new Date(session.expiresAt) <= new Date()) return "expired";
  return session.status;
}

function sessionView(session, active) {
  const status = currentStatus(session);
  return {
    id: session.id,
    status,
    planId: session.planId,
    billing: session.billing,
    order: session.order,
    expiresAt: session.expiresAt,
    codeExpiresAt: session.codeExpiresAt,
    attemptsLeft: Math.max(0, MAX_ATTEMPTS - (session.attempts || 0)),
    resendAt: new Date(new Date(session.codeSentAt || 0).getTime() + RESEND_WAIT_MS).toISOString(),
    subscription: status === "paid" ? publicSub(session.subscription) : undefined,
    withAddon: session.withAddon,
    active: publicSub(active) ?? undefined,
  };
}

// Marks a checkout session as paid and activates the subscription (called once the verification code is correct)
function activateSession(sub, session) {
  const status = currentStatus(session);
  if (status === "paid") return;
  if (status !== "pending") throw new HttpError(410, status === "expired" ? "This checkout has expired" : "This checkout was cancelled");
  const start = new Date();
  session.status = "paid";
  session.paidAt = start.toISOString();
  session.subscription = {
    planId: session.planId,
    billing: session.billing,
    amountPaid: session.order.total,
    monthlyRate: round2(session.order.unit + session.order.addonUnit),
    addons: session.withAddon
      ? [{ planId: session.planId, name: PLAN_BY_ID[session.planId].addon.name, unit: session.order.addonUnit, charge: session.order.addonSubtotal, addedAt: start.toISOString() }]
      : [],
    orderId: session.id.slice(0, 8).toUpperCase(),
    startAt: start.toISOString(),
    endAt: addMonths(start, session.order.months).toISOString(),
  };
  if (sub.active) sub.history.push({ ...sub.active, status: "replaced" });
  sub.active = session.subscription; // <- the subscription becomes active only here
  saveSub(sub);
}

async function handleSubscription(req, res, parts) {
  const sub = loadSub();
  const active = getActive(sub);

  // GET /subscription
  if (parts.length === 1 && req.method === "GET") {
    return send(res, 200, { subscription: publicSub(active), employeeLimit: employeeLimitFor(active) });
  }

  // POST /subscription/deactivate  (called when the admin logs out)
  if (parts[1] === "deactivate" && parts.length === 2) {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    if (sub.active) sub.history.push({ ...sub.active, status: "deactivated", deactivatedAt: new Date().toISOString(), reason: "logout" });
    sub.active = null;
    for (const s of Object.values(sub.sessions)) if (s.status === "pending") s.status = "cancelled";
    saveSub(sub);
    return send(res, 200, { subscription: null, employeeLimit: employeeLimitFor(null) });
  }

  // POST /subscription/refund  – only within 5 hours of the purchase
  if (parts[1] === "refund" && parts.length === 2) {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    if (!active) throw new HttpError(404, "There is no active subscription to refund");
    const deadline = new Date(active.startAt).getTime() + REFUND_WINDOW_MS;
    if (Date.now() > deadline) throw new HttpError(403, "The refund window has closed – refunds are only possible within 5 hours of purchase");
    const refund = { orderId: active.orderId, planId: active.planId, amount: active.amountPaid, refundedAt: new Date().toISOString() };
    sub.history.push({ ...active, status: "refunded", refundedAt: refund.refundedAt, refundAmount: refund.amount });
    sub.active = null; // refunding deactivates the plan and its features
    saveSub(sub);
    return send(res, 200, { refund, subscription: null });
  }

  // POST /subscription/addons  { planId } – adds that plan's add-on to the active subscription (price goes up)
  if (parts[1] === "addons" && parts.length === 2) {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const { planId } = await readJson(req);
    if (!active) throw new HttpError(409, "Activate a plan first to add add-ons");
    const plan = PLAN_BY_ID[planId];
    if (!plan || !hasAddon(plan) || planId !== active.planId) throw new HttpError(400, "That add-on belongs to a different plan");
    active.addons = active.addons || [];
    if (active.addons.some((x) => x.planId === planId)) throw new HttpError(409, `${plan.addon.name} is already added`);
    const unit = plan.addon[active.billing];
    const remainingMonths = Math.max(0, (new Date(active.endAt) - Date.now()) / MS_PER_MONTH); // charged for the time left
    const charge = round2(unit * remainingMonths);
    const tax = round2(charge * TAX_RATE);
    active.addons.push({ planId, name: plan.addon.name, unit, charge, tax, total: round2(charge + tax), addedAt: new Date().toISOString() });
    active.amountPaid = round2(active.amountPaid + charge + tax);
    active.monthlyRate = round2(active.monthlyRate + unit);
    saveSub(sub);
    return send(res, 200, { subscription: publicSub(active), employeeLimit: employeeLimitFor(active) });
  }

  // POST /subscription/checkout  { planId, billing }
  if (parts[1] === "checkout" && parts.length === 2) {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const { planId, billing, addon } = await readJson(req);
    if (!PLAN_BY_ID[planId] || PLAN_RANK[planId] === 0) throw new HttpError(400, "Choose a paid plan (Business or Enterprise)");
    if (!BILLINGS.includes(billing)) throw new HttpError(400, "billing must be monthly or yearly");
    if (addon && !hasAddon(PLAN_BY_ID[planId])) throw new HttpError(400, "This plan has no add-on");
    if (active && PLAN_RANK[planId] <= PLAN_RANK[active.planId]) {
      throw new HttpError(409, `You already have an active ${PLAN_BY_ID[active.planId].name} plan until ${active.endAt.slice(0, 10)}`);
    }
    // drop stale sessions
    for (const [k, s] of Object.entries(sub.sessions)) if (Date.now() - new Date(s.createdAt) > 24 * 3600 * 1000) delete sub.sessions[k];
    const session = {
      id: crypto.randomBytes(16).toString("hex"),
      planId,
      billing,
      order: computeOrder(planId, billing, Boolean(addon)),
      withAddon: Boolean(addon),
      status: "pending", // pending -> paid | cancelled | expired
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    };
    const code = issueCode(session);
    sub.sessions[session.id] = session;
    saveSub(sub);
    return send(res, 201, { ...sessionView(session), demoCode: SHOW_CODE ? code : undefined });
  }

  // /subscription/session/:id[/verify | /resend]
  if (parts[1] === "session" && parts[2] && parts.length <= 4) {
    const session = sub.sessions[parts[2]];
    if (!session) throw new HttpError(404, "Checkout session not found");

    if (parts[3] === "verify") {
      if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
      const status = currentStatus(session);
      if (status === "paid") return send(res, 200, sessionView(session, sub.active));
      if (status !== "pending") throw new HttpError(410, status === "expired" ? "This checkout has expired – please start again" : "This checkout was cancelled");
      const { code } = await readJson(req);
      if (!/^\d{6}$/.test(String(code || ""))) throw new HttpError(400, "Enter the 6-digit code");
      if (new Date(session.codeExpiresAt) <= new Date()) throw new HttpError(410, "This code has expired – request a new one");
      if ((session.attempts || 0) >= MAX_ATTEMPTS) throw new HttpError(429, "Too many wrong attempts – request a new code");
      const expected = Buffer.from(session.codeHash, "hex");
      const given = Buffer.from(hashCode(session, String(code)), "hex");
      if (!crypto.timingSafeEqual(expected, given)) {
        session.attempts = (session.attempts || 0) + 1;
        saveSub(sub);
        const left = MAX_ATTEMPTS - session.attempts;
        throw new HttpError(400, left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.` : "Too many wrong attempts – request a new code");
      }
      activateSession(sub, session);
      return send(res, 200, sessionView(session, sub.active));
    }

    if (parts[3] === "resend") {
      if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
      if (currentStatus(session) !== "pending") throw new HttpError(410, "This checkout is no longer open");
      const wait = new Date(session.codeSentAt).getTime() + RESEND_WAIT_MS - Date.now();
      if (wait > 0) throw new HttpError(429, `Please wait ${Math.ceil(wait / 1000)} seconds before requesting a new code`);
      const code = issueCode(session);
      saveSub(sub);
      return send(res, 200, { ...sessionView(session), demoCode: SHOW_CODE ? code : undefined });
    }

    if (req.method === "GET") return send(res, 200, sessionView(session, active));
    if (req.method === "DELETE") {
      if (session.status === "pending") session.status = "cancelled";
      saveSub(sub);
      return send(res, 200, sessionView(session, active));
    }
  }
  throw new HttpError(404, "Not found");
}

/* ----------------------------- authentication --------------------------- */
// Server-side login: every API call except /auth/* and the public /uploads/* files needs a valid session token.
// Passwords: the default rule of the app ("<username>1234") until the user resets it; a reset password is stored hashed
// (scrypt) in server/data/auth.json. Session tokens are random, only their SHA-256 hash is stored.
const AUTH_FILE = path.join(DATA_DIR, "auth.json");
const SESSION_TTL_AUTH_MS = 12 * 60 * 60 * 1000; // 12 hours
const LOGIN_MAX_FAILS = 5;
const LOGIN_LOCK_MS = 60 * 1000;
const RESET_CODE_TTL_MS = 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;
const SHOW_RESET_CODE = process.env.AUTH_CODE_DISPLAY !== "off"; // "off": the reset code is only printed in this terminal

function loadAuth() {
  try {
    const a = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
    return { passwords: a.passwords || {}, sessions: a.sessions || {} };
  } catch {
    return { passwords: {}, sessions: {} };
  }
}
function saveAuth(a) {
  const tmp = AUTH_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(a, null, 2));
  fs.renameSync(tmp, AUTH_FILE);
}
const sha = (v) => crypto.createHash("sha256").update(String(v)).digest("hex");
const loginKey = (identifier) => String(identifier || "").trim().toLowerCase();
const pwHash = (password, salt) => crypto.scryptSync(String(password), salt, 32).toString("hex");
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

function passwordOk(identifier, password) {
  const clean = String(identifier || "").trim();
  const key = loginKey(clean);
  const saved = loadAuth().passwords[key];
  if (saved) return safeEqual(pwHash(password, saved.salt), saved.hash); // once reset, only the new password works
  const base = clean.includes("@") ? clean.split("@")[0] : clean;
  return safeEqual(password, `${clean}1234`) || safeEqual(password, `${base}1234`);
}

const loginFails = new Map(); // ip|key -> { count, until }
function clientIp(req) {
  return req.socket?.remoteAddress || "unknown";
}

function requireAuth(req) {
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.authorization || "");
  if (m) {
    const auth = loadAuth();
    const s = auth.sessions[sha(m[1])];
    if (s && s.exp > Date.now()) return s;
    if (s) {
      delete auth.sessions[sha(m[1])];
      saveAuth(auth);
    }
  }
  throw new HttpError(401, "Please sign in to continue.");
}

const resets = new Map(); // key -> { hash, exp, attempts }
function checkResetCode(key, code, consume) {
  const r = resets.get(key);
  if (!r || r.exp < Date.now()) {
    resets.delete(key);
    throw new HttpError(410, "OTP expired! Please click Resend OTP.");
  }
  if (r.attempts >= RESET_MAX_ATTEMPTS) {
    resets.delete(key);
    throw new HttpError(429, "Too many wrong attempts. Please request a new OTP.");
  }
  if (!safeEqual(sha(`${key}:${code}`), r.hash)) {
    r.attempts += 1;
    throw new HttpError(400, "Invalid OTP! Please enter the exact 5-digit OTP.");
  }
  if (consume) resets.delete(key);
}

async function handleAuth(req, res, parts) {
  const action = parts.slice(1).join("/");

  if (action === "login" && req.method === "POST") {
    const { identifier, password } = await readJson(req);
    const key = loginKey(identifier);
    if (!key) throw new HttpError(400, "Please enter your Email or Username.");
    const fk = `${clientIp(req)}|${key}`;
    const f = loginFails.get(fk);
    if (f && f.until > Date.now()) throw new HttpError(429, `Too many failed attempts. Try again in ${Math.ceil((f.until - Date.now()) / 1000)} seconds.`);
    if (!passwordOk(identifier, password ?? "")) {
      const c = (f && f.until && f.until <= Date.now() ? 0 : f?.count || 0) + 1;
      loginFails.set(fk, { count: c, until: c >= LOGIN_MAX_FAILS ? Date.now() + LOGIN_LOCK_MS : 0 });
      throw new HttpError(401, `Invalid password! Password must be "${String(identifier).trim()}1234"`);
    }
    loginFails.delete(fk);
    const clean = String(identifier).trim();
    const name = clean.includes("@") ? clean.split("@")[0] : clean;
    const email = clean.includes("@") ? clean : `${name.toLowerCase()}@company.com`;
    const token = crypto.randomBytes(32).toString("hex");
    const auth = loadAuth();
    for (const [h, s] of Object.entries(auth.sessions)) if (s.exp <= Date.now()) delete auth.sessions[h]; // drop expired sessions
    auth.sessions[sha(token)] = { key, name, email, exp: Date.now() + SESSION_TTL_AUTH_MS };
    saveAuth(auth);
    return send(res, 200, { token, user: { name, email }, expiresAt: new Date(Date.now() + SESSION_TTL_AUTH_MS).toISOString() });
  }

  if (action === "logout" && req.method === "POST") {
    const m = /^Bearer\s+(\S+)$/.exec(req.headers.authorization || "");
    if (m) {
      const auth = loadAuth();
      delete auth.sessions[sha(m[1])];
      saveAuth(auth);
    }
    return send(res, 200, { success: true });
  }

  if (action === "me" && req.method === "GET") {
    const s = requireAuth(req);
    return send(res, 200, { user: { name: s.name, email: s.email } });
  }

  if (action === "reset/request" && req.method === "POST") {
    const { identifier } = await readJson(req);
    const key = loginKey(identifier);
    if (!key) throw new HttpError(400, "Please enter your registered email address.");
    const code = String(crypto.randomInt(0, 100000)).padStart(5, "0");
    resets.set(key, { hash: sha(`${key}:${code}`), exp: Date.now() + RESET_CODE_TTL_MS, attempts: 0 });
    console.log(`[auth] password reset code for ${key}: ${code} (valid ${RESET_CODE_TTL_MS / 1000}s)`);
    return send(res, 200, { sent: true, expiresInSeconds: RESET_CODE_TTL_MS / 1000, demoCode: SHOW_RESET_CODE ? code : undefined });
  }

  if (action === "reset/check" && req.method === "POST") {
    const { identifier, code } = await readJson(req);
    checkResetCode(loginKey(identifier), String(code || ""), false);
    return send(res, 200, { valid: true });
  }

  if (action === "reset/confirm" && req.method === "POST") {
    const { identifier, code, newPassword } = await readJson(req);
    const key = loginKey(identifier);
    if (String(newPassword || "").trim().length < 4) throw new HttpError(400, "Please enter a new password (minimum 4 characters).");
    checkResetCode(key, String(code || ""), true);
    const salt = crypto.randomBytes(16).toString("hex");
    const auth = loadAuth();
    auth.passwords[key] = { salt, hash: pwHash(newPassword, salt) };
    for (const [h, s] of Object.entries(auth.sessions)) if (s.key === key) delete auth.sessions[h]; // sign out other devices
    saveAuth(auth);
    return send(res, 200, { success: true });
  }

  throw new HttpError(404, "Not found");
}

/* ------------------------------- routes -------------------------------- */
async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const parts = url.pathname.split("/").filter(Boolean);

  if (req.method === "OPTIONS") return send(res, 204, undefined);

  // static uploads
  if (parts[0] === "uploads" && parts.length === 2 && req.method === "GET") {
    const file = path.join(UPLOAD_DIR, path.basename(parts[1]));
    if (!fs.existsSync(file)) throw new HttpError(404, "File not found");
    const type = EXT_TO_MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
    return send(res, 200, fs.readFileSync(file), {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
    });
  }

  if (parts[0] === "auth") return handleAuth(req, res, parts);

  requireAuth(req); // everything below needs a signed-in user

  if (parts[0] === "subscription") return handleSubscription(req, res, parts);

  if (parts[0] !== "employees") throw new HttpError(404, "Not found");

  const db = loadDb();
  const id = parts[1] !== undefined ? Number(parts[1]) : null;
  if (parts.length > 2 || (parts[1] !== undefined && !Number.isInteger(id))) throw new HttpError(404, "Not found");

  if (id === null) {
    if (req.method === "GET") return send(res, 200, db.employees);
    if (req.method === "POST") {
      const input = await readJson(req);
      const limit = employeeLimitFor(getActive(loadSub())); // plan feature: employee cap
      if (limit !== null && db.employees.length >= limit) {
        const planName = PLAN_BY_ID[getActive(loadSub())?.planId || "starter"].name;
        throw new HttpError(403, `Your ${planName} plan allows up to ${limit} employees. Upgrade your subscription to add more.`);
      }
      const employee = buildEmployee(input);
      if (db.employees.some((x) => x.email.toLowerCase() === employee.email.toLowerCase())) {
        throw new HttpError(409, "An employee with this email already exists");
      }
      employee.id = db.nextId++;
      employee.createdAt = new Date().toISOString();
      applyUploads(input, employee);
      db.employees.push(employee);
      saveDb(db);
      return send(res, 201, employee);
    }
    throw new HttpError(405, "Method not allowed");
  }

  const index = db.employees.findIndex((x) => x.id === id);
  if (index === -1) throw new HttpError(404, "Employee not found");
  const current = db.employees[index];

  if (req.method === "GET") return send(res, 200, current);

  if (req.method === "PUT" || req.method === "PATCH") {
    const input = await readJson(req);
    const employee = buildEmployee(input, current);
    if (db.employees.some((x) => x.id !== id && x.email.toLowerCase() === employee.email.toLowerCase())) {
      throw new HttpError(409, "An employee with this email already exists");
    }
    applyUploads(input, employee, current);
    employee.id = id;
    employee.updatedAt = new Date().toISOString();
    db.employees[index] = employee;
    saveDb(db);
    return send(res, 200, employee);
  }

  if (req.method === "DELETE") {
    db.employees.splice(index, 1);
    saveDb(db);
    removeUpload(current.photo);
    (current.certifications || []).forEach((c) => removeUpload(c.url));
    return send(res, 200, { success: true, id });
  }

  throw new HttpError(405, "Method not allowed");
}

http
  .createServer((req, res) => {
    handle(req, res).catch((err) => {
      const status = err instanceof HttpError ? err.status : 500;
      if (status === 500) console.error(err);
      if (!res.headersSent) send(res, status, { error: status === 500 ? "Internal server error" : err.message });
    });
  })
  .listen(PORT, () => {
    console.log(`Employee API running at http://localhost:${PORT}`);
    console.log("Login is enforced by the server: all employee / subscription endpoints need a signed-in user (token). Password reset codes are printed here as [auth] ...");
    console.log("Subscription payments are verified with a 6-digit code (printed here as [payment] ... and shown in the checkout window)");
  });
