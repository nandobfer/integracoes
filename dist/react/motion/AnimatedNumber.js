"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
const defaultFormatter = (value) => Math.round(value).toLocaleString("pt-BR");
/** Número que anima entre valores (copiado do Smart Desk); respeita movimento reduzido. */
export function AnimatedNumber({ value, formatter = defaultFormatter, className, duration = 0.45 }) {
    const motionValue = useMotionValue(value);
    const reduceMotion = useReducedMotion();
    const [displayValue, setDisplayValue] = useState(value);
    useEffect(() => {
        const controls = animate(motionValue, value, {
            duration: reduceMotion ? 0 : duration,
            ease: "easeOut",
            onUpdate: (latest) => setDisplayValue(latest),
        });
        return () => controls.stop();
    }, [value, duration, motionValue, reduceMotion]);
    return _jsx("span", { className: className, children: formatter(displayValue) });
}
