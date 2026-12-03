// Lottie animation data (bodymovin JSON) built in code so the colours follow the theme accent.

const prop = (k) => ({ a: 0, k });
const transform = () => ({
  ty: "tr",
  p: prop([0, 0]),
  a: prop([0, 0]),
  s: prop([100, 100]),
  r: prop(0),
  o: prop(100),
  sk: prop(0),
  sa: prop(0),
  nm: "Transform",
});
const stroke = (color, width, opacity = 100) => ({
  ty: "st",
  c: prop(color),
  o: prop(opacity),
  w: prop(width),
  lc: 2,
  lj: 2,
  nm: "Stroke",
});
const ellipse = (size, pos = [0, 0]) => ({ ty: "el", d: 1, s: prop(size), p: prop(pos), nm: "Ellipse" });
const group = (items, name) => ({ ty: "gr", it: [...items, transform()], nm: name });
const linearEase = { i: { x: [1], y: [1] }, o: { x: [0], y: [0] } };

const layer = (ind, name, shapes, ks, op) => ({
  ddd: 0,
  ind,
  ty: 4,
  nm: name,
  sr: 1,
  ks: {
    o: prop(100),
    r: prop(0),
    p: prop([100, 100, 0]),
    a: prop([0, 0, 0]),
    s: prop([100, 100, 100]),
    ...ks,
  },
  ao: 0,
  shapes,
  ip: 0,
  op,
  st: 0,
  bm: 0,
});

const base = (name, op, layers) => ({
  v: "5.7.0",
  fr: 60,
  ip: 0,
  op,
  w: 200,
  h: 200,
  nm: name,
  ddd: 0,
  assets: [],
  layers,
});

/** Spinning arc over a faint ring — used for loading states. */
export function createLoaderAnimation(color) {
  const OP = 90;
  const ring = layer(2, "Ring", [group([ellipse([110, 110]), stroke(color, 12, 22)], "Ring")], {}, OP);
  const arc = layer(
    1,
    "Arc",
    [
      group(
        [
          ellipse([110, 110]),
          stroke(color, 12),
          { ty: "tm", s: prop(0), e: prop(28), o: prop(0), m: 1, nm: "Trim" },
        ],
        "Arc"
      ),
    ],
    {
      r: { a: 1, k: [{ ...linearEase, t: 0, s: [0] }, { t: OP, s: [360] }] },
    },
    OP
  );
  return base("Loader", OP, [arc, ring]);
}

/** Magnifier that gently floats — used for "nothing found" states. */
export function createEmptyAnimation(color) {
  const OP = 120;
  const ease = { i: { x: 0.45, y: 1 }, o: { x: 0.55, y: 0 } };
  const bob = {
    p: {
      a: 1,
      k: [
        { ...ease, t: 0, s: [100, 104, 0], to: [0, 0, 0], ti: [0, 0, 0] },
        { ...ease, t: 60, s: [100, 92, 0], to: [0, 0, 0], ti: [0, 0, 0] },
        { t: OP, s: [100, 104, 0] },
      ],
    },
  };
  const lens = group([ellipse([76, 76], [-10, -10]), stroke(color, 11)], "Lens");
  const handle = group(
    [
      {
        ty: "sh",
        nm: "Handle",
        ks: {
          a: 0,
          k: {
            i: [[0, 0], [0, 0]],
            o: [[0, 0], [0, 0]],
            v: [[20, 20], [52, 52]],
            c: false,
          },
        },
      },
      stroke(color, 14),
    ],
    "Handle"
  );
  const dots = [-28, -10, 8].map((x, i) =>
    group([ellipse([8, 8], [x, -10]), { ty: "fl", c: prop(color), o: prop(60), r: 1, nm: `Fill ${i}` }], `Dot ${i}`)
  );
  const magnifier = layer(1, "Magnifier", [lens, handle, ...dots], bob, OP);
  const shadow = layer(
    2,
    "Shadow",
    [group([ellipse([90, 10], [0, 78]), { ty: "fl", c: prop(color), o: prop(14), r: 1, nm: "Fill" }], "Shadow")],
    {},
    OP
  );
  return base("Empty", OP, [magnifier, shadow]);
}

/** Reads the current theme accent (CSS variable) as a Lottie colour [r, g, b, 1] */
export function readAccentColor() {
  const fallback = [0.937, 0.267, 0.267, 1];
  if (typeof document === "undefined") return fallback;
  let raw = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  if (/^#[0-9a-f]{3}$/i.test(raw)) raw = "#" + raw.slice(1).replace(/./g, "$&$&");
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(raw);
  if (!m) return fallback;
  return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255, 1];
}
