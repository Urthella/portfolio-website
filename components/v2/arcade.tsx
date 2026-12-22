"use client"

import { ArrowRight, Gamepad2, Play } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Reveal } from "@/components/v2/reveal"
import { SectionHeading } from "@/components/v2/section-heading"
import { GAMES, type Game } from "@/data/games"
import { useContent, useLang } from "@/data/i18n"

// opens utkuOS with the arcade already running that game
const playHref = (g: Game) => `/desktop?path=~/games/${g.id}.html`

/** Home page: the three games, each one click from running inside utkuOS. */
export function HomeArcade() {
  const c = useContent()
  const { lang } = useLang()
  const h = c.ui.headings.arcade
  const [featured, ...rest] = GAMES

  return (
    <section id="arcade" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <SectionHeading index="08" label={h.label} title={h.title} subtitle={h.subtitle} />

      <Reveal amount={0.2}>
        <article className="group relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#05070d] text-white">
          <Image
            src={featured.cover}
            alt=""
            fill
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="-z-10 object-cover object-right transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.02]"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#05070d] via-[#05070d]/70 to-transparent" />
          <div className="flex min-h-[420px] flex-col justify-end gap-4 p-6 sm:p-10 lg:min-h-[480px] lg:pr-[46%]">
            <h3 className="text-5xl font-bold tracking-[0.06em] sm:text-6xl">
              LOOP<span className="text-orange-500">BACK</span>
            </h3>
            <p className="text-sm font-medium text-cyan-100/80">
              {featured.kind[lang]}
              {featured.desktopFirst && ` · ${h.desktop}`}
            </p>
            <p className="max-w-md text-pretty leading-relaxed text-white/75">{featured.pitch[lang]}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href={playHref(featured)}
                aria-label={`${h.play}: ${featured.title}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black outline-none transition-transform after:absolute after:inset-0 after:content-[''] hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] active:scale-[0.97]"
              >
                <Play aria-hidden className="h-4 w-4 fill-current" />
                {h.play}
              </Link>
              <span className="text-xs text-white/50">{featured.meta[lang]}</span>
            </div>
          </div>
          {featured.still && (
            <div className="pointer-events-none absolute bottom-10 right-10 hidden aspect-video w-[38%] overflow-hidden rounded-2xl border border-white/15 shadow-2xl shadow-black/60 lg:block">
              <Image src={featured.still} alt="" fill sizes="440px" className="object-cover" />
            </div>
          )}
        </article>
      </Reveal>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {rest.map((g, i) => (
          <Reveal key={g.id} delay={0.05 * (i + 1)} amount={0.2}>
            <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-ink/10 bg-paper-2/60 transition-colors hover:border-orange-500/40">
              <div className="relative aspect-video overflow-hidden border-b border-ink/10 bg-[#0b0b0f]">
                <Image src={g.cover} alt="" fill sizes="(min-width: 768px) 560px, 100vw" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-6">
                <h3 className="text-xl font-semibold text-ink">{g.title}</h3>
                <p className="font-mono text-xs text-ink/55">{g.kind[lang]}</p>
                <p className="flex-1 text-pretty leading-relaxed text-ink/65">{g.pitch[lang]}</p>
                <Link
                  href={playHref(g)}
                  aria-label={`${h.play}: ${g.title}`}
                  className="mt-3 inline-flex items-center gap-2 self-start rounded-full text-sm font-semibold text-orange-500 outline-none after:absolute after:inset-0 after:content-[''] focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
                >
                  {h.play}
                  <ArrowRight aria-hidden className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-8">
        <Link
          href="/desktop?app=arcade"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-medium text-ink outline-none transition-colors hover:border-ink/40 focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          <Gamepad2 aria-hidden className="h-4 w-4" />
          {h.open}
        </Link>
      </Reveal>
    </section>
  )
}
