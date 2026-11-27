"use client";

// src/react/motion/AnimatedNumber.tsx
import { useEffect, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { jsx } from "react/jsx-runtime";
var defaultFormatter = (value) => Math.round(value).toLocaleString("pt-BR");
function AnimatedNumber({ value, formatter = defaultFormatter, className, duration = 0.45 }) {
  const motionValue = useMotionValue(value);
  const reduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: reduceMotion ? 0 : duration,
      ease: "easeOut",
      onUpdate: (latest) => setDisplayValue(latest)
    });
    return () => controls.stop();
  }, [value, duration, motionValue, reduceMotion]);
  return /* @__PURE__ */ jsx("span", { className, children: formatter(displayValue) });
}

export {
  AnimatedNumber
};
