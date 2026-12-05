import type { ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'
import { makeColors } from './make-colors.js'

// The palette: a night-violet gray ramp, dark mode only, since a galaxy has no
// daylight version. makeColors fills in the ~100 design-system colors from these.
const { theme, problems } = makeColors({
  label: 'Galaxy',
  roles: {
    accent: '#9d8cff',
    pro: '#e07bff',
    danger: '#ff5d7d',
    success: '#4fd6a8',
    warning: '#ffc25c',
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0c0b1d',
        'surface-1': '#131129',
        'surface-2': '#191633',
        'surface-3': '#1e1a3b',
        'text-primary': '#eeeaff',
        'text-secondary': '#c6bfea',
        'text-muted': '#a39bcf',
      },
    },
  },
  only: 'dark',
})

/** A line saying Desktop would ignore the whole palette, or undefined. */
export const PAINT_PROBLEM: string | undefined = problems.find(line =>
  line.startsWith("Desktop won't paint"),
)

export const SCENE_NAME = 'galaxy'
export const SCENE_ALT =
  'A spiral galaxy turning slowly in the upper corner, among soft nebulae and twinkling stars'

// ---------------------------------------------------------------------------
// The scene: one SVG, built once at load from a seeded random source, so it is
// the same sky every session.

function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = seeded(20261205)
const between = (lo: number, hi: number): number => lo + (hi - lo) * rand()
/** Roughly a standard normal draw (sum of four uniforms). */
const gauss = (): number => (rand() + rand() + rand() + rand() - 2) / 0.5774

type Pt = readonly [number, number]
const whole = (v: number): string => String(Math.round(v))
const tenth = (v: number): string => String(Math.round(v * 10) / 10)

/** Many stars as one path: each is a zero-length segment with a round cap. */
function dots(
  pts: readonly Pt[],
  fmt: (v: number) => string,
  attrs: string,
): string {
  const d = pts.map(([x, y]) => `M${fmt(x)} ${fmt(y)}h0`).join('')
  return `<path d="${d}" fill="none" stroke-linecap="round" ${attrs}/>`
}

function field(count: number): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i < count; i++) pts.push([between(0, 1600), between(0, 1000)])
  return pts
}

// Stars: a far static layer, four twinkling groups, a nearer static layer.
const FAR = field(260)
const TWINKLE = [field(40), field(40), field(40), field(40)] as const
const NEAR = field(90)

// The galaxy, drawn flat around (0,0) in its own plane, then tilted by its group.
// Two trailing arms; the disk turns counter-clockwise, so the arms trail.
const MAX_R = 336
const core: Pt[] = []
const mid: Pt[] = []
const outer: Pt[] = []
const knots: Pt[] = []
const halo: Pt[] = []

for (let k = 0; k < 2; k++) {
  for (let i = 0; i < 300; i++) {
    const t = (i + rand()) / 300
    const r0 = 22 + 290 * t ** 0.9
    const r = Math.min(MAX_R, Math.max(4, r0 + gauss() * (5 + 0.08 * r0)))
    const th = k * Math.PI + 8.2 * t + gauss() * 0.12
    const p: Pt = [r * Math.cos(th), r * Math.sin(th)]
    if (r0 > 90 && r0 < 270 && rand() < 0.06) knots.push(p)
    else if (r0 < 80) core.push(p)
    else if (r0 < 180) mid.push(p)
    else outer.push(p)
  }
}
for (let i = 0; i < 160; i++) {
  const r = Math.min(MAX_R, 20 + 310 * rand() ** 1.6)
  const th = between(0, Math.PI * 2)
  halo.push([r * Math.cos(th), r * Math.sin(th)])
}

// Sparkle stars, kept out of the middle band (x 520 to 1080) where the words sit
// and off the galaxy in the top right.
const GLINT = 'M0-9L1.3-1.3L9 0L1.3 1.3L0 9L-1.3 1.3L-9 0L-1.3-1.3Z'
const SPARKLES: readonly (readonly [number, number, number, number])[] = [
  // x, y, scale, delay in seconds
  [140, 120, 1.1, 0],
  [430, 260, 0.8, -2.5],
  [300, 560, 1, -5],
  [90, 790, 0.9, -1.2],
  [470, 900, 0.7, -3.8],
  [1180, 640, 0.9, -4.4],
  [1500, 560, 1.1, -0.7],
  [1430, 880, 0.8, -6.1],
  [1120, 470, 0.6, -2]
]

