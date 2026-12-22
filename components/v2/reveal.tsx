"use client"

import { motion, type Variants } from "framer-motion"
import type { ReactNode } from "react"

import { fadeUp } from "@/lib/motion"

interface RevealProps {
  children: ReactNode
  variants?: Variants
  className?: string
  delay?: number
  once?: boolean
  amount?: number
}

/**
 * Scroll-triggered reveal. Reduced motion is handled by SiteShell's
 * MotionConfig: the slide is dropped and only the fade runs. Swapping in a
 * plain div here left the server's inline opacity:0 in place after hydration.
 */
export function Reveal({
  children,
  variants = fadeUp,
  className,
  delay = 0,
  once = true,
  amount = 0.3,
}: RevealProps) {
  return (
    <motion.div
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount }}
      transition={delay ? { delay } : undefined}
    >
      {children}
    </motion.div>
  )
}
