"use client";

// src/react/metrics/charts/use-chart-animation.ts
import { useReducedMotion } from "framer-motion";
function useChartAnimation() {
  return !useReducedMotion();
}

export {
  useChartAnimation
};
