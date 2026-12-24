// Accessibility settings: their defaults, and putting them in force on the page and in the room.
import { setHaptics } from "./haptics.js"
import { setCues } from "./render/room.js"

export const ACCESS = {
  subSize: 1, // subtitle scale
  subBg: false, // a solid box behind subtitles instead of the translucent one
  textSize: 1, // menus, prompts, the HUD
  motion: "auto", // reduce motion: auto (follow the system), on, off
  palette: "default", // "safe": blue and amber instead of green and red for door states
  speed: 1, // the station runs slower (timing assist)
  hints: "normal", // when HALE offers help: off, normal, early
  skip: false, // offer "skip this room" in the pause menu
  touchSize: 1,
  touchAlpha: 0.85,
  lefty: false, // stick on the right, buttons on the left
  haptics: true,
  autoCam: true, // touch: the camera swings in behind you as you walk
}

/** s: state.settings; calm: whether motion is reduced right now. */
export function applyAccess(s, calm) {
  const r = document.documentElement
  r.style.setProperty("--sub-scale", s.subSize)
  r.style.setProperty("--text-scale", s.textSize)
  r.style.setProperty("--touch-scale", s.touchSize)
  r.style.setProperty("--touch-alpha", s.touchAlpha)
  r.classList.toggle("calm", calm)
  r.classList.toggle("sub-solid", s.subBg)
  r.classList.toggle("lefty", s.lefty)
  setCues(s.palette === "safe")
  setHaptics(s.haptics)
}
