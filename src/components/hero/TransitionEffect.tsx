"use client";

import { useSyncExternalStore } from "react";
import { motion } from "framer-motion";

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeMotion(notify: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

const getReducedMotion = () => window.matchMedia(motionQuery).matches;

const panels = [
  { className: "z-30 bg-[#4f46e5]", delay: 0 },
  { className: "z-20 bg-white", delay: 0.2 },
  { className: "z-10 bg-[#0f172a]", delay: 0.4 },
] as const;

export default function TransitionEffect() {
  const reducedMotion = useSyncExternalStore(subscribeMotion, getReducedMotion, () => false);
  if (reducedMotion) return null;
  return (
    <div
      className="page-transition pointer-events-none fixed inset-0 z-300 overflow-hidden"
      aria-hidden="true"
    >
      {panels.map((panel) => (
        <motion.div
          key={panel.className}
          className={`absolute inset-0 w-screen origin-left ${panel.className}`}
          initial={{ x: "0%", scaleX: 1 }}
          animate={{ x: "-100%", scaleX: 0 }}
          transformTemplate={({ x, scaleX }) =>
            `scaleX(${scaleX ?? 1}) translateX(${x ?? "0%"})`
          }
          transition={{ delay: panel.delay, duration: 0.8, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
