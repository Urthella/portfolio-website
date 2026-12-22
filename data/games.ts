import type { Lang } from "@/data/i18n"

type Text = Record<Lang, string>

export type GameId = "loopback" | "linearize" | "backpressure"

export interface Game {
  id: GameId
  title: string
  kind: Text
  pitch: Text
  /** What it is made of, in one line. */
  meta: Text
  cover: string
  /** A gameplay still shown beside the cover on the featured card. */
  still?: string
  /** 3D and keyboard-heavy: the arcade says so on touch screens. */
  desktopFirst?: boolean
}

/** The games in /public/games, newest first. Both the utkuOS Arcade and the home page read this. */
export const GAMES: Game[] = [
  {
    id: "loopback",
    title: "LOOPBACK",
    kind: { en: "3D story puzzle · 20–30 min", tr: "3B hikâyeli bulmaca · 20–30 dk" },
    pitch: {
      en: "Defne wakes in a research station under a frozen lake. Record a take and your past self replays it as a hologram: solve each room with your own echoes, then decide who gets to leave.",
      tr: "Defne, donmuş bir gölün altındaki araştırma istasyonunda uyanır. Bir kayıt al, geçmişteki sen onu hologram olarak yeniden oynasın: her odayı kendi yankılarınla çöz, sonra kimin gideceğine karar ver.",
    },
    meta: { en: "three.js · synthesized score · one 0.9 MB file", tr: "three.js · sentezlenmiş müzik · tek 0,9 MB dosya" },
    cover: "/games/covers/loopback.webp",
    still: "/games/covers/loopback-play.webp",
    desktopFirst: true,
  },
  {
    id: "linearize",
    title: "Linearize",
    kind: { en: "Puzzle · distributed systems", tr: "Bulmaca · dağıtık sistemler" },
    pitch: {
      en: "A database answered its clients. Find one order of events that explains every reply, or prove there isn't one.",
      tr: "Bir veritabanı istemcilerine yanıt verdi. Her yanıtı açıklayan tek bir olay sırası bul ya da böyle bir sıra olmadığını kanıtla.",
    },
    meta: { en: "10 levels · daily on-call shift", tr: "10 bölüm · günlük nöbet" },
    cover: "/games/covers/linearize.webp",
  },
  {
    id: "backpressure",
    title: "Backpressure",
    kind: { en: "Real-time sim · on call", tr: "Gerçek zamanlı simülasyon · nöbet" },
    pitch: {
      en: "You're on call for a job queue in front of a flaky API. Retries, rate limits, bad payloads, an outage, then launch day.",
      tr: "Kararsız bir API'nin önündeki iş kuyruğunda nöbettesin. Yeniden denemeler, hız sınırları, bozuk yükler, bir kesinti, sonra lansman günü.",
    },
    meta: { en: "6 waves · then overtime", tr: "6 dalga · sonra fazla mesai" },
    cover: "/games/covers/backpressure.webp",
  },
]

export const gameUrl = (id: GameId) => `/games/${id}/index.html`
