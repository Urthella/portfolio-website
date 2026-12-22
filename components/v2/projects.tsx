"use client"

import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, Github, Lock, Star, Zap } from "lucide-react"
import { useState, type PointerEvent } from "react"

import TargetCursor from "@/components/ui/target-cursor"
import { SectionHeading } from "@/components/v2/section-heading"
import { categories, type Category } from "@/data/content"
import { useContent } from "@/data/i18n"

// Warm, on-brand category accents.
const ACCENT: Record<string, { bar: string; border: string; text: string }> = {
  "Full-stack": { bar: "bg-orange-500", border: "border-orange-500/45", text: "text-orange-400" },
  "AI/ML": { bar: "bg-amber-400", border: "border-amber-400/45", text: "text-amber-300" },
  Systems: { bar: "bg-amber-500", border: "border-amber-500/45", text: "text-amber-400" },
  Security: { bar: "bg-red-500", border: "border-red-500/45", text: "text-red-400" },
  Web3: { bar: "bg-rose-400", border: "border-rose-400/45", text: "text-rose-300" },
  Web: { bar: "bg-orange-400", border: "border-orange-400/45", text: "text-orange-300" },
}
const accent = (c: string) => ACCENT[c] ?? ACCENT.Web

// gsap needs a concrete color (it can't tween to a var()), so read the themed
// accent the same place the theme picker stores it. The cursor remounts on
// every section entry, so it always picks up the current theme.
const accentHex = () => {
  try {
    const v = localStorage.getItem("accent-base")
    if (v && /^#[0-9a-f]{6}$/i.test(v)) return v
  } catch {}
  return "#ff5a1f"
}

export function Projects() {
  const c = useContent()
  const h = c.ui.headings.projects
  const [filter, setFilter] = useState<"All" | Category>("All")
  const shown = c.projects.filter((p) => filter === "All" || p.category === filter)

  // The target cursor lives only inside this section: mounted while the
  // pointer is over it (unmount restores the native cursor everywhere else).
  const [cursorOn, setCursorOn] = useState(false)
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>()

  return (
    <section
      id="projects"
      className={`relative mx-auto max-w-6xl px-4 py-24 sm:px-6 ${cursorOn ? "cursor-none [&_*]:cursor-none" : ""}`}
      onPointerEnter={(e: PointerEvent<HTMLElement>) => {
        setCursorPos({ x: e.clientX, y: e.clientY })
        setCursorOn(true)
      }}
      onPointerLeave={() => setCursorOn(false)}
    >
      {cursorOn && (
        <TargetCursor
          targetSelector=".cursor-target"
          spinDuration={2}
          hideDefaultCursor
          parallaxOn
          cursorColor="#151413"
          cursorColorOnTarget={accentHex()}
          initialPosition={cursorPos}
        />
      )}
      <SectionHeading index="05" label={h.label} title={h.title} subtitle={h.subtitle} />

      <div className="mb-8 flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            aria-pressed={filter === c}
            className={`cursor-target rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors ${
              filter === c
                ? "border-orange-500/50 bg-orange-500/15 text-orange-200"
                : "border-ink/10 text-ink/50 hover:border-ink/25 hover:text-ink"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {shown.map((p, i) => {
            const a = accent(p.category)
            return (
              <motion.div
                key={p.name}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3 }}
                whileHover={{ y: -4 }}
                data-colorize
                className={`cursor-target group flex flex-col overflow-hidden rounded-2xl border-2 ${a.border} bg-paper/95 transition-colors hover:bg-paper`}
              >
                {/* top bar */}
                {/* lang="en": English-only labels, so Turkish case mapping can't turn SECURITY into SECURİTY */}
                <div lang="en" className={`flex items-center justify-between ${a.bar} px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-black`}>
                  <span className="truncate">
                    {String(i + 1).padStart(2, "0")} · {p.category}
                    {p.live ? (p.waitlist ? " · WAITLIST" : " · LIVE") : ""}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {p.featured && (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 fill-black" /> FEATURED
                      </span>
                    )}
                    {p.collab && (
                      <span className="inline-flex items-center gap-1">
                        <Zap className="h-3 w-3 fill-black" /> COLLAB
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-ink">
                    {p.name}
                    {p.wip && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-amber-300">WIP</span>
                    )}
                  </h3>
                  {p.collab && (
                    <p className="mt-1 font-mono text-[11px] text-ink/35">{h.collab} · thefcan</p>
                  )}

                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/55">{p.blurb}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.stack.map((s) => (
                      <span key={s} className="rounded-md border border-ink/10 bg-ink/[0.03] px-2 py-0.5 font-mono text-[11px] text-ink/50">
                        {s}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {p.live && (
                      <a
                        href={p.live}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 rounded-lg ${a.bar} px-3 py-1.5 font-mono text-xs font-bold text-black transition-transform hover:-translate-y-0.5`}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" /> {p.waitlist ? "WAITLIST" : "LIVE"}
                      </a>
                    )}
                    {p.privateRepo ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-ink/20 px-3 py-1.5 font-mono text-xs text-ink/40">
                        <Lock className="h-3.5 w-3.5" /> PRIVATE REPO
                      </span>
                    ) : (
                      <a
                        href={p.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-ink/15 px-3 py-1.5 font-mono text-xs text-ink/75 transition-colors hover:border-ink/35 hover:text-ink"
                      >
                        <Github className="h-3.5 w-3.5" /> CODE
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </motion.div>
    </section>
  )
}
