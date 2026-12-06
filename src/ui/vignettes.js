// Little ink-and-wash headpieces for the storybook pages, one for each kind of stop, drawn as inline SVG so they
// stay crisp at any size. Ink is the page's ink colour; the washes are soft and see-through like watercolour.
const INK = "#4a3426";
const wrap = (body, label) =>
  `<svg class="vignette" viewBox="0 0 200 84" role="img" aria-label="${label}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
// a wavy ground line with a few grass ticks, shared by every scene
const GROUND = `<path d="M8 72 Q40 66 70 71 T130 70 T192 72" />
  <path d="M22 70 l-2 -5 M26 70 l1 -6 M150 71 l-2 -5 M155 71 l1 -6 M172 72 l0 -5" stroke-width="1.1" />`;

export const VIGNETTES = {
  // the peddler's little cart with a lantern on a pole and bundles under a canvas
  visitor: wrap(
    `${GROUND}
    <ellipse cx="100" cy="46" rx="58" ry="30" fill="rgba(240,190,110,0.18)" stroke="none" />
    <path d="M64 58 h62 v-16 h-62 z" fill="rgba(170,110,70,0.25)" />
    <path d="M62 42 q31 -22 66 0" fill="rgba(200,120,120,0.28)" />
    <path d="M70 42 v-6 M85 42 v-10 M100 42 v-11 M115 42 v-8" stroke-width="1.1" />
    <circle cx="76" cy="64" r="8" fill="rgba(240,220,180,0.6)" /><circle cx="76" cy="64" r="1.5" />
    <circle cx="114" cy="64" r="8" fill="rgba(240,220,180,0.6)" /><circle cx="114" cy="64" r="1.5" />
    <path d="M126 50 l24 -4" /><path d="M132 42 v-26 l8 -4" />
    <path d="M136 14 h8 l2 5 v8 h-12 v-8 z" fill="rgba(255,210,110,0.55)" />
    <circle cx="140" cy="23" r="10" fill="rgba(255,210,110,0.25)" stroke="none" />`,
    "A peddler's cart",
  ),
  // a campfire of crossed logs with sparks rising, a kettle on a hook
  hearth: wrap(
    `${GROUND}
    <circle cx="100" cy="52" r="34" fill="rgba(255,170,80,0.22)" stroke="none" />
    <path d="M78 70 l44 -10 M78 60 l44 10" stroke-width="3" />
    <path d="M100 64 c-14 -6 -10 -20 0 -34 c2 10 12 12 8 22 c4 -4 6 -8 4 -12 c8 10 4 22 -12 24 z" fill="rgba(255,150,60,0.6)" />
    <path d="M100 62 c-5 -3 -4 -10 0 -16 c3 6 6 10 0 16 z" fill="rgba(255,230,140,0.85)" />
    <path d="M84 28 l1 -3 M116 24 l1 -3 M90 20 l0 -3 M122 30 l2 -2" stroke-width="1.2" />
    <path d="M62 72 l6 -62 M138 72 l-6 -62 M60 10 h80" />
    <path d="M100 10 v5" stroke-width="1.1" />
    <path d="M93 15 h14 l-2 9 h-10 z" fill="rgba(90,90,100,0.4)" />`,
    "A campfire",
  ),
  // Old Moth's spool, a needle with a looping thread, a thimble
  sewing: wrap(
    `${GROUND}
    <ellipse cx="100" cy="46" rx="54" ry="28" fill="rgba(220,160,200,0.18)" stroke="none" />
    <path d="M66 64 h22 M66 36 h22 M70 36 v28 M84 36 v28" />
    <path d="M71 40 h12 v20 h-12 z" fill="rgba(210,80,110,0.5)" stroke="none" />
    <path d="M100 64 l40 -44" stroke-width="2" /><ellipse cx="138" cy="22" rx="2" ry="4" transform="rotate(42 138 22)" />
    <path d="M139 21 c18 -8 22 18 4 22 c-20 4 -24 -18 -48 -6 c-12 6 -14 20 -6 24" stroke="#c0405a" stroke-width="1.4" />
    <path d="M120 70 l3 -14 h12 l3 14 z" fill="rgba(200,170,110,0.5)" />
    <path d="M124 62 h10 M123 66 h12" stroke-width="0.9" />`,
    "A spool and a needle",
  ),
  // a round pond with reeds and the moon's reflection
  pond: wrap(
    `<ellipse cx="100" cy="58" rx="66" ry="16" fill="rgba(130,180,220,0.35)" />
    <ellipse cx="100" cy="58" rx="44" ry="9" stroke-width="1" />
    <ellipse cx="120" cy="58" rx="7" ry="3" fill="rgba(255,245,210,0.8)" stroke="none" />
    <circle cx="120" cy="18" r="8" fill="rgba(255,245,210,0.7)" />
    <path d="M44 62 q-2 -20 4 -34 M50 62 q0 -14 6 -26 M150 62 q2 -18 -2 -30 M156 62 q0 -12 6 -22" />
    <ellipse cx="48" cy="28" rx="2.5" ry="6" fill="rgba(140,90,60,0.6)" />
    <ellipse cx="148" cy="32" rx="2.5" ry="6" fill="rgba(140,90,60,0.6)" />
    <path d="M70 50 q6 -3 12 0 M128 66 q5 -2 10 0" stroke-width="1" />`,
    "A reflecting pond",
  ),
  // an open storybook with a quill and a bookmark
  tale: wrap(
    `${GROUND}
    <ellipse cx="100" cy="46" rx="60" ry="28" fill="rgba(240,210,140,0.2)" stroke="none" />
    <path d="M100 30 q-22 -10 -44 -2 v34 q22 -8 44 2 z" fill="rgba(255,250,235,0.75)" />
    <path d="M100 30 q22 -10 44 -2 v34 q-22 -8 -44 2 z" fill="rgba(255,250,235,0.75)" />
    <path d="M100 30 v34" />
    <path d="M64 36 q14 -4 28 0 M64 42 q14 -4 28 0 M64 48 q10 -3 20 0 M108 36 q14 -4 28 0 M108 42 q14 -4 28 0" stroke-width="0.9" />
    <path d="M104 64 v12 l3 -3 l3 3 v-12" stroke="#a8303a" fill="rgba(200,60,70,0.5)" />
    <path d="M140 26 q14 -16 26 -18 q-6 12 -22 22 z" fill="rgba(240,240,250,0.7)" /><path d="M140 26 l-6 8" />`,
    "An open storybook",
  ),
  // a Guardian's flame cupped in the Keeper's two hands
  flame: wrap(
    `<circle cx="100" cy="42" r="32" fill="rgba(255,200,90,0.25)" stroke="none" />
    <path d="M100 50 c-12 -6 -8 -20 0 -34 c8 14 12 28 0 34 z" fill="rgba(255,170,70,0.7)" />
    <path d="M100 48 c-4 -3 -4 -9 0 -15 c4 6 4 12 0 15 z" fill="rgba(255,240,170,0.9)" />
    <path d="M70 52 q6 18 30 18 q24 0 30 -18 q-12 6 -30 6 q-18 0 -30 -6 z" fill="rgba(110,140,90,0.45)" />
    <path d="M76 56 l-4 -6 M82 60 l-2 -7 M118 60 l2 -7 M124 56 l4 -6" stroke-width="1.2" />`,
    "A flame held in two hands",
  ),
};
