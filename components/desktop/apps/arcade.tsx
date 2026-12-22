"use client"

import { ArrowLeft, ArrowUpRight, Maximize, Play } from "lucide-react"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"

import { useOS, useT } from "@/components/desktop/os"
import type { AppProps } from "@/components/desktop/types"
import { focusRing } from "@/components/desktop/ui"
import { holdStill } from "@/components/desktop/wallpaper"
import { useLang } from "@/data/i18n"
import { GAMES, gameUrl, type Game, type GameId } from "@/data/games"
import { cn } from "@/lib/utils"

const STR = {
  en: {
    title: "Arcade",
    sub: "Three games built for this site. Everything runs right here in the browser, and progress stays on this device.",
    play: "Play",
    back: "Arcade",
    full: "Full screen",
    newTab: "Open in a new tab",
    desktop: "Best with a keyboard and mouse.",
    shot: "In-game screenshot",
  },
  tr: {
    title: "Oyun Salonu",
    sub: "Bu site için yaptığım üç oyun. Hepsi burada, tarayıcıda çalışır; ilerlemen bu cihazda kalır.",
    play: "Oyna",
    back: "Oyun Salonu",
    full: "Tam ekran",
    newTab: "Yeni sekmede aç",
    desktop: "En iyisi klavye ve fareyle.",
    shot: "Oyun içi ekran görüntüsü",
  },
}

const isGame = (id: string | undefined): id is GameId => GAMES.some((g) => g.id === id)

