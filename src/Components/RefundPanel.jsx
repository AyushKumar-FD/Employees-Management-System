import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import api from "../services/api";
import { MotionButton } from "./MotionButton";
import { formatDateTime, money } from "../config/plans";

const pad = (n) => String(n).padStart(2, "0");
const fmtLeft = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}h ${pad(Math.floor((s % 3600) / 60))}m ${pad(s % 60)}s`;
};

// Refund request – only possible within 5 hours of buying the plan
function RefundPanel({ subscription, plan, onRefunded }) {
  const queryClient = useQueryClient();
  const deadline = new Date(subscription.refundableUntil).getTime();
  const [now, setNow] = useState(Date.now());
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const left = deadline - now;
  const open = left > 0;

  async function requestRefund() {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/subscription/refund");
      setConfirming(false);
      onRefunded(data.refund);
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    } catch (err) {
      setError(err.response?.data?.error || "Could not reach the server. Please try again.");
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rf-panel">
      <div className="rf-info">
        <b>{open ? "Refund available" : "Refund window closed"}</b>
        <span>
          {open
            ? `Request a refund within ${fmtLeft(left)} (until ${formatDateTime(subscription.refundableUntil)}).`
            : "Refunds are only possible within 5 hours of purchase."}
        </span>
      </div>
      <button type="button" className="btn btn-sm" disabled={!open} onClick={() => setConfirming(true)}>
        <span className="btn-text">Request refund</span>
      </button>

      {createPortal(
        <AnimatePresence>
          {confirming && (
            <motion.div className="co-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div
                className="co-modal rf-modal"
                role="dialog"
                aria-modal="true"
                aria-label="Confirm refund"
                initial={{ opacity: 0, y: 30, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 300, damping: 26 }}
              >
                <h3 className="co-title">Request a refund?</h3>
                <p className="ok-msg">
                  Your <b>{plan.name}</b> plan will be deactivated and <b>{money(subscription.amountPaid)}</b> will be refunded. This can't be undone.
                </p>
                {error && <p className="co-api-error" role="alert">{error}</p>}
                <div className="rf-actions">
                  <button type="button" className="btn" onClick={() => setConfirming(false)}>
                    <span className="btn-text">Keep my plan</span>
                  </button>
                  <MotionButton type="button" className="btn btn-accent" onClick={requestRefund} disabled={busy}>
                    <span className="btn-text">{busy ? "Processing…" : "Confirm refund"}</span>
                  </MotionButton>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

export default RefundPanel;
