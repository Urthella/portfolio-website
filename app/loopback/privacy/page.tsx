import type { Metadata } from "next"
import Link from "next/link"

import { pageMeta } from "@/lib/page-meta"

// The privacy policy Google Play links to for the LOOPBACK: Ayaz app. Plain and server-rendered,
// outside the site shell, so it reads the same for a reviewer's crawler as for a player.
export const metadata: Metadata = pageMeta(
  "LOOPBACK: Ayaz · Privacy policy",
  "LOOPBACK: Ayaz collects no data: no account, no analytics, no ads. Progress stays on your device.",
  "/loopback/privacy",
)

const UPDATED = { en: "22 December 2026", tr: "22 Aralık 2026" }

const COPY = {
  en: {
    title: "Privacy policy",
    updated: `Last updated ${UPDATED.en}`,
    sections: [
      ["The short version", "LOOPBACK: Ayaz collects nothing about you. There is no account, no analytics, no advertising, no crash reporting and no tracking. The game makes no network requests and plays fully offline."],
      ["What stays on your device", "Your progress and settings (the room you are in, rooms cleared, best times, lights found, logs read, endings seen, and options such as language and graphics) are saved by the app on your device, and we never receive them. If Android backup is on, Android may include them in the backup it keeps in your own Google account, so your progress can come back on a new phone. Uninstalling the game or clearing its data deletes them from the device; the backup copy stays in your Google account until you turn off backup for the game or delete the backup in your Google account settings."],
      ["Device features", "The game uses vibration for haptic feedback; you can turn it off in Settings. It does not use your location, contacts, camera, microphone, photos, files or advertising ID."],
      ["Third parties", "The game sends no data to us or to anyone else. The only copy that can leave your device is Android's own backup to your Google account, described above. Google Play delivers and updates the app under Google's own privacy policy."],
      ["Children", "The game is not aimed at children under 13, and it collects no personal data from anyone of any age."],
      ["Changes", "If this policy changes, the new version will appear on this page with a new date."],
    ],
    contactTitle: "Contact",
    contact: "LOOPBACK: Ayaz is made by Utku Demirtaş. For questions about this policy, write through the contact form at the bottom of",
    contactTail: ", or to the email address on the game's Google Play page.",
  },
  tr: {
    title: "Gizlilik politikası",
    updated: `Son güncelleme ${UPDATED.tr}`,
    sections: [
      ["Kısaca", "LOOPBACK: Ayaz senin hakkında hiçbir veri toplamaz. Hesap, analiz, reklam, hata raporlama ve takip yoktur. Oyun hiçbir ağ isteği yapmaz ve tamamen çevrimdışı oynanır."],
      ["Cihazında kalanlar", "İlerlemen ve ayarların (bulunduğun oda, geçtiğin odalar, en iyi süreler, bulduğun ışıklar, okuduğun kayıtlar, gördüğün sonlar ve dil, grafik gibi seçenekler) uygulama tarafından cihazına kaydedilir ve bize hiçbir zaman ulaşmaz. Android yedeklemesi açıksa Android bunları kendi Google hesabındaki yedeğe ekleyebilir; böylece ilerlemen yeni bir telefonda geri gelebilir. Oyunu kaldırmak ya da verilerini silmek bunları cihazından siler; yedekteki kopya ise oyunun yedeklemesini kapatana ya da yedeği Google hesap ayarlarından silene kadar Google hesabında kalır."],
      ["Cihaz özellikleri", "Oyun dokunsal geri bildirim için titreşimi kullanır; Ayarlar'dan kapatabilirsin. Konumunu, rehberini, kameranı, mikrofonunu, fotoğraflarını, dosyalarını ya da reklam kimliğini kullanmaz."],
      ["Üçüncü taraflar", "Oyun ne bize ne de başka birine veri gönderir. Cihazından çıkabilecek tek kopya, yukarıda anlatılan, Android'in Google hesabına aldığı yedektir. Uygulamayı Google Play, Google'ın kendi gizlilik politikasıyla dağıtır ve günceller."],
      ["Çocuklar", "Oyun 13 yaşından küçük çocuklara yönelik değildir ve hiçbir yaştan kimseden kişisel veri toplamaz."],
      ["Değişiklikler", "Bu politika değişirse yeni hali bu sayfada yeni bir tarihle yayımlanır."],
    ],
    contactTitle: "İletişim",
    contact: "LOOPBACK: Ayaz, Utku Demirtaş tarafından geliştirildi. Bu politikayla ilgili soruların için şu sayfanın en altındaki iletişim formunu kullanabilirsin:",
    contactTail: ". Oyunun Google Play sayfasındaki e-posta adresine de yazabilirsin.",
  },
} as const

function Policy({ lang }: { lang: "en" | "tr" }) {
  const c = COPY[lang]
  return (
    <section id={lang} lang={lang} className="scroll-mt-12">
      <h2 className="text-3xl font-bold tracking-tight text-ink">{c.title}</h2>
      <p className="mt-2 font-mono text-xs text-ink/70">{c.updated}</p>
      <div className="mt-8 space-y-7">
        {c.sections.map(([title, body]) => (
          <div key={title}>
            <h3 className="text-lg font-semibold text-ink">{title}</h3>
            <p className="mt-2 text-pretty leading-relaxed text-ink/70">{body}</p>
          </div>
        ))}
        <div>
          <h3 className="text-lg font-semibold text-ink">{c.contactTitle}</h3>
          <p className="mt-2 text-pretty leading-relaxed text-ink/70">
            {c.contact}{" "}
            <Link href="/#contact" className="text-ink underline underline-offset-4 hover:text-orange-500">
              utkudemirtas.tech
            </Link>
            {c.contactTail}
          </p>
        </div>
      </div>
    </section>
  )
}

export default function LoopbackPrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 sm:py-24">
      <h1 className="text-4xl font-bold tracking-tight text-ink sm:text-5xl">LOOPBACK: Ayaz</h1>
      <nav aria-label="Language" className="mt-6 flex gap-4 font-mono text-sm">
        <a href="#en" className="text-ink/70 underline underline-offset-4 hover:text-ink">English</a>
        <a href="#tr" lang="tr" className="text-ink/70 underline underline-offset-4 hover:text-ink">Türkçe</a>
      </nav>
      <div className="mt-14 space-y-20">
        <Policy lang="en" />
        <Policy lang="tr" />
      </div>
    </main>
  )
}
