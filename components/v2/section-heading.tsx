import { Reveal } from "@/components/v2/reveal"

export function SectionHeading({
  index,
  label,
  title,
  subtitle,
  as: Heading = "h2",
}: {
  index: string
  label: string
  title: string
  subtitle?: string
  // h1 for the section that opens its page, so each route has one
  as?: "h1" | "h2"
}) {
  return (
    <Reveal className="mb-12">
      <p className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-orange-500">
        <span className="text-orange-500/40">{"// "}{index} /</span> {label}
      </p>
      <Heading className="text-4xl font-bold tracking-tight text-ink sm:text-5xl">{title}</Heading>
      {subtitle && <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-ink/50">{subtitle}</p>}
    </Reveal>
  )
}
