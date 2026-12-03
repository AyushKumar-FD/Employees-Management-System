import { useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import { motion, AnimatePresence } from "motion/react";
import AnimatedNumber from "../Components/AnimatedNumber";
import { MotionButton } from "../Components/MotionButton";
import SubscriptionCheckout from "../Components/SubscriptionCheckout";
import RefundPanel from "../Components/RefundPanel";
import useSubscription from "../hooks/useSubscription";
import { PLANS, PLAN_RANK, formatDateTime, money, computeOrder, savePercent, hasAddon } from "../config/plans";

const CTA_TEXT = { starter: "Current plan", business: "Select plan", enterprise: "Select plan" };

const PlanIcon = ({ kind }) => {
  const common = { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinejoin: "round", strokeLinecap: "round" };
  if (kind === "star") return <svg {...common}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>;
  if (kind === "gem") return <svg {...common}><path d="M6 4h12l4 5-10 12L2 9z" /><path d="M2 9h20M9 4l-2 5 5 12 5-12-2-5" /></svg>;
  return <svg {...common}><path d="M12 2l10 10-10 10L2 12z" /></svg>;
};

const Check = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
);
const Cross = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
);

const listVariants = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.25 } } };
const itemVariants = { hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: "easeOut" } } };

function Subscription() {
  const [billing, setBilling] = useState("yearly");
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("plans"); // "plans" | "checkout"
  const { subscription, planId: activeId, plan: activePlan } = useSubscription();
  const queryClient = useQueryClient();
  const [cartAddon, setCartAddon] = useState(false); // add-on included in the plan being selected
  const [notice, setNotice] = useState(null); // { type: "ok" | "error", text }
  const [refund, setRefund] = useState(null); // refund result popup

  const flash = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };
  const choose = (id) => {
    if (id !== selectedId) setCartAddon(false);
    setSelectedId(id);
  };

  // "+ Add on": on the active plan it is added to the subscription right away, otherwise it joins the selected plan's order
  async function handleAddon(plan, isActive, buyable, isSelected) {
    if (isActive) {
      try {
        const { data } = await api.post("/subscription/addons", { planId: plan.id });
        queryClient.invalidateQueries({ queryKey: ["subscription"] });
        const added = data.subscription.addons.find((x) => x.planId === plan.id);
        flash("ok", `${plan.addon.name} added – your price is now ${money(data.subscription.monthlyRate)}/month (charged ${money(added.total)} for the rest of your plan).`);
      } catch (err) {
        flash("error", err.response?.data?.error || "Could not add the add-on. Is the backend running?");
      }
    } else if (buyable) {
      choose(plan.id);
      setCartAddon((c) => (isSelected ? !c : true));
    }
  }

  const selectedPlan = PLANS.find((p) => p.id === selectedId) || null;
  const activeRank = PLAN_RANK[activeId];

  // a plan can be bought when it is a paid plan above the one currently active
  const canBuy = (plan) => PLAN_RANK[plan.id] > 0 && PLAN_RANK[plan.id] > activeRank;

  const select = (plan) => canBuy(plan) && choose(plan.id);

  if (view === "checkout" && selectedPlan) {
    return (
      <SubscriptionCheckout
        plan={selectedPlan}
        withAddon={cartAddon && hasAddon(selectedPlan)}
        billing={billing}
        onBillingChange={setBilling}
        onBack={() => setView("plans")}
        onDone={() => {
          setSelectedId(null);
          setCartAddon(false);
          setView("plans");
        }}
      />
    );
  }

  return (
    <div className="sub-page">
      <motion.div
        className="sub-head"
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div>
          <h1 className="sub-title">Subscription Plans</h1>
          <p className="sub-subtitle">Save up to 20% per year – pick the plan that fits your company size.</p>
        </div>

        <div className="sub-toggle" role="tablist" aria-label="Billing period">
          {["monthly", "yearly"].map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={billing === p}
              className={`sub-toggle-btn ${billing === p ? "is-active" : ""}`}
              onClick={() => setBilling(p)}
            >
              {billing === p && (
                <motion.span
                  layoutId="sub-toggle-pill"
                  className="sub-toggle-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="sub-toggle-label">{p === "monthly" ? "Monthly" : "Yearly"}</span>
            </button>
          ))}
        </div>
      </motion.div>

      <AnimatePresence>
        {notice && (
          <motion.div
            key="notice"
            className={`sub-notice sub-notice--${notice.type}`}
            role="status"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {notice.text}
          </motion.div>
        )}
      </AnimatePresence>

      {subscription && (
        <motion.div className="sub-active" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <div className="sub-active-top">
            <span className="sub-active-dot" />
            <b>{activePlan.name} plan is active</b>
            <span className="sub-active-rate">
              {money(subscription.monthlyRate)}/month{subscription.addons?.length ? ` incl. ${subscription.addons.map((x) => x.name).join(", ")}` : ""}
            </span>
            <span className="sub-active-dates">
              {formatDateTime(subscription.startAt)} → {formatDateTime(subscription.endAt)}
            </span>
          </div>
          <div className="sub-active-features">
            {activePlan.features
              .filter(([, on]) => on)
              .map(([label]) => (
                <span key={label} className="sub-active-chip">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
                  {label}
                </span>
              ))}
          </div>
          <RefundPanel key={subscription.orderId} subscription={subscription} plan={activePlan} onRefunded={setRefund} />
        </motion.div>
      )}

      <div className="sub-grid">
        {PLANS.map((plan, i) => {
          const isActiveCard = plan.id === activeId && (plan.id !== "starter" || !subscription);
          const addonAdded = isActiveCard ? Boolean(subscription?.addons?.some((x) => x.planId === plan.id)) : selectedId === plan.id && cartAddon;
          const price = plan[billing] + (addonAdded && hasAddon(plan) ? plan.addon[billing] : 0);
          const addon = plan.addon;
          const isActive = plan.id === activeId && (plan.id !== "starter" || !subscription);
          const buyable = canBuy(plan);
          const isSelected = selectedId === plan.id;
          const pct = savePercent(plan);
          return (
            <motion.article
              key={plan.id}
              className={`sub-card sub-card--${plan.tone} ${plan.featured ? "is-featured" : ""} ${isSelected ? "is-selected" : ""} ${buyable ? "is-buyable" : ""}`}
              initial={{ opacity: 0, y: 50, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -8 }}
              onClick={() => select(plan)}
              aria-pressed={buyable ? isSelected : undefined}
            >
              <AnimatePresence>
                {(isSelected || isActive) && (
                  <motion.span
                    className={`sub-tag ${isActive ? "sub-tag--active" : ""}`}
                    initial={{ opacity: 0, scale: 0.5, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  >
                    {isActive ? "Active" : "✓ Selected"}
                  </motion.span>
                )}
              </AnimatePresence>

              <div className="sub-card-top">
                <motion.span
                  className="sub-plan-icon"
                  whileHover={{ rotate: 12, scale: 1.12 }}
                  animate={plan.featured ? { y: [0, -4, 0] } : undefined}
                  transition={plan.featured ? { repeat: Infinity, duration: 2.8, ease: "easeInOut" } : undefined}
                >
                  <PlanIcon kind={plan.icon} />
                </motion.span>
                <h3 className="sub-plan-name">{plan.name}</h3>
                <p className="sub-plan-desc">{plan.blurb}</p>

                <div className="sub-price-row">
                  <span className="sub-price">
                    $<AnimatedNumber value={price} duration={0.6} />
                  </span>
                  <span className="sub-price-meta">
                    {addonAdded && hasAddon(plan) && <em className="sub-save">+ {plan.addon.name} ${plan.addon[billing]}</em>}
                    {pct > 0 && billing === "yearly" && !addonAdded && <em className="sub-save">Save {pct}%</em>}
                    <span>/{billing === "yearly" ? "Month, billed yearly" : "Month"}</span>
                  </span>
                </div>

                <MotionButton
                  type="button"
                  className={`btn sub-cta ${plan.featured ? "sub-cta--light" : ""}`}
                  disabled={!buyable}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isSelected) choose(plan.id);
                    else setView("checkout");
                  }}
                >
                  <span className="btn-text">
                    {isActive || (plan.id === "starter" && !buyable)
                      ? isActive
                        ? "Current plan"
                        : "Included in your plan"
                      : !buyable
                      ? "Included in your plan"
                      : isSelected
                      ? "Proceed to checkout →"
                      : CTA_TEXT[plan.id]}
                  </span>
                </MotionButton>
              </div>

              <div className="sub-card-body">
                <h4 className="sub-includes">{plan.includesTitle}</h4>
                <motion.ul className="sub-features" variants={listVariants} initial="hidden" animate="show">
                  {plan.features.map(([label, on]) => (
                    <motion.li key={label} variants={itemVariants} className={on ? "" : "is-off"}>
                      <span className={`sub-tick ${on ? "is-on" : "is-off"}`}>{on ? <Check /> : <Cross />}</span>
                      {label}
                    </motion.li>
                  ))}
                </motion.ul>
              </div>

              <div className="sub-addon" onClick={(e) => e.stopPropagation()}>
                <h5>{addon.name}</h5>
                <p className="sub-addon-note">{addon.note}</p>
                <ul>
                  {addon.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
                <div className="sub-addon-foot">
                  {addon.allIncluded ? (
                    <span className="sub-included"><Check /> All included</span>
                  ) : (
                    <>
                      <span className="sub-addon-price">
                        $<AnimatedNumber value={addon[billing]} duration={0.6} />
                        <small>/Month</small>
                      </span>
                      <MotionButton
                        type="button"
                        className="btn btn-sm sub-addon-btn"
                        disabled={!hasAddon(plan) || (!isActive && !buyable) || (isActive && addonAdded)}
                        title={!hasAddon(plan) ? "Add-ons need a paid plan" : undefined}
                        onClick={() => handleAddon(plan, isActive, buyable, isSelected)}
                      >
                        <span className="btn-text">{addonAdded ? "✓ Added" : "+ Add on"}</span>
                      </MotionButton>
                    </>
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      <AnimatePresence>
        {selectedPlan && (
          <motion.div
            className="sub-bar"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
          >
            <div className="sub-bar-info">
              <b>{selectedPlan.name}</b>{cartAddon ? ` + ${selectedPlan.addon.name}` : ""} · {billing === "yearly" ? "Yearly" : "Monthly"} · ${computeOrder(selectedPlan.id, billing, cartAddon).unit + computeOrder(selectedPlan.id, billing, cartAddon).addonUnit}/mo
              <small>{money(computeOrder(selectedPlan.id, billing, cartAddon).subtotal)} billed {billing === "yearly" ? "annually" : "monthly"} + tax</small>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => { setSelectedId(null); setCartAddon(false); }}>
              <span className="btn-text">Clear</span>
            </button>
            <MotionButton type="button" className="btn btn-accent" onClick={() => setView("checkout")}>
              <span className="btn-text">Proceed to checkout →</span>
            </MotionButton>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.section
        className="sub-custom"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        <div className="sub-custom-blob" aria-hidden="true" />
        <div className="sub-custom-text">
          <span className="sub-custom-kicker">Build your own package</span>
          <h3>Custom Plan</h3>
          <p>Need something specific? Build a package around your departments, headcount and the reports you need.</p>
        </div>
        <MotionButton type="button" className="btn sub-custom-btn">
          <span className="btn-text">Customise plan</span>
        </MotionButton>
      </motion.section>


      {createPortal(
        <AnimatePresence>
          {refund && (
            <motion.div className="co-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div className="co-modal" role="dialog" aria-modal="true" initial={{ opacity: 0, y: 30, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}>
                <motion.div className="ok-badge" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
                </motion.div>
                <h3 className="ok-title">Refund requested</h3>
                <p className="ok-msg">
                  <b>{money(refund.amount)}</b> for order <b>#{refund.orderId}</b> will be returned to your original payment method. Your plan has been deactivated.
                </p>
                <button type="button" className="btn btn-accent ok-done" onClick={() => setRefund(null)}>
                  <span className="btn-text">Done</span>
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

export default Subscription;