function sparkle([x, y, s, delay]: readonly [number, number, number, number]): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<circle r="12" fill="url(#glow)"/>` +
    `<path class="sp" style="animation-delay:${delay}s" d="${GLINT}" fill="#f6f3ff"/>` +
    `</g>`
  )
}

const STYLE = [
  '.gal{transform:translate(1320px,260px) scale(.72)}',
  // The turn is stepped: 3600 steps over 600 s is a tenth of a degree six times a
  // second, which reads as smooth and repaints a tenth as often.
  '.spin{transform-box:fill-box;transform-origin:center;animation:spin 600s steps(3600) infinite}',
  '@keyframes spin{to{transform:rotate(-360deg)}}',
  '.tw{animation:tw 8s ease-in-out infinite}',
  '.t1{animation-duration:6.2s}',
  '.t2{animation-duration:8.4s;animation-delay:-3s}',
  '.t3{animation-duration:10.6s;animation-delay:-7s}',
  '.t4{animation-duration:13s;animation-delay:-2s}',
  '@keyframes tw{0%,100%{opacity:.85}50%{opacity:.2}}',
  '.sp{transform-box:fill-box;transform-origin:center;animation:sp 7s ease-in-out infinite}',
  '@keyframes sp{0%,100%{transform:scale(1);opacity:.95}50%{transform:scale(.55);opacity:.5}}',
  '.m1{animation:m1 19s linear 4s infinite}',
  '@keyframes m1{0%{opacity:0;transform:translate(150px,60px)}1.5%{opacity:.95}5%,100%{opacity:0;transform:translate(470px,200px)}}',
  '.m2{animation:m2 27s linear 13s infinite}',
  '@keyframes m2{0%{opacity:0;transform:translate(1500px,520px)}1.2%{opacity:.9}3.8%,100%{opacity:0;transform:translate(1180px,660px)}}',
  // Narrower boxes crop the sides, so the galaxy moves in and shrinks to stay whole.
  '@media (max-aspect-ratio:7/5){.gal{transform:translate(1120px,280px) scale(.66)}}',
  '@media (max-aspect-ratio:1/1){.gal{transform:translate(990px,300px) scale(.55)}}',
  '@media (max-aspect-ratio:3/4){.gal{transform:translate(875px,240px) scale(.42)}}',
].join('')

function radial(id: string, stops: readonly (readonly [number, string, number])[], extra = ''): string {
  const s = stops
    .map(([at, color, op]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${op}"/>`)
    .join('')
  return `<radialGradient id="${id}"${extra}>${s}</radialGradient>`
}

const DEFS =
  '<defs>' +
  radial('sky', [[0, '#17123a', 1], [0.5, '#0b0a22', 1], [1, '#05050f', 1]], ' cx="0.5" cy="0.35" r="0.8"') +
  radial('n1', [[0, '#8a2f9c', 0.36], [0.5, '#6a2a8a', 0.14], [1, '#4a1f70', 0]]) +
  radial('n2', [[0, '#1f5a96', 0.32], [0.5, '#1d4f8a', 0.12], [1, '#163a6e', 0]]) +
  radial('n3', [[0, '#3f2f9a', 0.3], [0.5, '#35288a', 0.11], [1, '#251c66', 0]]) +
  radial('gneb', [[0, '#7a3aa0', 0.34], [0.55, '#5a2a86', 0.12], [1, '#3a1f66', 0]]) +
  radial('disk', [[0, '#8a6cff', 0.2], [0.55, '#5b3fb8', 0.08], [1, '#3a2a85', 0]]) +
  radial('core', [[0, '#fff6e6', 0.95], [0.18, '#ffd9a8', 0.55], [0.5, '#c79bff', 0.18], [1, '#7d6bff', 0]]) +
  radial('glow', [[0, '#d6ceff', 0.55], [1, '#d6ceff', 0]]) +
  '<linearGradient id="mt1" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-150" y2="-66">' +
  '<stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.3" stop-color="#c9d4ff" stop-opacity="0.6"/><stop offset="1" stop-color="#8fa2ff" stop-opacity="0"/>' +
  '</linearGradient>' +
  '<linearGradient id="mt2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="150" y2="-66">' +
  '<stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.3" stop-color="#e0cfff" stop-opacity="0.6"/><stop offset="1" stop-color="#b08fff" stop-opacity="0"/>' +
  '</linearGradient>' +
  '</defs>'

