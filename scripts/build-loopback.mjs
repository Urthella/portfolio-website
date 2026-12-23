// Bundles LOOPBACK (three.js + game + CSS + fonts) into one self-contained HTML file.
// Run: npm run build:loopback  →  public/games/loopback/index.html
// shortcut: games-src/loopback is a copy of the Android app's src (Urthella/loopback, private) plus web-only changes: big GPUs start
// at quality (gfx.js), "Back to arcade" links (ui.js, main.js, style.css, text.js), browser credits, no vibration row, a deadline frame cap (gfx.js makeCap). Re-apply them
// when copying a newer app version; share one package if the copies start to drift.
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import { build } from "esbuild"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const src = join(root, "games-src", "loopback")
const out = join(root, "public", "games", "loopback", "index.html")

// three's add-ons import the bare "three" (the WebGL build); point it at the WebGPU build so the
// bundle carries one copy of three and every material goes through the node renderer
const threeWebGPU = {
  name: "three-webgpu",
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: join(root, "node_modules", "three", "build", "three.webgpu.js") }))
  },
}

const js = await build({
  entryPoints: [join(src, "main.js")],
  plugins: [threeWebGPU],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  write: false,
  legalComments: "none",
})
// an inline script ends at the first "</script", wherever it appears
const code = js.outputFiles[0].text.replaceAll("</script", "<\\/script")

const font = (file) => readFileSync(join(root, "public", "games", "shared", "fonts", file)).toString("base64")
const fonts = `
@font-face { font-family: Geist; src: url(data:font/woff2;base64,${font("Geist-Variable.woff2")}) format("woff2"); font-weight: 100 900; font-display: block; }
@font-face { font-family: "Geist Mono"; src: url(data:font/woff2;base64,${font("GeistMono-Variable.woff2")}) format("woff2"); font-weight: 100 900; font-display: block; }`
const css = readFileSync(join(src, "ui", "style.css"), "utf8")
// both licences ask for their full text to travel with the copy (neither file contains "-->")
const licence = (...p) => readFileSync(join(root, ...p), "utf8").trim()
const mit = licence("node_modules", "three", "LICENSE")
const ofl = licence("public", "games", "shared", "fonts", "OFL.txt")

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<title>LOOPBACK</title>
<meta name="description" content="A story-driven 3D puzzle game under the ice, in a single file.">
<!--
LOOPBACK by Utku Demirtaş.

This file includes three.js:
${mit}

This file embeds the Geist and Geist Mono fonts:
${ofl}
-->
<style>${fonts}
${css}</style>
</head>
<body>
<script>${code}</script>
</body>
</html>
`
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, html)
console.log(`LOOPBACK → ${out.replace(root, ".")} (${(statSync(out).size / 1024).toFixed(0)} KB)`)
