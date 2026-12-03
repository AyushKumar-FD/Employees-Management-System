import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";

// Counts up/down to `value` with Motion whenever it changes
function AnimatedNumber({ value, duration = 0.9 }) {
  const ref = useRef(null);
  const current = useRef(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduceMotion) {
      node.textContent = value;
      current.current = value;
      return;
    }
    const controls = animate(current.current, value, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => {
        current.current = v;
        node.textContent = Math.round(v);
      },
    });
    return () => controls.stop();
  }, [value, duration, reduceMotion]);

  return <span ref={ref}>{value}</span>;
}

export default AnimatedNumber;