const TWINKLE_COLORS = ['#ffffff', '#dfe6ff', '#ffe9d6', '#cdd8ff'] as const

export const SCENE: string =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' +
  `<style>${STYLE}</style>` +
  DEFS +
  '<!-- sky and nebulae -->' +
  '<rect width="1600" height="1000" fill="url(#sky)"/>' +
  '<ellipse cx="250" cy="830" rx="560" ry="310" fill="url(#n1)"/>' +
  '<ellipse cx="200" cy="150" rx="480" ry="270" fill="url(#n2)"/>' +
  '<ellipse cx="1460" cy="880" rx="500" ry="270" fill="url(#n3)"/>' +
  '<!-- stars -->' +
  dots(FAR, whole, 'stroke="#b9c3ff" stroke-width="1.4" opacity="0.5"') +
  TWINKLE.map((pts, i) =>
    dots(pts, whole, `class="tw t${i + 1}" stroke="${TWINKLE_COLORS[i]}" stroke-width="2" opacity="0.85"`),
  ).join('') +
  dots(NEAR, whole, 'stroke="#eef1ff" stroke-width="2.5" opacity="0.9"') +
  SPARKLES.map(sparkle).join('') +
  '<!-- meteors, hidden at rest -->' +
  '<g class="m1" opacity="0"><path d="M0 0L-150-66" stroke="url(#mt1)" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle r="1.8" fill="#ffffff"/></g>' +
  '<g class="m2" opacity="0"><path d="M0 0L150-66" stroke="url(#mt2)" stroke-width="2" stroke-linecap="round" fill="none"/><circle r="1.6" fill="#ffffff"/></g>' +
  '<!-- the galaxy -->' +
  '<g class="gal" transform="translate(1320 260) scale(0.72)">' +
  '<ellipse rx="470" ry="300" transform="rotate(-24)" fill="url(#gneb)"/>' +
  '<g transform="rotate(-24) scale(1 0.52)">' +
  '<circle r="330" fill="url(#disk)"/>' +
  '<g class="spin">' +
  '<circle r="340" fill="none"/>' +
  dots(halo, tenth, 'stroke="#c9c2ff" stroke-width="2.2" opacity="0.6"') +
  dots(outer, tenth, 'stroke="#a9c6ff" stroke-width="2.8" opacity="0.85"') +
  dots(mid, tenth, 'stroke="#e3d8ff" stroke-width="3.2" opacity="0.9"') +
  dots(core, tenth, 'stroke="#ffe2bd" stroke-width="3.8"') +
  dots(knots, tenth, 'stroke="#ff8fd4" stroke-width="4.2" opacity="0.9"') +
  '</g>' +
  '<circle r="120" fill="url(#core)"/>' +
  '<circle r="9" fill="#fffaf2"/>' +
  '</g>' +
  '</g>' +
  '</svg>'

// ---------------------------------------------------------------------------
// Style: the conversation's own rows. Over a moving backdrop every row that has
// colored words gets a solid, or nearly solid, fill, or the app falls back to
// its own colors for that row.

const STYLE_RULES: ThemeStyle = {
  UserMessage: {
    color: '#f3f0ff',
    backgroundColor: '#2e2570',
    fill: { gradient: { stops: ['#3a2a85', '#24205e'], angle: 135 } },
    radius: [18, 18, 4, 18],
    borderColor: '#7d6bff',
    borderWidth: 1,
    shadow: { blur: 18, color: '#7d6bff40' },
    paddingX: 16,
    paddingY: 12,
  },
  AssistantMessage: {
    backgroundColor: '#0f0d24e6',
    radius: 16,
    borderColor: '#2c2763',
    borderWidth: 1,
    padding: 16,
    shadow: { y: 4, blur: 20, color: '#00000066' },
  },
  Heading: { color: '#c4b5ff', fontWeight: 'semibold', letterSpacing: 0.3 },
  ToolUse: {
    color: '#b8adff',
    backgroundColor: '#100e26',
    borderColor: '#2a2560',
    borderWidth: 1,
    radius: 10,
    paddingX: 10,
    paddingY: 4,
  },
}

