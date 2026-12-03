import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import api from "../services/api";
import { MotionButton } from "./MotionButton";
import { computeOrder, formatDateTime, money, savePercent } from "../config/plans";

const METHODS = [
  { id: "card", label: "Credit/Debit Card" },
  { id: "paypal", label: "PayPal" },
  { id: "wallet", label: "Apple Pay" },
];

const Tick = ({ size = 11 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

const digits = (v) => v.replace(/\D/g, "");
const fmtCard = (v) => digits(v).slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
const fmtExpiry = (v) => {
  const d = digits(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
};

function validate(form, method) {
  const e = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Enter a valid email address";
  if (method === "card") {
    const n = digits(form.card).length;
    if (n < 13 || n > 19) e.card = "Enter a valid card number";
    const [mm, yy] = form.expiry.split("/").map((x) => digits(x));
    const month = Number(mm);
    const year = 2000 + Number(yy);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);
    if (!mm || !yy || yy.length !== 2 || month < 1 || month > 12 || endOfMonth < new Date()) e.expiry = "Invalid expiry";
    if (!/^\d{3,4}$/.test(form.cvc)) e.cvc = "Invalid CVC";
    if (form.zip.trim().length < 3) e.zip = "Enter your zip code";
  }
  if (!form.terms) e.terms = "Please accept the terms and conditions";
  return e;
}

function Field({ label, value, onChange, error, type = "text", inputMode, autoComplete, maxLength, children, className = "" }) {
  return (
    <div className={`co-field ${error ? "has-error" : ""} ${className}`}>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder=" "
        inputMode={inputMode}
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-label={label}
        aria-invalid={Boolean(error)}
      />
      <span className="co-ph">
        {label} <i>*</i>
      </span>
      {children}
      {error && <small className="co-error">{error}</small>}
    </div>
  );
}

const pad = (n) => String(n).padStart(2, "0");

/* ------------------------- verification modal ------------------------- */
// The payment is confirmed with a 6-digit one-time code (checked by the server).
function VerifyModal({ session, plan, onPaid, onCancel }) {
  const [digits, setDigits] = useState(Array(6).fill(""));
  const [info, setInfo] = useState({
    demoCode: session.demoCode,
    codeExpiresAt: session.codeExpiresAt,
    resendAt: session.resendAt,
  });
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [shake, setShake] = useState(0);
  const refs = useRef([]);

  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(clock);
  }, []);
  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const codeLeft = Math.max(0, Math.ceil((new Date(info.codeExpiresAt) - now) / 1000));
  const resendLeft = Math.max(0, Math.ceil((new Date(info.resendAt) - now) / 1000));
  const code = digits.join("");

  function fail(message) {
    setError(message);
    setNotice("");
    setDigits(Array(6).fill(""));
    setShake((n) => n + 1);
    setTimeout(() => refs.current[0]?.focus(), 50);
  }

  async function verify(value) {
    if (busy || value.length !== 6) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(`/subscription/session/${session.id}/verify`, { code: value });
      onPaid(data);
    } catch (err) {
      fail(err.response?.data?.error || "Could not reach the server. Is the backend running? (npm run dev)");
    } finally {
      setBusy(false);
    }
  }

  function setDigit(i, raw) {
    const d = digits.slice();
    const typed = raw.replace(/\D/g, "");
    if (!typed) {
      d[i] = "";
      setDigits(d);
      return;
    }
    // typing / pasting several digits fills the following boxes
    typed.slice(0, 6 - i).split("").forEach((ch, k) => (d[i + k] = ch));
    setDigits(d);
    setError("");
    const next = Math.min(5, i + typed.length);
    refs.current[next]?.focus();
    if (d.every(Boolean)) verify(d.join(""));
  }

  function onKeyDown(i, e) {
    if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
  }

  async function resend() {
    setError("");
    try {
      const { data } = await api.post(`/subscription/session/${session.id}/resend`);
      setInfo({ demoCode: data.demoCode, codeExpiresAt: data.codeExpiresAt, resendAt: data.resendAt });
      setDigits(Array(6).fill(""));
      setNotice("A new code has been issued.");
      refs.current[0]?.focus();
    } catch (err) {
      setError(err.response?.data?.error || "Could not request a new code");
    }
  }

  return (
    <motion.div className="co-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-lenis-prevent>
      <motion.div
        className="co-modal vf-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Verify your payment"
        initial={{ opacity: 0, y: 40, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
      >
        <div className="vf-icon" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        </div>
        <h3 className="co-title">Verify your payment</h3>
        <p className="co-sub">
          {plan.name} plan · {session.billing === "yearly" ? "Yearly" : "Monthly"} · {money(session.order.total)}
        </p>

        {info.demoCode ? (
          <div className="vf-demo">
            <span>Demo mode – no SMS / email gateway is connected, so your code is shown here:</span>
            <b>{info.demoCode}</b>
            <button type="button" className="btn btn-sm" onClick={() => setDigit(0, info.demoCode)}>
              <span className="btn-text">Fill code</span>
            </button>
          </div>
        ) : (
          <p className="vf-note">Enter the 6-digit verification code printed in the server terminal.</p>
        )}

        <motion.div
          key={shake}
          className="vf-code"
          initial={{ x: 0 }}
          animate={shake ? { x: [0, -10, 10, -7, 7, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
          onPaste={(e) => {
            e.preventDefault();
            setDigit(0, e.clipboardData.getData("text"));
          }}
        >
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (refs.current[i] = el)}
              className={`vf-digit ${error ? "has-error" : ""}`}
              value={d}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={6}
              aria-label={`Digit ${i + 1}`}
              disabled={busy}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              onFocus={(e) => e.target.select()}
            />
          ))}
        </motion.div>

        <div className="vf-status" aria-live="polite">
          {error ? <span className="vf-error">{error}</span> : notice ? <span className="vf-ok">{notice}</span> : codeLeft > 0 ? <span>Code expires in {pad(Math.floor(codeLeft / 60))}:{pad(codeLeft % 60)}</span> : <span className="vf-error">This code has expired – request a new one.</span>}
        </div>

        <MotionButton type="button" className="btn btn-accent vf-submit" disabled={busy || code.length !== 6} onClick={() => verify(code)}>
          <span className="btn-text">{busy ? "Verifying…" : `Verify & pay ${money(session.order.total)}`}</span>
        </MotionButton>

        <div className="vf-links">
          <button type="button" className="vf-link" disabled={resendLeft > 0} onClick={resend}>
            {resendLeft > 0 ? `Resend code in ${resendLeft}s` : "Resend code"}
          </button>
          <button type="button" className="vf-link" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* --------------------------- success popup --------------------------- */
const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  angle: (i / 22) * Math.PI * 2,
  dist: 90 + ((i * 37) % 70),
  size: 6 + ((i * 5) % 6),
  delay: (i % 5) * 0.03,
}));

