"use client";

import React, { useRef } from "react";
import {
  MotionConfig,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";

// Single calm, grounded easing curve inspired by mountain fog settling
export const EASE_HIMALAYA = [0.22, 1, 0.36, 1] as const;

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  y = 18,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.65, delay, ease: EASE_HIMALAYA }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HairlineRule({
  className = "",
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  return (
    <motion.hr
      initial={{ scaleX: 0, opacity: 0.4 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.8, delay, ease: EASE_HIMALAYA }}
      style={{ transformOrigin: "left" }}
      className={`border-0 border-t border-[var(--border)] ${className}`}
    />
  );
}

export function HeroParallaxBackdrop({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.02, 1.09]);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-[var(--band)]">
      <motion.img
        src={src}
        alt={alt}
        style={{ y, scale }}
        initial={{ scale: 1.06, opacity: 0.88 }}
        animate={{ scale: 1.02, opacity: 1 }}
        transition={{ duration: 1.2, ease: EASE_HIMALAYA }}
        className="h-full w-full object-cover object-[center_42%] will-change-transform"
      />
      {/* Directional calm scrim for editorial headline legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#171916]/62 via-[#171916]/38 to-[#171916]/82"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#171916]/68 via-[#171916]/25 to-transparent"
      />
    </div>
  );
}