// ---------------------------------------------------------------------------
// Sound: plays only after the speaker in the session's title bar is pressed.
// Quiet and sparse: a low drone, a faint pad, a little brown noise and rare
// bells in A major pentatonic.

const SOUND: ThemeSound = {
  ambience: {
    reverb: 0.7,
    layers: [
      {
        wave: 'sine',
        drone: true,
        notes: ['A1', 'E2'],
        gain: 0.22,
        filter: { type: 'lowpass', hz: 260, to: 520 },
        tremolo: { hz: 0.07, depth: 0.3 },
      },
      {
        wave: 'triangle',
        drone: true,
        notes: ['A3', 'E4', 'B4'],
        gain: 0.05,
        filter: { type: 'lowpass', hz: 900, to: 1600 },
        tremolo: { hz: 0.11, depth: 0.5 },
      },
      { wave: 'brown', drone: true, gain: 0.06, filter: { type: 'lowpass', hz: 400 } },
      {
        wave: 'bell',
        notes: ['E5', 'F#5', 'A5', 'B5', 'C#6', 'E6'],
        scatter: 0.04,
        gain: 0.07,
        attack: 0.01,
        release: 3.5,
        pan: -0.6,
      },
      {
        wave: 'bell',
        notes: ['E5', 'F#5', 'A5', 'B5', 'C#6', 'E6'],
        scatter: 0.03,
        gain: 0.06,
        attack: 0.01,
        release: 3.5,
        pan: 0.6,
      },
    ],
  },
  cues: {
    send: {
      reverb: 0.5,
      layers: [
        { wave: 'sine', notes: ['A4'], glide: 7, attack: 0.01, release: 0.35, gain: 0.12 },
        { wave: 'pink', filter: { type: 'bandpass', hz: 600, to: 3000 }, attack: 0.02, release: 0.3, gain: 0.05 },
      ],
    },
    tool: {
      layers: [{ wave: 'sine', notes: ['E6'], attack: 0.003, release: 0.08, gain: 0.06 }],
    },
    done: {
      reverb: 0.6,
      layers: [{ wave: 'bell', notes: ['A4', 'E5', 'A5'], step: 0.11, release: 1.6, gain: 0.14 }],
    },
    ask: {
      reverb: 0.5,
      layers: [{ wave: 'bell', notes: ['E5', 'B5'], step: 0.14, release: 1.2, gain: 0.14 }],
    },
    error: {
      layers: [
        {
          wave: 'triangle',
          notes: ['E3', 'C3'],
          step: 0.16,
          release: 0.5,
          gain: 0.14,
          filter: { type: 'lowpass', hz: 900 },
        },
      ],
    },
    compact: {
      reverb: 0.6,
      layers: [
        { wave: 'sine', notes: ['E5'], glide: -12, attack: 0.02, release: 1.2, gain: 0.1 },
        { wave: 'pink', filter: { type: 'bandpass', hz: 2400, to: 400 }, attack: 0.05, release: 1.1, gain: 0.05 },
      ],
    },
    // The engine renders one copy per note, so keep notes x (release + reverb
    // tail) under its 32-second budget: 9 notes at 1.4 s / 0.6 came to 42.
    click: {
      reverb: 0.5,
      layers: [
        {
          wave: 'bell',
          notes: ['A4', 'B4', 'C#5', 'E5', 'F#5', 'A5', 'B5'],
          release: 1.1,
          gain: 0.12,
        },
      ],
    },
  },
}

// ---------------------------------------------------------------------------
// The looks session.start tries in order, each with less, since an older build
// refuses a whole set over an attribute it doesn't know.

/** Colors and the moving scene: what every build that draws themes takes. */
export const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 18, tint: '#0c0b1d', opacity: 0.5 } },
}

/** Everything but sound. */
export const NO_SOUND: ThemeSetArgs = { ...BASE, style: STYLE_RULES }

/** The whole look. */
export const FULL: ThemeSetArgs = { ...NO_SOUND, sound: SOUND }