function SuccessModal({ purchase, plan, onDone }) {
  const rows = [
    ["Plan", `${plan.name}`],
    ["Billing", purchase.billing === "yearly" ? "Yearly" : "Monthly"],
    ...(purchase.addons?.length ? [["Add-on", purchase.addons.map((x) => x.name).join(", ")]] : []),
    ["Amount paid", money(purchase.amountPaid)],
    ["Order ID", `#${purchase.orderId}`],
    ["Valid from", formatDateTime(purchase.startAt)],
    ["Valid until", formatDateTime(purchase.endAt)],
    ["Refundable until", formatDateTime(purchase.refundableUntil)],
  ];
  return (
    <motion.div className="co-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-lenis-prevent>
      <motion.div
        className="co-modal ok-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Successful purchase"
        initial={{ opacity: 0, y: 40, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
      >
        <div className="ok-burst" aria-hidden="true">
          {CONFETTI.map((c, i) => (
            <motion.span
              key={i}
              className="ok-confetti"
              style={{ width: c.size, height: c.size, background: i % 3 === 0 ? "var(--accent)" : i % 3 === 1 ? "#22a559" : "#fbbf24" }}
              initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
              animate={{ x: Math.cos(c.angle) * c.dist, y: Math.sin(c.angle) * c.dist, opacity: 0, scale: 1, rotate: 240 }}
              transition={{ duration: 1.1, delay: 0.25 + c.delay, ease: "easeOut" }}
            />
          ))}
        </div>

        <motion.div className="ok-badge" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M5 12.5l4.5 4.5L19 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.35 }} />
          </svg>
        </motion.div>

        <h3 className="ok-title">Successful Purchase</h3>
        <p className="ok-msg">
          Thank you! Your <b>{plan.name}</b> plan is now active and all of its features are unlocked.
        </p>

        <dl className="ok-details">
          {rows.map(([k, v], i) => (
            <motion.div key={k} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 + i * 0.06 }}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </motion.div>
          ))}
        </dl>

        {plan.themeColors && (
          <p className="ok-unlock">
            <Tick /> Theme &amp; Colors panel unlocked
          </p>
        )}

        <MotionButton type="button" className="btn btn-accent ok-done" onClick={onDone}>
          <span className="btn-text">Done</span>
        </MotionButton>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------ checkout ------------------------------ */