export default function Arcade({ windowId, args }: AppProps) {
  const t = useT(STR)
  const { setTitle, focus, isMobile } = useOS()
  const [playing, setPlaying] = useState<GameId | null>(isGame(args.game) ? args.game : null)
  const frame = useRef<HTMLIFrameElement>(null)

  // opening ~/games/*.html while the arcade is open hands it new args
  const [seenArgs, setSeenArgs] = useState(args)
  if (args !== seenArgs) {
    setSeenArgs(args)
    if (isGame(args.game)) setPlaying(args.game)
  }

  const game = GAMES.find((g) => g.id === playing)
  useEffect(() => setTitle(windowId, game ? game.title : t.title), [game, t.title, setTitle, windowId])
  useEffect(() => (playing ? holdStill() : undefined), [playing])

  useEffect(() => {
    if (!playing) return
    // the game's own "back to arcade" buttons
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && e.source === frame.current?.contentWindow && e.data?.type === "arcade:back") setPlaying(null)
    }
    // clicks inside the iframe never reach the window manager: raise the window when the game takes focus
    const onBlur = () => setTimeout(() => document.activeElement === frame.current && focus(windowId))
    addEventListener("message", onMessage)
    addEventListener("blur", onBlur)
    return () => {
      removeEventListener("message", onMessage)
      removeEventListener("blur", onBlur)
    }
  }, [playing, focus, windowId])

  if (game) {
    const src = gameUrl(game.id)
    const tool = cn(isMobile ? "h-11 w-11" : "h-8 w-8", "grid place-items-center rounded-md text-white/60 transition-colors hover:bg-white/10 hover:text-white", focusRing)
    return (
      <div className="flex h-full min-h-0 flex-col bg-black">
        <div className="flex shrink-0 items-center gap-1 border-b border-white/10 p-1">
          <button
            type="button"
            onClick={() => setPlaying(null)}
            className={cn(isMobile ? "h-11" : "h-8", "inline-flex items-center gap-1.5 rounded-md px-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white", focusRing)}
          >
            <ArrowLeft aria-hidden className="h-4 w-4" />
            {t.back}
          </button>
          <span aria-hidden className="mx-1 h-4 w-px bg-white/10" />
          <span className="truncate text-sm font-medium text-white">{game.title}</span>
          <span className="flex-1" />
          <button type="button" onClick={() => frame.current?.requestFullscreen?.()} className={tool} aria-label={t.full} title={t.full}>
            <Maximize aria-hidden className="h-4 w-4" />
          </button>
          <a href={src} target="_blank" rel="noopener" className={tool} aria-label={t.newTab} title={t.newTab}>
            <ArrowUpRight aria-hidden className="h-4 w-4" />
          </a>
        </div>
        <iframe
          ref={frame}
          key={game.id}
          src={src}
          title={game.title}
          allow="fullscreen; gamepad; autoplay"
          onLoad={(e) => e.currentTarget.focus()}
          className="min-h-0 w-full flex-1 bg-black"
        />
      </div>
    )
  }

  const [featured, ...rest] = GAMES
  return (
    <div className="@container h-full min-h-0 overflow-auto text-white/90">
      <div className="mx-auto max-w-5xl space-y-5 p-4 @md:p-6 @2xl:p-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-white @md:text-3xl">{t.title}</h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-white/55">{t.sub}</p>
        </header>
        <FeaturedGame game={featured} onPlay={() => setPlaying(featured.id)} />
        <ul className="grid gap-4 @xl:grid-cols-2">
          {rest.map((g) => (
            <li key={g.id}>
              <GameCard game={g} onPlay={() => setPlaying(g.id)} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function PlayButton({ onClick, label, name }: { onClick: () => void; label: string; name: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${name}`}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black transition-transform hover:bg-white/90 active:scale-[0.97]",
        focusRing,
      )}
    >
      <Play aria-hidden className="h-4 w-4 fill-current" />
      {label}
    </button>
  )
}

/** The 3D game, wide: the title-screen scene behind its pitch, a gameplay still beside it. */
function FeaturedGame({ game, onPlay }: { game: Game; onPlay: () => void }) {
  const t = useT(STR)
  const { lang } = useLang()
  const { isMobile } = useOS()
  return (
    <article className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#05070d]">
      <Image src={game.cover} alt="" fill loading="eager" sizes="1024px" className="-z-10 object-cover object-right" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#05070d] via-[#05070d]/75 to-transparent" />
      <div className="flex min-h-[320px] flex-col justify-end gap-4 p-5 @md:min-h-[380px] @md:p-8 @3xl:pr-[44%]">
        <h2 className="text-4xl font-bold tracking-[0.06em] text-white @md:text-5xl">
          LOOP<span className="text-orange-500">BACK</span>
        </h2>
        <p className="text-sm font-medium text-cyan-100/80">{game.kind[lang]}</p>
        <p className="max-w-md text-sm leading-relaxed text-white/75">{game.pitch[lang]}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <PlayButton onClick={onPlay} label={t.play} name={game.title} />
          <span className="text-xs text-white/50">{isMobile && game.desktopFirst ? t.desktop : game.meta[lang]}</span>
        </div>
      </div>
      {game.still && (
        <div className="absolute bottom-8 right-8 hidden aspect-video w-[36%] overflow-hidden rounded-xl border border-white/15 shadow-2xl shadow-black/60 @3xl:block">
          <Image src={game.still} alt={t.shot} fill loading="eager" sizes="400px" className="object-cover" />
        </div>
      )}
    </article>
  )
}

function GameCard({ game, onPlay }: { game: Game; onPlay: () => void }) {
  const t = useT(STR)
  const { lang } = useLang()
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
      <div className="relative aspect-video border-b border-white/10 bg-[#0b0b0f]">
        <Image src={game.cover} alt={t.shot} fill sizes="520px" className="object-cover" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4 @md:p-5">
        <h2 className="text-lg font-semibold text-white">{game.title}</h2>
        <p className="text-xs font-medium text-white/50">{game.kind[lang]}</p>
        <p className="flex-1 text-sm leading-relaxed text-white/65">{game.pitch[lang]}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <PlayButton onClick={onPlay} label={t.play} name={game.title} />
          <span className="text-xs text-white/45">{game.meta[lang]}</span>
        </div>
      </div>
    </article>
  )
}
