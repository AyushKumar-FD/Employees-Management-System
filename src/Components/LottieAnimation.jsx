import { useMemo } from "react";
import * as LottieModule from "lottie-react";
import { useReducedMotion } from "motion/react";
import { createLoaderAnimation, createEmptyAnimation, readAccentColor } from "../lottie/animations";

// lottie-react is CommonJS: depending on the bundler the component arrives as `default` or `default.default`
const Lottie = LottieModule.default?.default ?? LottieModule.default ?? LottieModule.Lottie;

// Theme-aware Lottie animation. name: "loader" | "empty"
function LottieAnimation({ name = "loader", size = 96, loop = true, className = "" }) {
  const reduceMotion = useReducedMotion();

  const animationData = useMemo(() => {
    const color = readAccentColor();
    return name === "empty" ? createEmptyAnimation(color) : createLoaderAnimation(color);
  }, [name]);

  return (
    <div className={`lottie-box ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <Lottie animationData={animationData} loop={loop} autoplay={!reduceMotion} />
    </div>
  );
}

export default LottieAnimation;
