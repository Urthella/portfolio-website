// How each part of Ayaz Station looks: tints, fog, light colours, signage.
// lamp: ceiling fixture colour; glow: trim and accent light; key: the main shadowed light.
// grade: display-space lift rgb, gain rgb, saturation. wet: how much of the floor takes reflections.

export const THEMES = {
  medbay: {
    wall: 0xc4ccd2, floor: 0x8d979e, ceil: 0xd0d7dc, metal: 0x9aa3aa,
    fog: 0x0a1219, fogDensity: 0.05, lamp: 0xd8ecff, glow: 0x7fd4ff, key: 0xe2f0ff, keyPower: 900,
    ambient: [0x26384a, 0x0b0e12, 0.55], exposure: 0.9, flicker: true,
    grade: [0, 0.01, 0.02, 0.98, 1, 1.04, 0.9], wet: 0.2,
    sign: ["MEDBAY 02", "TIBBİ BİRİM · AYAZ İSTASYONU"],
  },
  lab: {
    wall: 0x9aa6b0, floor: 0x6f7880, ceil: 0xaab4bc, metal: 0x8b949b,
    fog: 0x061016, fogDensity: 0.045, lamp: 0xbfe6ff, glow: 0x5ce1ff, key: 0xcfeaff, keyPower: 700,
    ambient: [0x1c3242, 0x07090b, 0.5], exposure: 0.99,
    grade: [0, 0.012, 0.02, 0.96, 1, 1.05, 0.95], wet: 0.3,
    sign: ["LOOPBACK LAB", "GERİ DÖNGÜ LABORATUVARI"],
  },
  habitat: {
    wall: 0xb5a593, floor: 0x7e6f60, ceil: 0xbcb0a2, metal: 0x9c8f82,
    fog: 0x140e0a, fogDensity: 0.04, lamp: 0xffd2a0, glow: 0xffa050, key: 0xffd9b0, keyPower: 900,
    ambient: [0x3a2a1c, 0x0d0907, 0.55], exposure: 0.95,
    grade: [0.02, 0.01, 0, 1.05, 1, 0.92, 1], wet: 0.25,
    sign: ["HABITAT RING", "YAŞAM HALKASI"],
  },
  airlock: {
    wall: 0x8f959a, floor: 0x5f656a, ceil: 0x8a9095, metal: 0x7d8388,
    fog: 0x0e0d0a, fogDensity: 0.045, lamp: 0xffd88a, glow: 0xffb21f, key: 0xffe2a8, keyPower: 800,
    ambient: [0x2e2a1e, 0x0a0907, 0.5], exposure: 0.95,
    grade: [0.02, 0.012, 0, 1.06, 1, 0.9, 0.95], wet: 0.4,
    sign: ["AIRLOCK B", "HAVA KİLİDİ B"],
  },
  hydro: {
    wall: 0x9fb0a0, floor: 0x5d6a5e, ceil: 0x95a596, metal: 0x86948a,
    fog: 0x07120b, fogDensity: 0.04, lamp: 0xd6ffc8, glow: 0xb36bff, key: 0xe8ffe0, keyPower: 1000,
    ambient: [0x1f3a26, 0x070b08, 0.5], exposure: 0.95,
    grade: [0, 0.015, 0.008, 0.97, 1.04, 0.97, 1.05], wet: 0.7,
    sign: ["HYDROPONICS", "HİDROPONİK SERA"],
  },
  power: {
    wall: 0x7d8580, floor: 0x4f5652, ceil: 0x747c77, metal: 0x8a918c,
    fog: 0x081008, fogDensity: 0.045, lamp: 0xe8ffd8, glow: 0x5dff9a, key: 0xeaffe0, keyPower: 750,
    ambient: [0x1e3324, 0x060a07, 0.5], exposure: 0.97, flicker: true,
    grade: [0, 0.014, 0.004, 0.97, 1.04, 0.96, 0.95], wet: 0.45,
    sign: ["GENERATOR HALL", "JENERATÖR SALONU"],
  },
  optics: {
    wall: 0x5d656d, floor: 0x40464c, ceil: 0x5a6168, metal: 0x6a7279,
    fog: 0x0c0608, fogDensity: 0.05, lamp: 0xa8c8e0, glow: 0x4fd6ff, key: 0xb8d6ee, keyPower: 450,
    ambient: [0x241820, 0x060405, 0.45], exposure: 1.03,
    grade: [0.012, 0, 0.012, 1, 0.97, 1.04, 1], wet: 0.3,
    sign: ["OPTICS", "OPTİK LABORATUVARI"],
  },
  vault: {
    wall: 0x7b8792, floor: 0x50585f, ceil: 0x76818b, metal: 0x7f8a94,
    fog: 0x060b12, fogDensity: 0.05, lamp: 0x9fc6ff, glow: 0x4f8cff, key: 0xbfd6ff, keyPower: 600,
    ambient: [0x18263a, 0x05070a, 0.45], exposure: 0.99,
    grade: [0, 0.005, 0.02, 0.95, 0.98, 1.06, 0.9], wet: 0.3,
    sign: ["SAMPLE VAULT", "NUMUNE KASASI"],
  },
  crossfire: {
    wall: 0x6a6f75, floor: 0x45494e, ceil: 0x63686e, metal: 0x737980,
    fog: 0x0e0708, fogDensity: 0.05, lamp: 0xc0d4e4, glow: 0x3fe0c8, key: 0xd0e0ee, keyPower: 600,
    ambient: [0x2a1a1e, 0x070505, 0.45], exposure: 0.99,
    grade: [0.015, 0, 0, 1.04, 0.97, 0.97, 1], wet: 0.35,
    sign: ["SECURITY GATE", "GÜVENLİK KAPISI"],
  },
  relay: {
    wall: 0x6c6670, floor: 0x46424a, ceil: 0x655f69, metal: 0x78727e,
    fog: 0x10060a, fogDensity: 0.05, lamp: 0xd8d0e8, glow: 0xff4f7a, key: 0xe6dcf2, keyPower: 550,
    ambient: [0x2e1a24, 0x080406, 0.45], exposure: 1.01,
    grade: [0.018, 0, 0.008, 1.05, 0.96, 1, 1], wet: 0.3,
    sign: ["SIGNAL RELAY", "SİNYAL RÖLESİ"],
  },
  antechamber: {
    wall: 0x6f7c8f, floor: 0x46505c, ceil: 0x667385, metal: 0x76839a,
    fog: 0x070a14, fogDensity: 0.04, lamp: 0xb7c4ff, glow: 0x8a7dff, key: 0xc8d0ff, keyPower: 900,
    ambient: [0x1d2240, 0x05060a, 0.5], exposure: 0.99,
    grade: [0.008, 0.004, 0.02, 1, 0.97, 1.05, 0.95], wet: 0.3,
    sign: ["CORE ACCESS", "ÇEKİRDEK ERİŞİMİ"],
  },
  well: {
    wall: 0x5f6b78, floor: 0x434c56, ceil: 0x56616d, metal: 0x6d7987,
    fog: 0x050a10, fogDensity: 0.045, lamp: 0x9fd0ff, glow: 0x6fc8ff, key: 0xa8d8ff, keyPower: 700,
    ambient: [0x16283a, 0x04070a, 0.45], exposure: 1.03,
    grade: [0, 0.01, 0.02, 0.94, 1, 1.06, 0.92], wet: 0.8,
    sign: ["THE WELL", "KUYU"],
  },
  cold: {
    wall: 0xb8c6d2, floor: 0x7d8b97, ceil: 0xc2ced8, metal: 0x9fb0bf,
    fog: 0x0a1420, fogDensity: 0.055, lamp: 0xe6f6ff, glow: 0x9fe6ff, key: 0xf0faff, keyPower: 800,
    ambient: [0x2a3e52, 0x080c12, 0.6], exposure: 0.92,
    grade: [0, 0.008, 0.024, 0.94, 1, 1.08, 0.75], wet: 0.35, // drier than its look suggests: the lobby curtain smeared across a wetter floor
    sign: ["COLD STORAGE", "SOĞUK DEPO"],
  },
  core: {
    wall: 0x5c6274, floor: 0x3d4250, ceil: 0x52586a, metal: 0x737a90,
    fog: 0x0a0812, fogDensity: 0.03, lamp: 0xe8dcff, glow: 0xb49bff, key: 0xf0e6ff, keyPower: 1200,
    ambient: [0x2a2040, 0x06050a, 0.5], exposure: 0.95,
    grade: [0.012, 0.006, 0.02, 1.02, 0.98, 1.06, 1.05], wet: 0.25,
    sign: ["LATTICE CORE", "ÇEKİRDEK"],
  },
}
