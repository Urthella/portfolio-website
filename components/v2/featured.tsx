"use client"

import { ArrowUpRight, Blocks, Bot, Boxes, Network, Rocket, ShieldCheck, type LucideIcon } from "lucide-react"

import { Card, CardSwap } from "@/components/ui/card-swap"
import { Reveal } from "@/components/v2/reveal"
import { SectionHeading } from "@/components/v2/section-heading"
import { useContent } from "@/data/i18n"

// one per card, in the order of ui.featured.cards: flagship, agents, consensus, security, web3, series
const META: { icon: LucideIcon; grad: string }[] = [
  { icon: Rocket, grad: "from-orange-500/25 via-orange-500/5 to-transparent" },
  { icon: Bot, grad: "from-amber-500/25 via-amber-500/5 to-transparent" },
  { icon: Network, grad: "from-rose-500/25 via-rose-500/5 to-transparent" },
  { icon: ShieldCheck, grad: "from-red-500/25 via-red-500/5 to-transparent" },
  { icon: Blocks, grad: "from-rose-400/25 via-rose-400/5 to-transparent" },
  { icon: Boxes, grad: "from-orange-400/25 via-orange-400/5 to-transparent" },
]

export function Featured() {
  const content = useContent()
  const h = content.ui.headings.featured
  const cards = content.ui.featured.cards

  return (
    <section className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <SectionHeading as="h1" index="04" label={h.label} title={h.title} subtitle={h.subtitle} />
          <Reveal delay={0.1}>
            <a
              href="#projects"
              className="inline-flex items-center gap-2 rounded-xl border border-orange-500/30 bg-orange-500/10 px-5 py-3 text-sm font-medium text-orange-200 transition-all hover:border-orange-500/50 hover:bg-orange-500/20"
            >
              {h.seeAll} <ArrowUpRight className="h-4 w-4" />
            </a>
          </Reveal>
        </div>

        {/* Single column: the box grows with the stack's fit scale (~min(1, column/518px)) so the fan's top
            (444px above the stage at full size, 54px of it below the box) lines up with the box top and never
            rises into the button above. Two columns: the fan may overhang upward beside the text. */}
        <div data-colorize className="relative h-[min(390px,calc(85.8vw_-_82px))] w-full lg:h-[360px]">
          <CardSwap width={420} height={300} cardDistance={50} verticalDistance={56} delay={4000}>
            {cards.map((card, i) => {
              const { icon: Icon, grad } = META[i % META.length]
              return (
                <Card
                  key={i}
                  className="border border-ink/12 bg-paper p-6 shadow-2xl shadow-ink/15"
                >
                  <div className={`pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br ${grad}`} />
                  <div className="relative flex h-full flex-col">
                    <div className="flex items-center justify-between">
                      <span className="grid h-10 w-10 place-items-center rounded-xl border border-ink/12 bg-ink/[0.04] text-orange-300">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full border border-ink/10 bg-ink/[0.04] px-2.5 py-1 font-mono text-[11px] text-ink/50">
                        {card.tag}
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl font-semibold text-ink">{card.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/55">{card.desc}</p>
                    <div className="mt-4 h-px w-full bg-gradient-to-r from-orange-500/40 to-transparent" />
                  </div>
                </Card>
              )
            })}
          </CardSwap>
        </div>
      </div>
    </section>
  )
}
