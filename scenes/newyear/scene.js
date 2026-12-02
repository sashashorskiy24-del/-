// "Alex Meets Santa" — one ~32 s New Year short.
// Audio: assets/audio/newyear_voiceover_full.wav (Kokoro TTS, tools/make_newyear_vo.py) + sfx.json.
(function () {
  const { prog, blink, wob, clamp, lerp, f1, E } = A;
  const T = window.TIMING;

  // ---------------- who speaks when (scenes/newyear/lines.json) ----------------
  const ALEX_LINES = [[1.5, 2.49], [4.65, 5.25], [7.71, 8.92], [13.68, 14.48], [18.16, 18.94], [21.14, 22.91], [25.21, 26.09]];
  const SANTA_LINES = [[2.84, 4.3], [5.7, 7.26], [10.02, 13.38], [14.88, 17.86], [19.39, 20.89]];   // "Oh no. Not again." comes from inside the chimney
  const inLine = (L, t) => L.some(([a, b]) => t >= a - 0.05 && t <= b + 0.1);

  // ---------------- looks ----------------
  // same Alex as the pizza shorts: natural hands with fingers, normal legs
  const ALEX_LOOK = { smooth: true, armW: 40, legW: 52, shX: 1.3, hipX: 1.35, shoeSc: 1.25, headSc: 1.12, eyeSc: 1.18, handSc: 1.35 };
  const SANTA_LOOK = { kind: 'santa', outfit: 'santa', smooth: true, armW: 42, shX: 1.5, hipX: 1.45, shoeSc: 1.35, headSc: 1.12, eyeSc: 1.0, handSc: 1.3,
    armCol: '#c8252c', armRim: '#e86a6a', cuff: '#fbfaf6', pants: '#b81f27' };
  const SC = 0.9;
  const FLOOR = 1500;
  const STAND = FLOOR - 280 * SC;           // hip height when standing
  const ALEX_X = 300, SANTA_X = 650;
  // fireplace: centre, opening (where Santa's legs dangle)
  const FX = 830, OX0 = 680, OX1 = 980, OT = 1130;
  const HANG = OT + 40;                     // Santa's hip when stuck in the chimney
  const BOX = { x: 482, y: STAND - 95 };    // where the gift changes hands

  // ---------------- set: cosy living room on New Year's Eve ----------------
  let SET = null;
  function room() {
    if (SET) return SET;
    const o = [];
    o.push(`<defs>
      <linearGradient id="nWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f2724"/><stop offset=".6" stop-color="#5a3730"/><stop offset="1" stop-color="#4c2f29"/></linearGradient>
      <linearGradient id="nFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4430"/><stop offset="1" stop-color="#3f2619"/></linearGradient>
      <linearGradient id="nSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1532"/><stop offset=".7" stop-color="#26386a"/><stop offset="1" stop-color="#3b4f86"/></linearGradient>
      <linearGradient id="nBrick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d5a45"/><stop offset="1" stop-color="#6f4433"/></linearGradient>
      <linearGradient id="nStone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9cdb9"/><stop offset="1" stop-color="#b8a98f"/></linearGradient>
      <linearGradient id="nAO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
      <radialGradient id="nWarm"><stop offset="0" stop-color="#ffc46b" stop-opacity=".55"/><stop offset=".5" stop-color="#ffa24a" stop-opacity=".18"/><stop offset="1" stop-color="#ffa24a" stop-opacity="0"/></radialGradient>
      <radialGradient id="nEmber"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".9"/><stop offset=".5" stop-color="#d2461d" stop-opacity=".4"/><stop offset="1" stop-color="#d2461d" stop-opacity="0"/></radialGradient>
      <radialGradient id="nStar"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient>
      <pattern id="nPaper" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 8l4 8-4 8-4-8Z" fill="#e8c48a" opacity=".08"/><path d="M0 38h60" stroke="#000" stroke-opacity=".05" stroke-width="2"/></pattern>
      <clipPath id="nGlass"><rect x="236" y="346" width="308" height="458"/></clipPath>
      <filter id="nSoft"><feGaussianBlur stdDeviation="14"/></filter>
      <filter id="nBlur6"><feGaussianBlur stdDeviation="6"/></filter>
    </defs>`);
    // walls (warm wallpaper), ceiling shadow, wainscot
    o.push(`<rect x="-800" y="-800" width="2700" height="${FLOOR + 800}" fill="url(#nWall)"/><rect x="-800" y="-800" width="2700" height="${FLOOR + 800}" fill="url(#nPaper)"/>`);
    o.push(`<rect x="-800" y="-800" width="2700" height="1000" fill="url(#nAO)" opacity=".7"/>`);
    o.push(`<rect x="-800" y="${FLOOR - 300}" width="2700" height="300" fill="#3a221b"/>`);
    for (let x = -780; x < 1900; x += 260) o.push(`<rect x="${x}" y="${FLOOR - 270}" width="230" height="230" rx="6" fill="none" stroke="#2c1913" stroke-width="7"/>`);
    o.push(`<rect x="-800" y="${FLOOR - 312}" width="2700" height="16" fill="#6b4430"/>`);
    // window frame + curtains (the sky, snow and fireworks are drawn per frame)
    o.push(`<rect x="210" y="320" width="360" height="510" rx="8" fill="#2a1a14"/>`);
    return (SET = o.join(''));
  }
  // skyline seen through the window
  function windowView(t) {
    const o = [`<g clip-path="url(#nGlass)"><rect x="236" y="346" width="308" height="458" fill="url(#nSky)"/>`];
    for (let i = 0; i < 26; i++) o.push(`<circle cx="${236 + (i * 71) % 308}" cy="${356 + (i * 37) % 200}" r="${1.6 + (i % 3) * 0.7}" fill="#fff" opacity="${f1(0.4 + 0.4 * Math.abs(Math.sin(t * 1.3 + i)))}"/>`);
    o.push(`<circle cx="470" cy="420" r="34" fill="#fbf3d6"/><circle cx="482" cy="412" r="30" fill="url(#nSky)" opacity=".0"/>`);
    o.push(fireworks(t));
    // snowy roofs and lit windows
    o.push(`<path d="M236 690l50-40 50 40h20v-60h70l30-30 30 30v60h64V804H236Z" fill="#1a2240"/>`);
    o.push(`<path d="M236 692l50-42 50 42M406 630l30-30 30 30" fill="none" stroke="#eef3ff" stroke-width="10" stroke-linejoin="round"/>`);
    for (const [x, y] of [[262, 720], [300, 740], [380, 700], [420, 660], [452, 700], [500, 735], [520, 690]]) o.push(`<rect x="${x}" y="${y}" width="12" height="16" fill="#ffd27a" opacity=".9"/>`);
    o.push(`<rect x="236" y="770" width="308" height="34" fill="#eef3ff"/>`);
    // falling snow
    for (let i = 0; i < 44; i++) {
      const sp = 40 + (i * 13) % 50, x = 236 + (i * 97.3) % 308 + Math.sin(t * 1.2 + i) * 8;
      const y = 340 + ((t * sp + i * 53) % 470);
      o.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${2.5 + (i % 3)}" fill="#fff" opacity=".9"/>`);
    }
    o.push('</g>');
    // frame bars, sill, curtains, little garland
    o.push(`<path d="M236 346h308v458H236Z M248 358v434h136V358Z M396 358v434h136V358Z" fill="#efe6d6" fill-rule="evenodd"/><path d="M236 575h308" stroke="#efe6d6" stroke-width="12"/>`);
    o.push(`<rect x="196" y="804" width="388" height="26" rx="5" fill="#d9cdb9"/><rect x="196" y="828" width="388" height="10" fill="#000" opacity=".3"/>`);
    o.push(`<rect x="160" y="292" width="460" height="14" rx="7" fill="#2a1a14"/>`);
    o.push(`<path d="M170 306h86c-12 190 16 380 4 556H160c14-190-6-380 10-556Z" fill="#7c2a2a"/><path d="M200 306c-6 190 8 380 0 556" stroke="#5a1d1d" stroke-width="10" fill="none" opacity=".7"/>`);
    o.push(`<path d="M524 306h86c16 176-6 366 10 556H520c-12-176 16-366 4-556Z" fill="#7c2a2a"/><path d="M580 306c6 190-8 380 0 556" stroke="#5a1d1d" stroke-width="10" fill="none" opacity=".7"/>`);
    o.push(lights(t, 170, 300, 610, 300, 40, 12));
    // candles on the sill
    for (const x of [270, 510]) o.push(candle(t, x, 804, x));
    return o.join('');
  }

  // a string of twinkling bulbs hanging in a sag between two points
  const BULB = ['#ff5a5f', '#ffd84a', '#5ad1ff', '#7dff8a', '#ff9de2'];
  function lights(t, x0, y0, x1, y1, sag, n) {
    const o = [`<path d="M${x0} ${y0}Q${(x0 + x1) / 2} ${y0 + sag * 2} ${x1} ${y1}" fill="none" stroke="#1d2a1a" stroke-width="4"/>`];
    for (let i = 1; i < n; i++) {
      const k = i / n, x = lerp(x0, x1, k), y = lerp(y0, y1, k) + 4 * sag * k * (1 - k) + 8;
      const on = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7 + x0);
      const c = BULB[(i + (x0 | 0)) % BULB.length];
      o.push(`<circle cx="${f1(x)}" cy="${f1(y + 4)}" r="18" fill="${c}" opacity="${f1(0.22 * on)}" filter="url(#nBlur6)"/><ellipse cx="${f1(x)}" cy="${f1(y + 4)}" rx="6" ry="9" fill="${c}" opacity="${f1(0.55 + 0.45 * on)}"/>`);
    }
    return o.join('');
  }
  function candle(t, x, y, seed) {
    const fl = 1 + 0.12 * Math.sin(t * 17 + seed) + 0.08 * Math.sin(t * 29 + seed * 2);
    return `<circle cx="${x}" cy="${y - 70}" r="${f1(46 * fl)}" fill="url(#nWarm)"/>` +
      `<rect x="${x - 10}" y="${y - 52}" width="20" height="52" rx="4" fill="#f6efe0" stroke="#3a2a1e" stroke-width="3"/>` +
      `<path d="M${x} ${f1(y - 56 - 24 * fl)}C${x + 9} ${y - 64} ${x + 7} ${y - 54} ${x} ${y - 54}C${x - 7} ${y - 54} ${x - 9} ${y - 64} ${x} ${f1(y - 56 - 24 * fl)}Z" fill="#ffd36b"/>`;
  }

  // fireworks behind the roofs (finale)
  const BURSTS = [[29.85, 330, 450, '#ffd84a'], [30.35, 470, 400, '#ff6b81'], [30.9, 380, 500, '#8fe9ff'], [31.35, 490, 470, '#b8ff8f'], [31.7, 300, 400, '#ff9de2']];
  function fireworks(t) {
    const o = [];
    for (const [t0, x, y, c] of BURSTS) {
      const rk = prog(t, t0 - 0.35, t0, 'out');
      if (rk > 0 && rk < 1) o.push(`<path d="M${x} ${f1(lerp(800, y, rk))}v40" stroke="#ffe9b0" stroke-width="5" stroke-linecap="round" opacity=".9"/>`);
      const k = clamp((t - t0) / 1.3);
      if (k <= 0 || k >= 1) continue;
      const r = 95 * E.out(k), op = 1 - k;
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
        o.push(`<path d="M${f1(x + dx * r * 0.55)} ${f1(y + dy * r * 0.55 + k * 20)}L${f1(x + dx * r)} ${f1(y + dy * r + k * 30)}" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity="${f1(op)}"/>`);
      }
      o.push(`<circle cx="${x}" cy="${y}" r="${f1(30 * (1 - k))}" fill="#fff" opacity="${f1(op)}"/>`);
    }
    return o.join('');
  }
  function flash(t) {
    let v = 0, c = '#fff';
    for (const [t0, , , col] of BURSTS) { const k = (t - t0) / 0.35; if (k > 0 && k < 1) { v = Math.max(v, 1 - k); c = col; } }
    return v > 0 ? `<rect x="-800" y="-800" width="2700" height="3200" fill="${c}" opacity="${f1(0.1 * v)}"/>` : '';
  }

  // ---------------- christmas tree (left) ----------------
  let TREE = null;
  function tree(t) {
    const cx = 40, base = FLOOR - 60;
    if (!TREE) {
      const o = [];
      o.push(`<ellipse cx="${cx}" cy="${FLOOR + 20}" rx="300" ry="34" fill="#000" opacity=".35" filter="url(#nSoft)"/>`);
      o.push(`<rect x="${cx - 18}" y="${base - 20}" width="36" height="60" fill="#5a3a24"/>`);
      const tiers = [[base, 290, 230], [base - 170, 240, 220], [base - 330, 185, 200], [base - 470, 125, 170]];
      for (const [y, w, h] of tiers) {
        o.push(`<path d="M${cx - w} ${y}Q${cx} ${y + 34} ${cx + w} ${y}L${cx + 18} ${y - h}H${cx - 18}Z" fill="#1f5a36" stroke="#0e2a19" stroke-width="7" stroke-linejoin="round"/>`);
        o.push(`<path d="M${cx - w * 0.55} ${y - 8}L${cx - 10} ${y - h + 10}" stroke="#3d8a52" stroke-width="10" stroke-linecap="round" opacity=".6"/>`);
      }
      // ornaments
      const balls = [[-180, -60, '#d83a3a'], [120, -40, '#e8b83a'], [-40, -120, '#3a7bd8'], [200, -110, '#d83a3a'], [-120, -230, '#e8b83a'], [90, -250, '#d83a3a'], [-20, -330, '#c45ad8'], [-70, -420, '#3a7bd8'], [60, -470, '#e8b83a'], [-230, -30, '#c45ad8'], [10, -560, '#d83a3a']];
      for (const [dx, dy, c] of balls) o.push(`<circle cx="${cx + dx}" cy="${base + dy}" r="19" fill="${c}" stroke="#141414" stroke-width="4"/><circle cx="${cx + dx - 6}" cy="${base + dy - 6}" r="5" fill="#fff" opacity=".7"/>`);
      // gifts under the tree
      const gifts = [[cx - 150, 120, 96, '#2e7d5b', '#f2c94c'], [cx + 40, 150, 76, '#c8252c', '#fbfaf6'], [cx + 170, 90, 110, '#3a5fb0', '#ff8fb3']];
      for (const [x, w, h, c, r] of gifts) o.push(`<rect x="${x - w / 2}" y="${FLOOR - h}" width="${w}" height="${h}" rx="6" fill="${c}" stroke="#141414" stroke-width="5"/><rect x="${x - 8}" y="${FLOOR - h}" width="16" height="${h}" fill="${r}"/><path d="M${x} ${FLOOR - h}c-30-30-46 0-22 4M${x} ${FLOOR - h}c30-30 46 0 22 4" fill="none" stroke="${r}" stroke-width="8" stroke-linecap="round"/>`);
      TREE = o.join('');
    }
    const o = [`<circle cx="${cx}" cy="${base - 300}" r="420" fill="url(#nWarm)" opacity=".8"/>`, TREE];
    // garland lights spiralling down
    o.push(lights(t, cx - 110, base - 450, cx + 150, base - 380, 18, 7));
    o.push(lights(t, cx + 190, base - 300, cx - 220, base - 200, 24, 9));
    o.push(lights(t, cx - 270, base - 120, cx + 270, base - 30, 26, 11));
    // glowing star
    const tw = 1 + 0.08 * Math.sin(t * 4);
    o.push(`<circle cx="${cx}" cy="${base - 650}" r="${f1(70 * tw)}" fill="url(#nStar)"/>`);
    o.push(`<path transform="translate(${cx} ${base - 650}) scale(${f1(tw)})" d="M0 -46L13 -15H46L19 5L29 38L0 18L-29 38L-19 5L-46 -15H-13Z" fill="#ffd84a" stroke="#6b4b08" stroke-width="5" stroke-linejoin="round"/>`);
    return o.join('');
  }

  // ---------------- fireplace ----------------
  function fireBack(t) {
    const fl = 0.75 + 0.25 * Math.sin(t * 5) * Math.sin(t * 2.3);
    const o = [`<rect x="${OX0}" y="${OT}" width="${OX1 - OX0}" height="${FLOOR - OT}" fill="#1b0f0b"/>`];
    for (let y = OT + 10; y < FLOOR; y += 34) for (let x = OX0 + ((y / 34) % 2) * 30; x < OX1; x += 60) o.push(`<rect x="${x}" y="${y}" width="56" height="30" rx="3" fill="#2a1711"/>`);
    o.push(`<ellipse cx="${FX}" cy="${FLOOR - 30}" rx="160" ry="70" fill="url(#nEmber)" opacity="${f1(fl)}"/>`);
    o.push(`<path d="M${FX - 110} ${FLOOR - 18}h220" stroke="#111" stroke-width="12" stroke-linecap="round"/>`);
    for (const [dx, r] of [[-60, 12], [-25, 15], [10, 11], [45, 14], [75, 10]]) o.push(`<circle cx="${FX + dx}" cy="${FLOOR - 30}" r="${r}" fill="#ff7a2e" opacity="${f1(0.6 + 0.4 * Math.sin(t * 6 + dx))}"/>`);
    return o.join('');
  }
  let FRONT = null;
  function fireFront(t) {
    if (!FRONT) {
      const o = [];
      // chimney breast up to the ceiling + brick surround with the opening cut out
      o.push(`<path d="M610 -800H1050V925H610Z" fill="url(#nBrick)"/>`);
      for (let y = -790; y < 925; y += 40) for (let x = 610 + ((y / 40) % 2 ? 0 : 40); x < 1050; x += 80) o.push(`<rect x="${x}" y="${y}" width="76" height="36" rx="3" fill="none" stroke="#5a3628" stroke-width="3" opacity=".6"/>`);
      o.push(`<path d="M590 955H1070V${FLOOR}H590Z M${OX0} ${OT}V${FLOOR}H${OX1}V${OT}Q${FX} ${OT - 40} ${OX0} ${OT}Z" fill="url(#nStone)" fill-rule="evenodd" stroke="#3a2a1e" stroke-width="7"/>`);
      o.push(`<path d="M${OX0} ${OT}Q${FX} ${OT - 40} ${OX1} ${OT}" fill="none" stroke="#3a2a1e" stroke-width="8"/>`);
      o.push(`<rect x="560" y="922" width="540" height="40" rx="6" fill="#6b4430" stroke="#2c1913" stroke-width="6"/>`);
      o.push(`<rect x="570" y="${FLOOR - 20}" width="520" height="24" fill="#9c8d75" stroke="#3a2a1e" stroke-width="5"/>`);
      // framed picture above the mantel
      o.push(`<rect x="730" y="640" width="200" height="150" fill="#2a1a14"/><rect x="744" y="654" width="172" height="122" fill="#c9b79a"/><path d="M752 760l46-56 34 34 28-26 48 48Z" fill="#6d7b52"/><circle cx="880" cy="690" r="14" fill="#e8b46a"/>`);
      // clock on the mantel (5 to midnight)
      o.push(`<g transform="translate(830 860)"><rect x="-52" y="-50" width="104" height="112" rx="30" fill="#5a3a24" stroke="#2c1913" stroke-width="5"/><circle r="38" fill="#f6efe0" stroke="#2c1913" stroke-width="5"/><path d="M0 0V-28M0 0L-10 -24" stroke="#141414" stroke-width="5" stroke-linecap="round"/></g>`);
      FRONT = o.join('');
    }
    const o = [FRONT];
    o.push(candle(t, 620, 922, 1), candle(t, 1040, 922, 2));
    o.push(lights(t, 570, 962, 1090, 962, 22, 12));
    // stockings
    for (const [x, c, tr] of [[660, '#c8252c', 0], [1000, '#2e7d5b', 1]]) {
      const sw = Math.sin(t * 1.5 + x) * 2;
      o.push(`<g transform="translate(${x} 975) rotate(${f1(sw)})"><path d="M-26 0H26V92Q26 120 56 122Q80 124 80 146Q80 168 52 168H-6Q-26 168 -26 140Z" fill="${c}" stroke="#141414" stroke-width="5" stroke-linejoin="round"/><rect x="-32" y="-6" width="64" height="30" rx="10" fill="#fbfaf6" stroke="#141414" stroke-width="5"/>${tr ? '' : ''}</g>`);
    }
    return o.join('');
  }

  function floor() {
    const o = [`<rect x="-800" y="${FLOOR}" width="2700" height="1000" fill="url(#nFloor)"/>`];
    let y = FLOOR, gap = 26, row = 0;
    while (y < 2500) { o.push(`<rect x="-800" y="${f1(y)}" width="2700" height="3" fill="#2a170e" opacity=".55"/>`); for (let x = -800 + (row % 3) * 140; x < 1900; x += 420) o.push(`<rect x="${x}" y="${f1(y)}" width="3" height="${f1(gap)}" fill="#2a170e" opacity=".45"/>`); y += gap; gap *= 1.14; row++; }
    o.push(`<rect x="-800" y="${FLOOR - 12}" width="2700" height="16" fill="#2c1913"/><rect x="-800" y="${FLOOR + 4}" width="2700" height="40" fill="url(#nAO)"/>`);
    // round rug with pattern
    o.push(`<ellipse cx="560" cy="1700" rx="560" ry="96" fill="#000" opacity=".3" filter="url(#nSoft)"/><ellipse cx="560" cy="1690" rx="540" ry="90" fill="#7c2a2a"/><ellipse cx="560" cy="1690" rx="480" ry="72" fill="none" stroke="#e8c48a" stroke-width="10"/><ellipse cx="560" cy="1690" rx="400" ry="54" fill="#8e3434"/><ellipse cx="560" cy="1690" rx="320" ry="38" fill="none" stroke="#e8c48a" stroke-width="6" stroke-dasharray="20 14"/>`);
    return o.join('');
  }

  // soot clouds puffing out of the fireplace
  const PUFFS = [[0.58, 0.7], [2.55, 1.25], [27.75, 1.2]];
  function soot(t) {
    const o = [];
    for (const [t0, s] of PUFFS) {
      const k = clamp((t - t0) / 1.1);
      if (k <= 0 || k >= 1) continue;
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.05 + 0.9 * i / 8), r = (70 + 160 * E.out(k)) * s;
        const x = FX + Math.cos(a) * r * 1.1, y = FLOOR - 120 + Math.sin(a) * r * 0.6 - k * 60;
        o.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1((50 + 40 * k) * s * (0.8 + 0.3 * ((i * 7) % 3) / 2))}" fill="${i % 2 ? '#3b3533' : '#555'}" opacity="${f1(0.85 * (1 - k))}"/>`);
      }
    }
    return o.join('');
  }

  // ---------------- props ----------------
  function giftBox(x, y, lidK, s = 1) {
    const o = [`<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})">`];
    if (lidK > 0) {   // coal inside
      o.push(`<g>${[[-28, -44], [0, -50], [26, -44], [-12, -38], [14, -38]].map(([cx, cy]) => `<path d="M${cx - 16} ${cy + 6}l6-16 14-4 12 10-2 14-16 6Z" fill="#1b1b1b" stroke="#000" stroke-width="3"/><path d="M${cx - 6} ${cy - 6}l6-2" stroke="#9a9a9a" stroke-width="3" stroke-linecap="round"/>`).join('')}</g>`);
    }
    o.push(`<rect x="-55" y="-45" width="110" height="88" rx="6" fill="#c8252c" stroke="#141414" stroke-width="5"/><rect x="-9" y="-45" width="18" height="88" fill="#f2c94c"/>`);
    // lid flies up and spins off
    const lx = lidK * -40, ly = -lidK * 150 + lidK * lidK * 60, lr = -lidK * 140;
    o.push(`<g transform="translate(${f1(lx)} ${f1(-48 + ly)}) rotate(${f1(lr)})" opacity="${f1(1 - prog(lidK, 0.8, 1))}"><rect x="-62" y="-14" width="124" height="26" rx="6" fill="#d8343b" stroke="#141414" stroke-width="5"/><rect x="-9" y="-14" width="18" height="26" fill="#f2c94c"/><path d="M0 -14c-34-36-56 0-26 4M0 -14c34-36 56 0 26 4" fill="none" stroke="#f2c94c" stroke-width="9" stroke-linecap="round"/></g>`);
    o.push('</g>');
    return o.join('');
  }
  function coal(x, y, s = 1) {
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})"><path d="M-24 8l8-24 22-8 20 14-2 22-24 10Z" fill="#1b1b1b" stroke="#000" stroke-width="4"/><path d="M-8 -12l10-4M8 2l8-2" stroke="#a5a5a5" stroke-width="4" stroke-linecap="round"/></g>`;
  }
  // Santa's naughty list: rolled top in his hands, sheet hanging down to the floor and rolling toward Alex
  function scroll(t, hx, hy, L, Lf) {
    if (L <= 0) return '';
    const w = 150, x0 = hx - w / 2, bottom = Math.min(hy + L, FLOOR + 8), o = [];
    o.push(`<rect x="${f1(x0)}" y="${f1(hy)}" width="${w}" height="${f1(bottom - hy)}" fill="#f6ecd0" stroke="#8a7350" stroke-width="4"/>`);
    for (let y = hy + 30, i = 0; y < bottom - 14; y += 24, i++) o.push(`<path d="M${f1(x0 + 18)} ${f1(y)}h${f1(70 + (i * 37) % 44)}" stroke="#8b7a5e" stroke-width="5" stroke-linecap="round"/><path d="M${f1(x0 + 122)} ${f1(y - 6)}l6 6 10-12" fill="none" stroke="${i % 3 ? '#c8252c' : '#2e7d5b'}" stroke-width="4"/>`);
    if (Lf > 0) {
      o.push(`<path d="M${f1(x0)} ${FLOOR - 4}h${f1(-Lf)}v${f1(26)}h${f1(Lf + w)}V${FLOOR - 4}Z" fill="#efe2c0" stroke="#8a7350" stroke-width="4"/>`);
      o.push(`<ellipse cx="${f1(x0 - Lf)}" cy="${FLOOR + 6}" rx="16" ry="20" fill="#f6ecd0" stroke="#8a7350" stroke-width="4"/>`);
    } else if (L > 40) o.push(`<ellipse cx="${f1(hx)}" cy="${f1(bottom)}" rx="${w / 2 + 4}" ry="14" fill="#efe2c0" stroke="#8a7350" stroke-width="4"/>`);
    o.push(`<rect x="${f1(x0 - 12)}" y="${f1(hy - 16)}" width="${w + 24}" height="32" rx="16" fill="#efe2c0" stroke="#8a7350" stroke-width="5"/>`);
    return o.join('');
  }

  // ---------------- characters ----------------
  function walkLegs(p, ph, amp) {
    p.legL = [-8 + 20 * Math.sin(ph) * amp, Math.max(0, -Math.sin(ph)) * 18 * amp];
    p.legR = [8 - 20 * Math.sin(ph) * amp, -Math.max(0, Math.sin(ph)) * 18 * amp];
  }

  function alexPose(t) {
    const p = Object.assign({ sc: SC }, ALEX_LOOK);
    const f = { turn: 0.45, look: [0.85, -0.1], mouth: 'smile', open: 0, brow: 0.3, browTilt: 0, eye: 1.08, pupil: 1.1 };
    f.blink = blink(t, [0.9, 4.0, 9.6, 12.2, 16.4, 20.0, 24.0, 27.3, 30.6]);
    const walkIn = prog(t, 0, 1.35, 'linear'), step = prog(t, 23.65, 24.15, 'inOut');
    p.x = lerp(-150, ALEX_X, E.sine(walkIn)) + 60 * step;
    const ph = t * Math.PI * 2 * 1.7;
    const amp = t < 1.35 ? 1 - prog(t, 1.15, 1.35) : (step > 0 && step < 1 ? Math.sin(Math.PI * step) : 0);
    p.y = STAND - Math.abs(Math.sin(ph)) * 8 * amp;
    walkLegs(p, ph, amp);
    p.lean = wob(t, 0.4, 1) * 1.2; p.headTilt = wob(t, 0.5, 2) * 1.5;
    const x = p.x, y = p.y;
    let wl = [x - 72, y - 14], wr = [x + 72, y - 14], hL = 'glove', hR = 'glove', rL = 0, rR = 0;
    let box = null, coalAt = null;

    if (t < 2.5) {           // tiptoeing in, hands up, nervous: "Uh... are you a thief?"
      wl = [x - 30, y - 130]; wr = [x + 60, y - 140]; p.lean += 5;
      f.eye = 1.2; f.pupil = 0.85; f.mouth = 'nervous'; f.look = [1, 0.1];
      if (t > 1.3) { f.browTilt = 0.45; f.brow = 0.5; f.lid = 0.15; }
    }
    if (t >= 2.5 && t < 3.3) {   // jumps at the soot cloud
      const j = Math.sin(Math.PI * prog(t, 2.55, 2.95, 'linear'));
      p.y -= j * 55; wl = [x - 115, y - 240]; wr = [x + 115, y - 240];
      f.eye = 1.4; f.pupil = 0.6; f.brow = 1; f.mouth = 'o'; f.open = 0.6;
    }
    if (t >= 3.3 && t < 4.55) { f.brow = 0.15; f.browTilt = -0.35; f.lid = 0.25; f.mouth = 'flat'; f.look = [0.9, -0.2]; }
    if (t >= 4.55 && t < 7.65) {  // "Prove it." — arms crossed, skeptical
      const k = prog(t, 4.5, 4.75);
      wl = [lerp(wl[0], x + 38, k), lerp(wl[1], y - 118, k)]; wr = [lerp(wr[0], x - 30, k), lerp(wr[1], y - 104, k)];
      f.browTilt = -0.5; f.lid = 0.3; f.mouth = 'flat'; f.brow = 0.1;
      if (t > 5.8) { const w = prog(t, 5.8, 7.2); f.lid = lerp(0.3, 0, w); f.eye = lerp(1.08, 1.35, w); f.pupil = lerp(1.1, 0.7, w); f.browTilt = lerp(-0.5, 0, w); f.brow = lerp(0.1, 0.9, w); f.mouth = 'o'; f.open = 0.3 * w; }
    }
    if (t >= 7.65 && t < 9.3) {   // "Okay... that's legit." — nods, open palms
      const k = prog(t, 7.65, 7.95, 'outBack');
      wl = [lerp(x + 38, x - 120, k), lerp(y - 118, y - 70, k)]; wr = [lerp(x - 30, x + 120, k), lerp(y - 104, y - 70, k)];
      rL = 40; rR = -40; p.headTilt += Math.sin((t - 7.7) * 9) * 4; f.brow = 0.55; f.mouth = 'smile';
    }
    if (t >= 9.3 && t < 13.6) { f.look = [0.75, 0.75]; f.eye = 1.25; f.brow = 0.7; f.mouth = 'o'; f.open = 0.15; }
    if (t >= 13.6 && t < 14.85) {  // "It was cozy!"
      const k = prog(t, 13.55, 13.8, 'outBack');
      wl = [lerp(wl[0], x - 150, k), lerp(wl[1], y - 210, k)]; wr = [lerp(wr[0], x + 150, k), lerp(wr[1], y - 210, k)];
      rL = 30; rR = -30; f.brow = 0.7; f.eye = 1.2; p.lean -= 3;
    }
    if (t >= 14.85 && t < 18.1) { wl = [x - 18, y - 70]; wr = [x + 26, y - 74]; f.mouth = 'nervous'; f.sweat = prog(t, 15.5, 16.3); f.browTilt = 0.4; f.brow = 0.5; }
    if (t >= 18.1 && t < 19.3) {   // "It was stuffy!" — fanning his face
      wr = [x + 70 + Math.sin(t * 22) * 14, y - 262]; rR = 180; f.sweat = 1; f.browTilt = 0.5; f.brow = 0.5;
    }
    if (t >= 19.3 && t < 21.1) { f.eye = 1.35; f.pupil = 0.55; f.sweat = 1; f.mouth = 'tight'; f.brow = 0.9; wl = [x - 18, y - 70]; wr = [x + 26, y - 74]; }
    if (t >= 21.1 && t < 23.0) {   // "We don't talk about the job interview." — stop hand, looks away
      const k = prog(t, 21.05, 21.3, 'outBack');
      wr = [lerp(x + 26, x + 165, k), lerp(y - 74, y - 215, k)]; rR = 180;
      f.turn = -0.15; f.look = [-1, -0.25]; f.lid = 0.35; f.brow = 0.2; f.browTilt = -0.2;
    }
    if (t >= 23.0 && t < 23.65) { wl = [x + 10, y - 150]; wr = [x + 50, y - 150]; f.eye = 1.3; f.pupil = 1.45; f.brow = 0.85; f.mouth = 'smile'; f.look = [0.9, 0.2]; }
    if (t >= 23.65 && t < 24.35) { // reaches for the gift
      const k = prog(t, 23.7, 24.2);
      wl = [lerp(x + 10, BOX.x - 52, k), lerp(y - 150, BOX.y + 8, k)]; wr = [lerp(x + 50, BOX.x + 46, k), lerp(y - 150, BOX.y + 8, k)];
      f.eye = 1.3; f.pupil = 1.45; f.brow = 0.85; f.mouth = 'smile'; f.look = [0.8, 0.5];
    }
    if (t >= 24.3) {
      const k = prog(t, 24.3, 24.6);
      const bx = lerp(BOX.x, x + 95, k), by = lerp(BOX.y, y - 80, k);
      const lid = prog(t, 24.65, 25.1, 'out');
      box = { x: bx, y: by, lid };
      wl = [bx - 52, by + 8]; wr = [bx + 50, by + 8]; f.look = [0.5, 0.9]; f.eye = 1.2; f.brow = 0.6;
      if (t >= 24.65 && t < 25.2) { f.mouth = 'o'; f.open = 0.4; f.pupil = 1.3; }
      if (t >= 25.1) {   // "Wow! Free heating!" — lifts a lump of coal like a treasure
        const u = prog(t, 25.1, 25.35, 'outBack');
        wr = [lerp(bx + 50, x + 125, u), lerp(by + 8, y - 300, u)]; rR = 180;
        if (t > 26.3) { const v = prog(t, 26.3, 26.7); wr = [lerp(x + 125, x + 72, v), lerp(y - 300, y - 250, v)]; }
        coalAt = [wr[0], wr[1] - 40];
        f.look = [0.6, -0.8]; f.happy = t > 25.2 && t < 26.4; f.brow = 0.8; f.mouth = 'smile'; f.blush = prog(t, 26.3, 26.8) * 0.8;
      }
      if (t > 27.4) { f.look = [1, 0.1]; f.happy = false; f.eye = 1.15; f.brow = 0.6; f.mouth = 'smile'; }
      if (t > 29.75) { f.turn = -0.1; f.look = [-0.9, -0.8]; f.happy = true; }
    }
    p.armL = CH.armIK(p, -1, wl[0], wl[1], -1); p.armR = CH.armIK(p, 1, wr[0], wr[1], 1);
    p.handL = hL; p.handR = hR; p.handRotL = rL; p.handRotR = rR; p.thumbL = 1; p.thumbR = -1;
    const s = LIPSYNC.talk(T, t, ALEX_LINES);
    if (s && s.mouth) { f.mouth = s.mouth; f.open = s.open; }
    p.face = f;
    return { p, box, coalAt };
  }

  function santaPose(t) {
    const p = Object.assign({ sc: SC }, SANTA_LOOK);
    const f = { turn: -0.45, look: [-0.85, -0.05], mouth: 'smile', open: 0, brow: 0.35, browTilt: 0, eye: 1.0, pupil: 1.0, blush: 0.55 };
    f.blink = blink(t, [3.6, 8.3, 11.9, 16.6, 20.4, 23.4, 26.0]);
    let layer = 'front', x = SANTA_X, y = STAND;
    const crouch = FLOOR - 170;
    p.lean = wob(t, 0.35, 4) * 1; p.headTilt = wob(t, 0.45, 6) * 1.2;
    let wl = [x - 82, y - 12], wr = [x + 82, y - 12], hL = 'glove', hR = 'glove', rL = 0, rR = 0;
    let scrollAt = null, giving = null;
    const kick = (ph, a) => { p.legL = [-14 + 26 * Math.sin(ph) * a, 30 + 30 * Math.max(0, Math.sin(ph * 1.3)) * a]; p.legR = [14 + 26 * Math.sin(ph + 2) * a, -30 - 30 * Math.max(0, Math.sin(ph * 1.3 + 1)) * a]; };

    if (t < 0.5) return null;
    if (t < 2.45) {                     // legs drop into the fireplace and kick
      layer = 'inside'; x = FX;
      y = lerp(OT - 380, HANG, prog(t, 0.45, 0.6, 'in')) + Math.sin(Math.PI * prog(t, 0.6, 0.8)) * 14;
      kick(t * Math.PI * 2 * 2.4, 1);
    } else if (t < 2.62) {              // falls down onto the grate
      layer = 'inside'; x = FX;
      const k = prog(t, 2.45, 2.62, 'in');
      y = lerp(HANG, crouch, k); p.legK = [0.62, 1]; p.legL = [-45, 85]; p.legR = [45, -85];
    } else if (t < 3.05) {              // hops out into the room
      const k = prog(t, 2.62, 3.05, 'inOut');
      x = lerp(FX, SANTA_X, k); y = lerp(crouch, STAND, k) - Math.sin(Math.PI * k) * 70;
      p.legK = A.mix([0.62, 1], [1, 1], k); p.legL = A.mix([-45, 85], [-8, 0], k); p.legR = A.mix([45, -85], [8, 0], k);
      p.sqY = 1 - 0.12 * Math.sin(Math.PI * prog(t, 2.62, 2.75));
    } else if (t < 26.9) {
      p.legL = [-8, 0]; p.legR = [8, 0];
    } else if (t < 27.65) {             // walks back to the fireplace
      const k = prog(t, 26.9, 27.65, 'linear'), ph = (t - 26.9) * Math.PI * 2 * 1.8, a = Math.min(1, k * 5) * (1 - prog(t, 27.5, 27.65));
      x = lerp(SANTA_X, FX, E.sine(k)); y = STAND - Math.abs(Math.sin(ph)) * 8 * a; walkLegs(p, ph, a);
      f.turn = 0.35; f.look = [1, -0.4];
    } else {                            // jumps up the chimney … and gets stuck again
      x = FX;
      const k = prog(t, 27.65, 27.85, 'out');
      y = lerp(STAND, HANG, k) + (t > 27.85 ? Math.sin(Math.PI * prog(t, 27.85, 28.05)) * 12 : 0);
      if (t > 27.72) layer = 'inside';
      if (t > 27.85) kick(t * Math.PI * 2 * 3.2, 1 - 0.5 * prog(t, 30.2, 31));
      else { p.legL = [-8, 10]; p.legR = [8, -10]; }
    }
    p.x = x; p.y = y; wl = [x - 82, y - 12]; wr = [x + 82, y - 12];
    if (layer === 'inside') { wl = [x - 70, y - 420]; wr = [x + 70, y - 420]; }
    if (t >= 2.62 && t < 3.05) { wl = [x - 130, y - 170]; wr = [x + 120, y - 180]; }

    if (t >= 3.05 && t < 26.9) {
      if (t < 4.5) {                     // "I'm Santa Claus!" — arms wide, proud
        const k = prog(t, 2.95, 3.25, 'outBack');
        wl = [lerp(x - 82, x - 165, k), lerp(y - 12, y - 195, k)]; wr = [lerp(x + 82, x + 165, k), lerp(y - 12, y - 195, k)];
        rL = 30; rR = -30; p.lean -= 4; f.brow = 0.6;
      }
      if (t >= 4.5 && t < 5.6) { f.browTilt = -0.45; f.lid = 0.25; f.mouth = 'flat'; wl = [x - 70, y - 40]; wr = [x + 70, y - 40]; }
      if (t >= 5.6 && t < 7.45) {         // "Ho! Ho! Ho!" — hands on the belly, belly bounces
        wl = [x - 62, y - 70]; wr = [x + 62, y - 70]; rL = -60; rR = 60;
        p.sqY = 1 + 0.025 * Math.sin(t * 28); p.headTilt -= 7; f.happy = true;
      }
      if (t >= 7.45 && t < 9.0) { f.mouth = 'smile'; p.headTilt += Math.sin((t - 7.5) * 8) * 3; }
      if (t >= 9.0 && t < 23.5) {        // the naughty list
        const pull = prog(t, 9.0, 9.35);
        const hx = x - 70, hy = y - 92;
        wl = [lerp(x + 40, hx - 72, pull), lerp(y - 110, hy, pull)]; wr = [lerp(x + 60, hx + 72, pull), lerp(y - 110, hy, pull)];
        rL = 100; rR = -100;
        let L = 360 * prog(t, 9.35, 9.85, 'out');
        let Lf = 170 * prog(t, 9.75, 10.25, 'out');
        const roll = prog(t, 22.9, 23.45, 'in'); L *= 1 - roll; Lf *= 1 - Math.min(1, roll * 2);
        if (pull >= 1 || t > 9.3) scrollAt = { x: hx, y: hy, L, Lf };
        f.look = [-0.2, 0.9]; f.lid = 0.1; f.mouth = 'flat'; f.brow = 0.3;
        if (inLine(ALEX_LINES, t) || (t > 20.9 && t < 23.0)) { f.look = [-0.95, -0.2]; f.lid = 0.3; f.brow = 0.25; }
        if (t >= 19.3 && t < 21.0) { f.look = [-0.95, -0.35]; f.browTilt = -0.5; f.lid = 0.2; p.headTilt -= 4; }
        if (t >= 21.0 && t < 23.0) { f.lid = 0.45; f.browTilt = 0; }
      }
      if (t >= 23.5 && t < 24.45) {      // hands over the present
        const k = prog(t, 23.55, 24.15);
        wl = [lerp(x - 82, BOX.x + 52, k), lerp(y - 12, BOX.y + 12, k)]; rL = 70;
        giving = { x: wl[0] - 52, y: wl[1] - 10, s: prog(t, 23.5, 23.7, 'outBack') };
        f.mouth = 'smile'; f.lid = 0.15; f.brow = 0.45;
      }
      if (t >= 24.45 && t < 26.15) { f.look = [-0.95, -0.1]; if (t > 25.2) { f.lid = 0.45; f.mouth = 'flat'; f.brow = 0.1; } }
      if (t >= 26.15) {                   // facepalm
        const k = prog(t, 26.15, 26.45);
        const hd = CH.headPos(Object.assign({}, p, { x, y }));
        wl = [lerp(x - 82, hd[0] - 10, k), lerp(y - 12, hd[1] - 10, k)]; rL = 180;
        if (k > 0.7) f.sleep = true; p.headTilt += 8 * k; f.mouth = 'flat';
      }
    }
    p.x = x; p.y = y;
    p.armL = CH.armIK(p, -1, wl[0], wl[1], -1); p.armR = CH.armIK(p, 1, wr[0], wr[1], 1);
    p.handL = hL; p.handR = hR; p.handRotL = rL; p.handRotR = rR; p.thumbL = 1; p.thumbR = -1;
    const s = LIPSYNC.talk(T, t, SANTA_LINES);
    if (s && s.mouth) { f.mouth = s.mouth; f.open = s.open; }
    if (f.happy && f.mouth === 'smile') { f.mouth = 'open'; f.open = 0.3; }
    p.face = f;
    return { p, layer, scrollAt, giving };
  }

  // ---------------- camera ----------------
  const SHOTS = [
    [0, 'wide'], [1.45, 'alex'], [2.4, 'fire'], [3.25, 'santa'], [4.6, 'alex'], [5.62, 'santa'], [7.62, 'alex'], [9.0, 'two'],
    [13.6, 'alex'], [14.8, 'santa'], [18.08, 'alex'], [19.3, 'santaTight'], [21.05, 'alex'], [23.0, 'two'], [25.1, 'alexTight'],
    [26.1, 'santa'], [26.85, 'wide'],
  ];
  const shotAt = t => { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x[0]) s = x; return s; };
  function camera(t, aHead, sHead) {
    const [t0, kind] = shotAt(t), l = t - t0, push = 1 + l * 0.02;
    if (kind === 'wide') return t < 5 ? { cx: 560, cy: 1180, z: 1.12 * push } : { cx: 590, cy: 1130, z: 1.12 - l * 0.012 };
    if (kind === 'fire') return { cx: FX - 40, cy: OT + 120, z: 1.45 * push };
    if (kind === 'alex') return { cx: aHead[0] + 40, cy: aHead[1] + 170, z: 1.7 * push };
    if (kind === 'alexTight') return { cx: aHead[0] + 50, cy: aHead[1] + 60, z: 2.3 + l * 0.08 };
    if (kind === 'santa') return { cx: sHead[0] - 30, cy: sHead[1] + 170, z: 1.7 * push };
    if (kind === 'santaTight') return { cx: sHead[0] - 20, cy: sHead[1] + 60, z: 2.5 + l * 0.12 };
    if (kind === 'two') return { cx: (aHead[0] + sHead[0]) / 2, cy: aHead[1] + 260, z: 1.25 * push };
  }

  const subs = SUBS.makeWordSubs(T);
  const subsEl = document.getElementById('subs'), nyEl = document.getElementById('ny');
  const svg = document.getElementById('svg');
  const shadow = (x, w) => `<ellipse cx="${f1(x)}" cy="${FLOOR + 22}" rx="${w}" ry="18" fill="#000" opacity=".3" filter="url(#nSoft)"/>`;

  window.renderFrame = function (t) {
    const a = alexPose(t), s = santaPose(t);
    const aHead = CH.headPos(a.p), sHead = s ? CH.headPos(s.p) : [SANTA_X, STAND - 270];
    const c = camera(t, aHead, sHead);
    const o = [`<defs>${CH.defs()}</defs>`];
    o.push(`<g transform="translate(540 960) scale(${c.z.toFixed(4)}) translate(${f1(-c.cx)} ${f1(-c.cy)})">`);
    o.push(room(), windowView(t), floor(), tree(t), fireBack(t));
    if (s && s.layer === 'inside') o.push(CH.figure(s.p));
    o.push(fireFront(t));
    if (s && s.layer === 'front') {
      o.push(shadow(s.p.x, 130), CH.figure(s.p));
      if (s.scrollAt) { o.push(scroll(t, s.scrollAt.x, s.scrollAt.y, s.scrollAt.L, s.scrollAt.Lf)); o.push(CH.figure(Object.assign({}, s.p, { _handsOnly: 'LR' }))); }
      if (s.giving) { o.push(giftBox(s.giving.x, s.giving.y, 0, s.giving.s)); o.push(CH.figure(Object.assign({}, s.p, { _handsOnly: 'L' }))); }
    }
    o.push(soot(t));
    o.push(shadow(a.p.x, 120), CH.figure(a.p));
    if (a.box) { o.push(giftBox(a.box.x, a.box.y, a.box.lid)); o.push(CH.figure(Object.assign({}, a.p, { _handsOnly: a.coalAt ? 'L' : 'LR' }))); }
    if (a.coalAt) { o.push(coal(a.coalAt[0], a.coalAt[1], 1.3)); o.push(CH.figure(Object.assign({}, a.p, { _handsOnly: 'R' }))); }
    o.push(flash(t));
    o.push('</g>');
    // night mood: warm vignette
    o.push(`<defs><radialGradient id="nVig" cx=".5" cy=".5" r=".78"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#140806" stop-opacity=".45"/></radialGradient></defs><rect width="1080" height="1920" fill="url(#nVig)"/>`);
    const fade = prog(t, T.duration - 0.45, T.duration - 0.02, 'in');
    if (fade > 0) o.push(`<rect width="1080" height="1920" fill="#000" opacity="${fade.toFixed(3)}"/>`);
    svg.innerHTML = o.join('');
    subsEl.innerHTML = t > 29.7 ? '' : subs(t);
    const ny = prog(t, 29.9, 30.3, 'outBack');
    nyEl.style.opacity = clamp(ny * 3).toFixed(3);
    nyEl.style.transform = `scale(${(0.5 + 0.5 * ny).toFixed(3)}) rotate(${(-3 * Math.sin(t * 3)).toFixed(2)}deg)`;
  };
})();
