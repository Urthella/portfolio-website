// Who appears while a line plays, and where: the crew's loops, staged like scenes. Points are [x, z] on the floor at y.
// path: walks it, then stops facing `face`; one point: stands there. carry: holds something in both hands.
export const STAGE = {
  c1a_door: [{ who: "S", path: [[-6.5, -11.5], [5.5, -12.5]] }],
  c1b_through: [
    { who: "B", path: [[-3.5, -16.6], [0.4, -16.2]], face: [2, -15.8] },
    { who: "K", path: [[2, -15.8]], face: [0.4, -16.2], carry: true },
  ],
  c1e_heavy: [
    { who: "K", path: [[4.4, -15.6], [0.7, -14.2]], face: [2.1, -13.6] },
    { who: "B", path: [[2.1, -13.6]], face: [0.7, -14.2] },
  ],
  c1c_ghost: [{ who: "B", path: [[-5.5, -13], [2.5, -12.5]], y: 4 }],
  c1d_cell: [{ who: "K", path: [[-5, -11.5], [2.6, -13.6]], carry: true }],
  c1f_cell: [{ who: "K", path: [[-2, -13.4], [0.4, -11.4]], face: [2.4, -11.2], carry: true }],
  c2e_curtain: [
    { who: "L", path: [[2.4, -9.4]], face: [4.8, -9.8] },
    { who: "S", path: [[-2.4, -12.6], [0.9, -10.2]], face: [4.8, -9.8] },
  ],
  c2c_gate: [{ who: "L", path: [[-4.5, -20], [4.5, -21]] }],
  c2d_light: [{ who: "L", path: [[2.4, -7.4]], face: [2.6, -12] }],
  c2f_corridor: [{ who: "K", path: [[5.4, -15.9]], face: [5.2, -10], carry: true }],
  c3d_lift: [
    { who: "S", path: [[-4.6, -13], [2, -12.8]], face: [4, -12.6] },
    { who: "K", path: [[4, -12.6]], face: [4.4, -16], carry: true },
  ],
  c3c_two: [{ who: "S", path: [[2.4, -11.2]], face: [0, -6], carry: true }],
  c3e_curtain: [
    { who: "S", path: [[0.6, -10.6]], face: [0, -4] },
    { who: "B", path: [[-1.4, -11.2]], face: [0, -4] },
    { who: "L", path: [[2.4, -11.4]], face: [0, -4] },
    { who: "K", path: [[-3, -11.8]], face: [0, -4] },
  ],
  // round the core, where neither Defne nor its light hides them from the camera (crossing.js)
  fin_inside: [
    { who: "S", path: [[0.8, -16.3]], face: [-0.4, -12] },
    { who: "K", path: [[1.95, -15.8]], face: [-0.4, -12] },
    { who: "B", path: [[2.4, -14]], face: [-0.4, -12] },
    { who: "L", path: [[-2.4, -13.6]], face: [-0.4, -12] },
  ],
}

/** How HALE looks while it says these (render/hale.js); calm for everything else. */
export const MOOD = {
  p1_wake: "warm",
  first_light: "warm",
  c1a_enter: "sad",
  c1a_ghost: "sad",
  c2d_enter: "sad",
  c3a_figures: "sad",
  c3a_truth: "sad",
  c3b_enter: "warm",
  c3e_enter: "sad",
  fin_enter: "sad",
  fin_door: "sad",
  fin_inside: "warm",
}
