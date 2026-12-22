"use client"

import { useSyncExternalStore } from "react"

import { usePerf } from "@/hooks/use-perf"
import { cn } from "@/lib/utils"

type Style = "aurora" | "grid" | "plain"

const KEY = "utkuos-wallpaper"
const EVENT = "utkuos:wallpaper"
const HOLD = "utkuos:wallpaper-hold"

function read(): Style {
  try {
    const v = localStorage.getItem(KEY)
    return v === "grid" || v === "plain" ? v : "aurora"
  } catch {
    return "aurora"
  }
}

// A running game holds the aurora still: its drifting 140px blurs, recomposited every frame, cost the game nearly half its frame rate.
let holds = 0
/** Freeze the wallpaper's drift until the returned release runs. */
export function holdStill() {
  holds++
  window.dispatchEvent(new Event(HOLD))
  return () => {
    holds--
    window.dispatchEvent(new Event(HOLD))
  }
}
const subscribeHold = (cb: () => void) => (window.addEventListener(HOLD, cb), () => window.removeEventListener(HOLD, cb))

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", cb) // another tab changed it
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", cb)
  }
}

const VIGNETTE = { background: "radial-gradient(ellipse at center, transparent 35%, rgba(4,4,6,0.85) 100%)" }

/**
 * utkuOS wallpaper, pure CSS. Every color comes from the orange/rose/amber
 * palettes, so it follows the user's accent. Style is chosen in Settings
 * (localStorage "utkuos-wallpaper") and re-read on the "utkuos:wallpaper" event.
 */
export function Wallpaper() {
  const style = useSyncExternalStore(subscribe, read, () => "aurora" as const)
  const { lite } = usePerf() // OS reduced motion is handled by the global rule in globals.css
  const held = useSyncExternalStore(subscribeHold, () => holds > 0, () => false)
  // paused, not removed, so the glow resumes from where it stopped instead of snapping home
  const drift = { animationPlayState: held ? "paused" : "running" } as const

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[#07070a]">
      {style === "aurora" && (
        <>
          <div
            className={cn("absolute -left-[10%] -top-[25%] h-[75vmax] w-[75vmax] rounded-full bg-orange-600/25 blur-[140px]", !lite && "aurora-a")}
            style={drift}
          />
          <div
            className={cn("absolute -right-[15%] top-[15%] h-[65vmax] w-[65vmax] rounded-full bg-rose-500/20 blur-[140px]", !lite && "aurora-b")}
            style={drift}
          />
          <div
            className={cn("absolute -bottom-[35%] left-[25%] h-[60vmax] w-[60vmax] rounded-full bg-amber-500/15 blur-[140px]", !lite && "aurora-c")}
            style={drift}
          />
          <div className="absolute inset-0" style={VIGNETTE} />
        </>
      )}

      {style === "grid" && (
        <>
          <div className="absolute inset-x-0 -top-1/3 mx-auto h-[80vh] w-[90vw] rounded-full bg-orange-500/[0.14] blur-[120px]" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(to right,#fff 1px,transparent 1px),linear-gradient(to bottom,#fff 1px,transparent 1px)",
              backgroundSize: "48px 48px",
              maskImage: "radial-gradient(ellipse at 50% 30%, black 30%, transparent 80%)",
              WebkitMaskImage: "radial-gradient(ellipse at 50% 30%, black 30%, transparent 80%)",
            }}
          />
          <div className="absolute inset-0" style={VIGNETTE} />
        </>
      )}

      {style === "plain" && (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-[#121218] via-[#09090c] to-[#050507]" />
          <div className="absolute inset-0 bg-gradient-to-tl from-orange-500/[0.07] via-transparent to-transparent" />
        </>
      )}

      {/* faint wordmark */}
      <div className="absolute bottom-[4%] right-[3%] select-none text-[clamp(4rem,13vw,13rem)] font-semibold leading-none tracking-tighter text-orange-300/[0.06]">
        utkuOS
      </div>
    </div>
  )
}
