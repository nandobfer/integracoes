"use client";

// src/react/motion/presets.ts
var DURATION = { fast: 0.15, base: 0.2, slow: 0.3 };
var easeOut = { duration: DURATION.base, ease: "easeOut" };
var fadeUp = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: easeOut },
  exit: { opacity: 0, y: -6, transition: { duration: DURATION.fast } }
};
var listContainer = {
  visible: { transition: { staggerChildren: 0.04 } }
};
var listItem = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: easeOut },
  exit: { opacity: 0, x: -8, transition: { duration: DURATION.fast } }
};
var tabSwap = {
  hidden: { opacity: 0, x: 12 },
  visible: { opacity: 1, x: 0, transition: easeOut },
  exit: { opacity: 0, x: -12, transition: { duration: DURATION.fast } }
};
var shakeOnError = { x: [0, -6, 6, -4, 4, 0], transition: { duration: DURATION.slow } };

export {
  DURATION,
  easeOut,
  fadeUp,
  listContainer,
  listItem,
  tabSwap,
  shakeOnError
};
