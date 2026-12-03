import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionValue, useSpring } from "motion/react";

// Spring hover/press + magnetic pull (Motion). `btn-motion` stops the CSS transform transition from fighting Motion.
const spring = { type: "spring", stiffness: 420, damping: 22 };
const MAGNET_STRENGTH = 0.3;
const MAX_PULL = 10; // px

function useMagnetic(disabled) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const smoothX = useSpring(x, { stiffness: 260, damping: 16, mass: 0.6 });
  const smoothY = useSpring(y, { stiffness: 260, damping: 16, mass: 0.6 });
  const clamp = (v) => Math.max(-MAX_PULL, Math.min(MAX_PULL, v));

  return {
    style: { x: smoothX, y: smoothY },
    onMouseMove: (e) => {
      if (disabled) return;
      const rect = e.currentTarget.getBoundingClientRect();
      // rect includes the current pull, so remove it to measure from the button's resting centre
      const cx = rect.left + rect.width / 2 - smoothX.get();
      const cy = rect.top + rect.height / 2 - smoothY.get();
      x.set(clamp((e.clientX - cx) * MAGNET_STRENGTH));
      y.set(clamp((e.clientY - cy) * MAGNET_STRENGTH));
    },
    onMouseLeave: () => {
      x.set(0);
      y.set(0);
    },
  };
}

function interaction(disabled) {
  return disabled ? {} : { whileHover: { scale: 1.04 }, whileTap: { scale: 0.94 } };
}

export const MotionButton = forwardRef(function MotionButton({ className = "", disabled, style, ...props }, ref) {
  const magnet = useMagnetic(disabled);
  return (
    <motion.button
      ref={ref}
      className={`${className} btn-motion`}
      disabled={disabled}
      transition={spring}
      {...interaction(disabled)}
      {...magnet}
      style={{ ...style, ...magnet.style }}
      {...props}
    />
  );
});

const MotionRouterLink = motion.create(Link);

export function MotionLink({ className = "", style, ...props }) {
  const magnet = useMagnetic(false);
  return (
    <MotionRouterLink
      className={`${className} btn-motion`}
      transition={spring}
      {...interaction(false)}
      {...magnet}
      style={{ ...style, ...magnet.style }}
      {...props}
    />
  );
}
