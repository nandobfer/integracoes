"use client";

// src/react/motion/tab-motion.ts
var tabContentVariants = {
  initial: {
    opacity: 0,
    x: 10
  },
  animate: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.2,
      ease: "easeOut"
    }
  },
  exit: {
    opacity: 0,
    x: -10,
    transition: {
      duration: 0.15,
      ease: "easeIn"
    }
  }
};
var tabMotionProps = {
  variants: tabContentVariants,
  initial: "initial",
  animate: "animate",
  exit: "exit"
};
var tabHeightMotion = {
  initial: false,
  animate: { height: "auto" },
  transition: {
    height: {
      duration: 0.3,
      ease: [0.4, 0, 0.2, 1]
      // Standard easing
    }
  }
};

export {
  tabContentVariants,
  tabMotionProps,
  tabHeightMotion
};