function SubscriptionCheckout({ plan, withAddon = false, billing, onBillingChange, onBack, onDone }) {
  const user = useSelector((s) => s.auth.user);
  const queryClient = useQueryClient();
  const [method, setMethod] = useState("card");
  const [form, setForm] = useState({ email: user?.email || "", card: "", expiry: "", cvc: "", zip: "", terms: false });
  const [errors, setErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [apiError, setApiError] = useState("");
  const [session, setSession] = useState(null);
  const [purchase, setPurchase] = useState(null);
  const sessionRef = useRef(null);
  sessionRef.current = session;

  const order = useMemo(() => computeOrder(plan.id, billing, withAddon), [plan.id, billing, withAddon]);
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const included = plan.features.filter(([, on]) => on);
  const pct = savePercent(plan);

  // leaving the page while a verification is pending cancels that checkout session
  useEffect(
    () => () => {
      const s = sessionRef.current;
      if (s) api.delete(`/subscription/session/${s.id}`).catch(() => {});
    },
    []
  );

  async function startCheckout() {
    const found = validate(form, method);
    setErrors(found);
    if (Object.keys(found).length) return;
    setCreating(true);
    setApiError("");
    try {
      const { data } = await api.post("/subscription/checkout", { planId: plan.id, billing, addon: withAddon });
      setSession(data);
    } catch (err) {
      setApiError(err.response?.data?.error || "Could not reach the server. Is the backend running? (npm run dev)");
    } finally {
      setCreating(false);
    }
  }

  function cancelVerify() {
    if (session) api.delete(`/subscription/session/${session.id}`).catch(() => {});
    setSession(null);
  }

  const handlePaid = useMemo(
    () => (data) => {
      setSession(null);
      setPurchase(data.subscription);
      queryClient.invalidateQueries({ queryKey: ["subscription"] }); // unlocks plan features across the app
    },
    [queryClient]
  );

  return (
    <div className="co-page">
      <button type="button" className="co-back" onClick={onBack}>
        ← Back to plans
      </button>

      <div className="co-grid">
        {/* ------------------------- Payment Method ------------------------- */}
        <motion.section className="co-card" initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
          <h2 className="co-heading">Payment Method</h2>
          <hr className="co-rule" />

          <div className="co-methods" role="radiogroup" aria-label="Payment method">
            {METHODS.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={method === m.id} className={`co-method ${method === m.id ? "is-on" : ""}`} onClick={() => setMethod(m.id)}>
                <span className="co-radio">
                  <AnimatePresence>
                    {method === m.id && (
                      <motion.span key="t" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
                        <Tick size={10} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className={m.id === "card" ? "" : "co-method-name"}>{m.label}</span>
              </button>
            ))}
          </div>

          <p className="co-account">
            Billing details {user?.email && <span>· signed in as <b>{user.email}</b></span>}
          </p>

          <Field label="Email Address" value={form.email} onChange={set("email")} error={errors.email} type="email" autoComplete="email" />

          <AnimatePresence initial={false}>
            {method === "card" ? (
              <motion.div key="card" className="co-card-fields" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
                <Field label="Card Number" value={form.card} onChange={(v) => set("card")(fmtCard(v))} error={errors.card} inputMode="numeric" autoComplete="cc-number" maxLength={23}>
                  <span className="co-brands" aria-hidden="true">
                    <b>VISA</b>
                    <b>MC</b>
                    <b>AMEX</b>
                  </span>
                </Field>
                <div className="co-two">
                  <Field label="MM / YY" value={form.expiry} onChange={(v) => set("expiry")(fmtExpiry(v))} error={errors.expiry} inputMode="numeric" autoComplete="cc-exp" maxLength={7} />
                  <Field label="CVC" value={form.cvc} onChange={(v) => set("cvc")(digits(v).slice(0, 4))} error={errors.cvc} inputMode="numeric" autoComplete="cc-csc" maxLength={4} />
                </div>
                <Field label="Zip Code" value={form.zip} onChange={set("zip")} error={errors.zip} autoComplete="postal-code" maxLength={10} />
              </motion.div>
            ) : (
              <motion.p key="other" className="co-note" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                You'll confirm the payment with a 6-digit verification code in the next step.
              </motion.p>
            )}
          </AnimatePresence>

          <label className={`co-terms ${errors.terms ? "has-error" : ""}`}>
            <input type="checkbox" checked={form.terms} onChange={(e) => set("terms")(e.target.checked)} />
            <span className="co-radio">
              <AnimatePresence>
                {form.terms && (
                  <motion.span key="t" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
                    <Tick size={10} />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span>
              I have read and agree to the website <u>Terms and Conditions</u>
            </span>
          </label>
          {errors.terms && <small className="co-error co-error--static">{errors.terms}</small>}
          <p className="co-safe-note">Card details are only checked in your browser and are never sent or stored.</p>
        </motion.section>

        {/* -------------------------- Order Summary -------------------------- */}
        <motion.section className="co-card" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}>
          <div className="co-head-row">
            <h2 className="co-heading">Order Summary</h2>
            <span className="co-cancel-any">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M8.5 12.5l2.5 2.5 4.5-5" />
              </svg>
              Cancel Any Time
            </span>
          </div>
          <hr className="co-rule" />

          <div className="co-billing" role="radiogroup" aria-label="Billing period">
            {["monthly", "yearly"].map((b) => (
              <button key={b} type="button" role="radio" aria-checked={billing === b} className={`co-bill ${billing === b ? "is-on" : ""}`} onClick={() => onBillingChange(b)}>
                {billing === b && <motion.span layoutId="co-bill-bg" className="co-bill-bg" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="co-radio">
                  <AnimatePresence>
                    {billing === b && (
                      <motion.span key="t" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
                        <Tick size={10} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className="co-bill-text">
                  {b === "monthly" ? "Monthly" : "Yearly"} <b>${(b === "monthly" ? plan.monthly : plan.yearly) + (withAddon ? plan.addon[b] : 0)}/Mo</b>
                </span>
                {b === "yearly" && pct > 0 && <span className="co-off">-{pct}%</span>}
              </button>
            ))}
          </div>

          <p className="co-included-title">Plan Included:</p>
          <motion.ul className="co-included" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.2 } } }}>
            {included.map(([label]) => (
              <motion.li key={label} variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}>
                <span className="co-check">
                  <Tick size={9} />
                </span>
                {label}
              </motion.li>
            ))}
          </motion.ul>

          <div className="co-line co-line--main">
            <span>{plan.name} plan</span>
            <b>{money(order.planSubtotal)}</b>
          </div>
          {withAddon && (
            <div className="co-line co-line--addon">
              <span>+ {plan.addon.name} add-on</span>
              <b>{money(order.addonSubtotal)}</b>
            </div>
          )}
          <p className="co-billed">Billed {billing === "yearly" ? "Annually" : "Monthly"}</p>
          <div className="co-line">
            <span>Tax (18%)</span>
            <b>{money(order.tax)}</b>
          </div>
          <div className="co-line co-line--total">
            <span>Total</span>
            <b>
              <motion.span key={order.total} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} style={{ display: "inline-block" }}>
                {money(order.total)}
              </motion.span>
            </b>
          </div>

          {apiError && <p className="co-api-error" role="alert">{apiError}</p>}

          <MotionButton type="button" className="btn btn-accent co-start" onClick={startCheckout} disabled={creating}>
            <span className="btn-text">{creating ? "Starting…" : "Start My Subscription"}</span>
          </MotionButton>
          <p className="co-secure">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Secure Transactions
          </p>
        </motion.section>
      </div>

      {createPortal(
        <AnimatePresence>
          {session && <VerifyModal key={session.id} session={session} plan={plan} onPaid={handlePaid} onCancel={cancelVerify} />}
          {purchase && <SuccessModal key="ok" purchase={purchase} plan={plan} onDone={onDone} />}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

export default SubscriptionCheckout;
