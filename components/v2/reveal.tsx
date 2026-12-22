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

// Scroll-triggered reveal. Always a motion div: a plain-div swap keeps the server's opacity:0; SiteShell's MotionConfig handles reduced motion.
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
