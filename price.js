// 치수 나누기 · 제작 가능 검사 · 가격 · 재단표. 화면과 떨어져 있어 node로 검산한다.
export const T = 18;
export const MATS = {
  birch:  { name: '자작나무 합판', note: '단면의 겹이 그대로 보여요', kg: 680, paint: 0 },
  oak:    { name: '참나무 무늬목', note: '밝고 잔잔한 결', kg: 700, paint: 0 },
  walnut: { name: '호두나무 무늬목', note: '짙고 깊은 결', kg: 700, paint: 0 },
  chalk:  { name: '무광 도장 · 분필색', note: '손자국이 덜 남는 무광', kg: 740, paint: 4 },
  ink:    { name: '무광 도장 · 먹색', note: '손자국이 덜 남는 무광', kg: 740, paint: 4 },
};
export const BASES = { plinth: { name: '걸레받이', h: 60 }, leg: { name: '철제 다리', h: 150 }, wall: { name: '벽걸이', h: 0 } };
export const HANDS = { push: '눌러 열기', cut: '파낸 손잡이', bar: '황동 손잡이' };
// 사장님이 고치는 단가표(가상 금액)
export const RATES = {
  birch: 62000, oak: 88000, walnut: 118000, chalk: 104000, ink: 104000,
  back: 24000, box: 31000, waste: 15, edge: 1800,
  hinge: 7000, rail: 38000, push: 3500, cut: 6000, bar: 12000,
  plinth: 18000, leg: 22000, wall: 26000,
  cut1: 1500, build: 90000, rate: 22, margin: 15, ship: 60000, heavy: 60000, site: 120000,
  // 붙박이장: 자(300mm)당 단가(부가세 별도, 배송·설치 포함). 12-21 시세 검색: 기본형 10~12만, 중급 18~20만, 고급 30만 이상
  j_chalk: 110000, j_oak: 125000, j_ink: 170000, j_walnut: 250000,
  j_short: 25000, j_shelf: 15000, j_drawer: 110000, j_tall: 10, j_deep: 5, j_remove: 20000, j_slide: 30000,
};
export const RATE_NAMES = {
  birch: '자작 합판 1㎡', oak: '참나무 무늬목 1㎡', walnut: '호두나무 무늬목 1㎡', chalk: '도장 분필색 1㎡', ink: '도장 먹색 1㎡',
  back: '뒤판 1㎡', box: '서랍통 판재 1㎡', waste: '로스율(%)', edge: '엣지 마감 1m',
  hinge: '경첩 1개', rail: '서랍 레일 1조', push: '푸시 래치 1개', cut: '손잡이 파기', bar: '황동 손잡이',
  plinth: '받침 조절발 1m', leg: '철제 다리 1개', wall: '벽걸이 철물 1개',
  cut1: '재단 1장', build: '기본 조립', rate: '공임률(%)', margin: '이윤율(%)', ship: '배송 1건', heavy: '60kg 넘으면 추가', site: '현장 조립',
  j_chalk: '붙박이장 화이트 1자', j_oak: '붙박이장 오크 무늬 1자', j_ink: '붙박이장 무광 먹색 1자', j_walnut: '붙박이장 호두 무늬목 1자',
  j_short: '짧은 옷 2단 추가(칸당)', j_shelf: '선반장 추가(칸당)', j_drawer: '속서랍 3단 추가(칸당)', j_tall: '높이 2.3m 넘으면 추가(%)', j_deep: '깊이 60cm 넘으면 추가(%)', j_remove: '기존 장 철거 1자', j_slide: '슬라이딩 문 추가(1자)',
};
// 붙박이장 칸 안 구성과 마감 이름
export const INNER = { long: '긴 옷', short: '짧은 옷 2단', shelf: '선반장', drawer: '서랍 + 옷봉' };
export const JMATS = { chalk: { name: '화이트 · LPM', note: '가장 많이 하는 기본 마감' }, oak: { name: '오크 무늬 · LPM', note: '밝은 나뭇결 무늬' }, ink: { name: '무광 도장 · 먹색', note: '손자국이 덜 남는 무광' }, walnut: { name: '호두나무 무늬목', note: '진짜 나무 결, 짙은 색' } };
export const isJ = s => s.type === 'closet';
export const matInfo = s => (isJ(s) ? JMATS : MATS)[s.mat];
export const LIM = { w: [600, 3000], h: [380, 2400], d: [280, 450] };
export const JLIM = { w: [900, 4260], h: [2100, 2400], d: [450, 650] };
export const lim = s => isJ(s) ? JLIM : LIM;
export const ja = s => Math.ceil((s.w - 5) / 300); // 자 수: 300mm마다 1자, 남는 몇 mm는 버린다
const cl = (v, a, b) => Math.min(b, Math.max(a, v));

export function bounds(s) {
  const c = carcass(s), iw = s.w - 2 * T;
  if (isJ(s)) return { cols: [Math.max(1, Math.ceil((iw + T) / (620 + T))), Math.max(1, Math.floor((iw + T) / (400 + T)))], rows: [1, 1] };
  return { cols: [Math.max(1, Math.ceil((iw + T) / (900 + T))), Math.max(1, Math.floor((iw + T) / (240 + T)))],
           rows: [Math.max(1, Math.ceil((c - T) / (700 + T))), Math.max(1, Math.floor((c - T) / (150 + T)))] };
}
const carcass = s => s.h - BASES[s.base].h;

// 값이 범위를 벗어나면 만들 수 있는 값으로 되돌린다
export function tidy(s) {
  const LM = lim(s); s.w = cl(Math.round(s.w / 10) * 10, ...LM.w); s.h = cl(Math.round(s.h / 10) * 10, ...LM.h); s.d = cl(Math.round(s.d / 10) * 10, ...LM.d);
  if (isJ(s)) { if (!JMATS[s.mat]) s.mat = 'chalk'; s.base = 'plinth'; s.slide = !!s.slide; }
  const b = bounds(s); s.cols = cl(s.cols, ...b.cols); s.rows = cl(s.rows, ...b.rows);
  const old = s.cells || [], R = old.length || 1;
  s.cells = Array.from({ length: s.rows }, (_, r) => {
    // 아래 칸 모양을 지키며 줄 수를 바꾼다
    const src = old[Math.max(0, R - s.rows + r)] || old[0] || ['open'];
    return Array.from({ length: s.cols }, (_, c) => src[c] ?? (isJ(s) ? 'long' : src[c % src.length]) ?? 'open');
  });
  if (isJ(s)) { s.cells = s.cells.map(row => row.map(k => INNER[k] ? k : 'long')); return s; }
  const p = plan(s);
  s.cells = s.cells.map(row => row.map(k => canBe(k, p) === true ? k : 'open'));
  return s;
}

export function plan(s) {
  const hb = BASES[s.base].h, hc = s.h - hb, split = s.w > 2100 && s.cols > 1;
  const at = split ? Math.round(s.cols / 2) : 0;                 // 이 칸 앞에서 두 덩이로 나눈다
  const cw = (s.w - 2 * T - (s.cols - 1) * T - (split ? T : 0)) / s.cols, rh = (hc - (s.rows + 1) * T) / s.rows;
  const xs = []; let x = T;
  for (let c = 0; c < s.cols; c++) { if (split && c === at) x += T; xs.push(x); x += cw + T; }
  const ys = Array.from({ length: s.rows }, (_, r) => hb + T + (s.rows - 1 - r) * (rh + T)); // r=0이 맨 위, 값은 칸 바닥 높이
  return { hb, hc, split, at, cw, rh, xs, ys, j: isJ(s), modules: split ? 2 : 1, leaves: cw > (isJ(s) ? 900 : 560) ? 2 : 1 };
}

export function canBe(kind, p) {
  if (p.j) return INNER[kind] ? true : '붙박이장 칸에는 쓸 수 없어요';
  if (kind === 'door') return p.rh < 180 ? '문을 달기엔 칸이 낮아요' : true;
  if (kind === 'drawer') return p.rh > 420 ? '서랍으로 쓰기엔 칸이 높아요' : p.rh < 120 ? '서랍으로 쓰기엔 칸이 낮아요' : true;
  return true;
}

// 파낸 손잡이는 손가락이 들어가게 서랍통을 구멍보다 낮춘다
export const boxH = (s, rh) => Math.floor(s.hand === 'cut' ? Math.min(180, rh - 97) : Math.min(200, rh - 50));

// 합판 한 장은 1220 x 2440. 뒤판이 더 넓으면 세로 칸막이 가운데에서 잇는다
export function backs(s, p) {
  const out = [];
  for (const n of p.split ? [p.at, s.cols - p.at] : [s.cols]) {
    const W = n * p.cw + (n - 1) * T + 2 * T - 12; let from = 0;
    while (W - from > 1220) { let k = 0; for (let c = 1; c < n; c++) { const x = c * (p.cw + T) + T / 2 - 6; if (x > from && x - from <= 1220) k = x; } out.push(k - from); from = k; }
    out.push(W - from);
  }
  return out;
}

// 붙박이장 c번째 칸 문이 덮는 폭(왼쪽 끝부터 mm): 칸막이는 반씩, 몸통 끝 옆판은 다 덮고 문 사이는 3mm
export function doorAt(s, p, c) {
  const a = c === 0 || (p.split && c === p.at), b = c === s.cols - 1 || (p.split && c === p.at - 1);
  return [p.xs[c] - (a ? T : T / 2) + 1.5, p.xs[c] + p.cw + (b ? T : T / 2) - 1.5];
}
const leafW = (s, p, c) => { const [a, b] = doorAt(s, p, c); return (b - a - (p.leaves - 1) * 3) / p.leaves; };
export const kickIn = s => isJ(s) ? 4 : 80; // 붙박이장 받침은 벽에서 벽까지, 놓는 가구는 양옆 40mm씩 들어감
// 어느 칸에 무엇이 들어가는지 왼쪽부터
export const where = s => s.cells[0].map((k, i) => `${i + 1}칸 ${INNER[k]}`).join(' · ');
// 짧은 옷 2단: 봉 두 개 아래를 똑같이 비우고, 높이가 되면 1m까지. 칸 바닥에서 잰 mm
export function hang2(rh) {
  const drop = Math.min(1016, (rh - 204) / 2), low = drop, high = 2 * drop + 25;
  return { drop, low, high, shelf: high + 49 };
}
export function parts(s, p = plan(s)) {
  const L = [], add = (name, w, l, n, t = T, mat = s.mat, e = '-') => n > 0 && L.push({ name, w: Math.floor(w + 1e-6), l: Math.floor(l + 1e-6), n, t, mat, e }); // 치수는 늘 내림: 올리면 안 들어간다
  const iw = p.split ? [p.at, s.cols - p.at].map(n => n * p.cw + (n - 1) * T) : [s.w - 2 * T];
  add('옆판', s.d, p.hc, p.split ? 4 : 2, T, s.mat, s.base === 'plinth' ? '앞·위' : '앞·위·아래');
  iw.forEach((l, i) => add(p.split ? `윗판·아랫판 ${'가나'[i]}` : '윗판·아랫판', s.d, l, 2, T, s.mat, '앞'));
  add('세로 칸막이', s.d - 6, p.hc - 2 * T, s.cols - 1 - (p.split ? 1 : 0), T, s.mat, '앞');
  add('선반', s.d - 6, p.cw - .5, s.cols * (s.rows - 1), T, s.mat, '앞');
  backs(s, p).forEach((l, i, a) => add(a.length > 1 ? `뒤판 ${'가나다라'[i]}` : '뒤판', l, p.hc - 12, 1, 6, 'back'));
  if (isJ(s)) {
    const k = s.cells[0], n = x => k.filter(v => v === x).length, sh = n('long') + n('short') + n('drawer') + n('shelf') * 5 + n('drawer');
    if (s.slide) { const m = slides(s); add('슬라이딩 문(테까지 완제품)', (s.w + 40 * (m - 1)) / m - 2, p.hc - 28, m, 0, s.mat, '완제품'); /* 두께 0: 여기서 재단하지 않고 판 수에도 안 들어감 */ }
    else { const g = new Map(); k.forEach((_, c) => { const w = Math.floor(leafW(s, p, c) + 1e-6); g.set(w, (g.get(w) || 0) + p.leaves); }); [...g].sort((a, b) => b[0] - a[0]).forEach(([w, n], i) => add(g.size > 1 ? (i ? '문(가운데 칸)' : '문(몸통 끝 칸)') : '문(몸통 덮는 방식)', w, p.rh + 2 * T - 4, n, T, s.mat, '네 변')); }
    add('선반', s.d - T - 36, p.cw - .5, sh, T, s.mat, '앞');
    const nw = n('drawer') * 3, bh = 160;
    add('서랍 옆 받침판', s.d - T - 36, 623, n('drawer') * 2, T, s.mat, '앞'); add('속서랍 앞판', p.cw - 2 * T - 4, 200, nw, T, s.mat, '네 변');
    add('서랍 옆널', bh, slideLen(s.d - 110), nw * 2, 12, 'box'); add('서랍 앞뒤널', bh, p.cw - 2 * T - 26 - 24, nw * 2, 12, 'box'); add('서랍 바닥', slideLen(s.d - 110) - 6, p.cw - 2 * T - 32, nw, 6, 'box');
    const m = p.split ? 2 : 1, w = (s.w - kickIn(s)) / m; add('받침 앞뒤', 60, w, 2 * m, T, s.mat, '아래'); add('받침 가로대', 60, s.d - 118, m * (Math.max(1, Math.ceil(w / 600)) + 1));
    return L;
  }
  const k = s.cells.flat(), nd = k.filter(v => v === 'door').length, nw = k.filter(v => v === 'drawer').length;
  add('문', (p.cw - 4 - (p.leaves - 1) * 3) / p.leaves, p.rh - 4, nd * p.leaves, T, s.mat, '네 변');
  add('서랍 앞판', p.cw - 4, p.rh - 4, nw, T, s.mat, '네 변');
  const bh = boxH(s, p.rh);
  add('서랍 옆널', bh, slideLen(s.d - 60), nw * 2, 12, 'box'); add('서랍 앞뒤널', bh, p.cw - 26 - 24, nw * 2, 12, 'box'); add('서랍 바닥', slideLen(s.d - 60) - 6, p.cw - 32, nw, 6, 'box');
  if (s.base === 'plinth') { const m = p.split ? 2 : 1, w = (s.w - kickIn(s)) / m; add('받침 앞뒤', 60, w, 2 * m, T, s.mat, '아래'); add('받침 가로대', 60, s.d - 118, m * (Math.max(1, Math.ceil(w / 600)) + 1)); }
  return L;
}

export function quote(s, R = RATES) {
  if (isJ(s)) return jquote(s, R);
  const p = plan(s), L = parts(s, p), m2 = k => L.filter(x => x.mat === k).reduce((a, x) => a + x.w * x.l * x.n, 0) / 1e6;
  const cells = s.cells.flat(), nd = cells.filter(v => v === 'door').length * p.leaves, nw = cells.filter(v => v === 'drawer').length;
  const waste = 1 + R.waste / 100, count = L.reduce((a, x) => a + x.n, 0);
  const edge = L.filter(x => ['옆판', '세로 칸막이', '선반'].includes(x.name) || x.name.startsWith('윗판')).reduce((a, x) => a + (x.l + (x.name === '옆판' ? x.w * (s.base === 'plinth' ? 1 : 2) : 0)) * x.n, 0) / 1000 + L.filter(x => x.e === '네 변').reduce((a, x) => a + 2 * (x.w + x.l) * x.n, 0) / 1000;
  const board = (m2(s.mat) * R[s.mat] + m2('back') * R.back + m2('box') * R.box) * waste + edge * R.edge;
  const hinges = p.rh > 900 ? 3 : 2, legs = 2 * legX(s, p).length, hang = Math.max(2, s.cols + 1);
  const hard = nd * hinges * R.hinge + nw * R.rail + (s.base === 'plinth' ? s.w / 1000 * R.plinth : s.base === 'leg' ? legs * R.leg : hang * R.wall);
  const hand = (nd + nw) * R[s.hand];
  const work = R.build + count * R.cut1 + (board + hard) * R.rate / 100;
  const kg = L.reduce((a, x) => a + x.w * x.l * x.t * x.n / 1e9 * (MATS[x.mat]?.kg ?? 620), 0) + nw * 1.6 + nd * .2;
  const site = stands(s) ? 0 : R.site, ship = R.ship * p.modules + (kg > 60 ? R.heavy : 0) + site;
  const r = v => Math.round(v / 1000) * 1000, mg = v => r(v * (1 + R.margin / 100));
  const lines = [['판재와 앞면 마감', mg(board)], ['경첩·레일·받침', mg(hard)], ...(hand ? [['손잡이', mg(hand)]] : []), ['재단과 조립', mg(work)], [site ? '배송과 현장 조립' : '배송과 설치', r(ship)]];
  const net = lines.reduce((a, l) => a + l[1], 0), vat = Math.round(net * .1 / 1000) * 1000;
  const sheets = Math.ceil(L.filter(x => x.t === T).reduce((a, x) => a + x.w * x.l * x.n, 0) * waste / (1220 * 2440));
  return { p, parts: L, count, sheets, lines, net, vat, total: net + vat, kg: Math.round(kg), days: 10 + Math.ceil(count / 12) + MATS[s.mat].paint + (p.split ? 2 : 0) };
}
// 붙박이장은 자 단위로 판다: 자당 단가 × 자 수 + 칸 안 구성 추가 + 손잡이. 배송·설치는 자당 단가에 들어 있다
// 슬라이딩 문은 칸과 상관없이 큰 문 2~4짝이 두 줄 레일에서 겹쳐 움직인다
export const slideLen = d => Math.max(200, Math.floor(d / 50) * 50); // 서랍 레일은 5cm 단위로 나온다
// 슬라이딩 문은 두 줄이라 한 번에 열리는 자리가 왼쪽·가운데·오른쪽뿐이다. 어디에도 다 들어오지 않는 칸을 찾는다
export function hidden(s, p = plan(s)) {
  const np = slides(s), pw = (s.w + 40 * (np - 1)) / np, op = np === 2 ? [[0, s.w - pw], [pw, s.w]] : [[0, s.w - 2 * pw], [pw, s.w - pw], [2 * pw, s.w]];
  return p.xs.map((x, c) => [x, c]).filter(([x]) => !op.some(([a, b]) => x >= a - T - 1 && x + p.cw <= b + T + 1)).map(([, c]) => c);
}
export const slides = s => s.w <= 1850 ? 2 : s.w <= 2750 ? 3 : 4;
function jquote(s, R) {
  const p = plan(s), L = parts(s, p), J = ja(s), k = s.cells[0], n = x => k.filter(v => v === x).length, r = v => Math.round(v / 1000) * 1000;
  const up = 1 + (s.h > 2300 ? R.j_tall / 100 : 0) + (s.d > 600 ? R.j_deep / 100 : 0), unit = r(R['j_' + s.mat] * up);
  const leaves = s.slide ? slides(s) : s.cols * p.leaves, hand = s.hand === 'bar' ? leaves * R.bar : s.hand === 'push' ? leaves * 2 * R.push : 0;
  const extra = n('short') * R.j_short + n('shelf') * R.j_shelf + n('drawer') * R.j_drawer;
  const b0 = R.j_chalk, dm = R['j_' + s.mat] - b0, tl = s.h > 2300 ? r(R['j_' + s.mat] * R.j_tall / 100) : 0, dp = s.d > 600 ? r(R['j_' + s.mat] * R.j_deep / 100) : 0, w = v => v.toLocaleString('ko-KR'), IN = [['short', '짧은 옷 2단'], ['shelf', '선반장'], ['drawer', '속서랍 3단']].filter(([x]) => n(x)).map(([x, nm]) => [`${nm} ${n(x)}칸 × ${w(R['j_' + x])}원`, n(x) * R['j_' + x]]);
  const lines = [[`몸통·문 ${J}자 × ${w(b0)}원`, J * b0], ...(dm ? [[`마감 ${JMATS[s.mat].name} ${J}자 × ${w(dm)}원`, J * dm]] : []), ...(tl ? [[`높이 2300mm 넘음 ${J}자 × ${w(tl)}원`, J * tl]] : []), ...(dp ? [[`깊이 600mm 넘음 ${J}자 × ${w(dp)}원`, J * dp]] : []), ...(s.slide ? [[`슬라이딩 문 ${J}자 × ${R.j_slide.toLocaleString('ko-KR')}원`, J * R.j_slide]] : []), ...IN, ...(hand ? [[s.hand === 'bar' ? '황동 손잡이' : '푸시 래치', r(hand)]] : []), ...(s.rm ? [[`기존 장 철거 ${J}자 × ${w(R.j_remove)}원`, J * R.j_remove]] : []), ['배송·현장 설치', 0]];
  const net = lines.reduce((a, l) => a + l[1], 0), vat = Math.round(net * .1 / 1000) * 1000, count = L.reduce((a, x) => a + x.n, 0);
  const kg = L.reduce((a, x) => a + x.w * x.l * x.t * x.n / 1e9 * (MATS[x.mat]?.kg ?? 620), 0) + n('drawer') * 4.8 + L.filter(x => !x.t).reduce((a, x) => a + x.w * x.l * x.n / 1e6 * 12, 0);
  const sheets = Math.ceil(L.filter(x => x.t === T).reduce((a, x) => a + x.w * x.l * x.n, 0) * (1 + R.waste / 100) / (1220 * 2440));
  return { p, parts: L, count, sheets, lines, net, vat, total: net + vat, kg: Math.round(kg), days: 7 + Math.ceil(J / 4) + (s.mat === 'ink' ? 4 : 0), ja: J, unit };
}
// 바닥에 눕혀 조립한 뒤 세울 때 천장(2.3m)에 닿는지
const stands = s => Math.hypot(s.h, s.d) <= 2290;

export function checks(s, q = quote(s)) {
  const p = q.p, o = [];
  if (isJ(s)) {
    const lw = Math.round(Math.max(...s.cells[0].map((_, c) => leafW(s, p, c))));
    o.push({ lv: 'info', t: `${q.ja}자(${q.ja * 30}cm 기준)로 계산했어요. 실측 뒤 ±1자 안에서 달라질 수 있어요.` });
    const hid = s.slide ? hidden(s, p).filter(c => s.cells[0][c] === 'drawer') : [];
    if (hid.length) {
      const all = hidden(s, p), free = s.cells[0].map((k, c) => c).filter(c => !all.includes(c) && s.cells[0][c] !== 'drawer'), row = [...s.cells[0]], can = free.length >= hid.length;
      if (can) hid.forEach((c, i) => { [row[c], row[free[i]]] = [row[free[i]], row[c]]; });
      o.push({ lv: 'stop', t: `왼쪽에서 ${hid.map(c => c + 1).join(', ')}번째 칸은 슬라이딩 문에 늘 조금 가려서 속서랍이 안 열려요.`, ...(can ? { b: '서랍 칸 옮기기', f: { cells: [row] } } : { b: '여닫이문으로', f: { slide: false } }) });
    }
    o.push({ lv: 'info', t: s.slide ? `슬라이딩 문 ${slides(s)}짝이라 문 앞 공간이 거의 필요 없어요. 레일 때문에 앞으로 8cm 더 나와요.` : `문을 열려면 앞에 ${lw}mm 넘게 비워 두어야 해요.` });
    if (s.cells[0].includes('short')) o.push({ lv: 'info', t: `짧은 옷 2단은 봉마다 아래로 ${Math.round(hang2(p.rh).drop / 10)}cm가 비어요.` });
    if (s.d < 550) o.push({ lv: 'info', t: `깊이 ${s.d}mm는 옷걸이를 옆으로 걸기엔 얕아서, 옷봉 대신 앞쪽으로 당겨 거는 봉을 달아요. 추가 비용은 없어요.` });
    if (s.h >= 2300) o.push({ lv: 'info', t: '천장과의 틈은 같은 색 마감판(휠라)으로 막아 드려요.' });
    else o.push({ lv: 'info', t: `천장이 ${s.h}mm보다 높으면 남는 틈을 같은 색 마감판으로 막아요.` });
    return o;
  }
  if (s.base === 'wall' && s.h > 900) o.push({ lv: 'stop', t: `벽걸이는 높이 900mm까지만 만들어요. 지금은 ${s.h}mm예요.`, b: '바닥에 세우기', f: { base: 'plinth' } });
  else if (s.base === 'wall' && q.kg > 45) o.push({ lv: 'warn', t: `무게가 약 ${q.kg}kg이라 콘크리트 벽에만 걸 수 있어요.`, b: '바닥에 세우기', f: { base: 'plinth' } });
  if (p.cw > 680 && s.cells.flat().includes('open')) o.push({ lv: 'warn', t: `한 칸이 ${Math.round(p.cw)}mm로 넓어 책을 꽂으면 선반이 휠 수 있어요.`, b: '칸 하나 늘리기', f: { cols: s.cols + 1 } });
  if (!stands(s)) o.push({ lv: 'info', t: '천장이 2.3m인 집에서는 눕혀서 세울 수 없는 높이예요. 현장에서 조립하도록 잡았어요.' });
  if (p.split) o.push({ lv: 'info', t: '2.1m가 넘으면 엘리베이터에 싣기 어려워 두 덩이로 나눠 만들어요.' });
  if (s.h >= 1200 && s.base !== 'wall') o.push({ lv: 'info', t: '키가 커서 넘어지지 않게 벽 고정 철물을 함께 보내요.' });
  return o;
}
export const won = n => n.toLocaleString('ko-KR') + '원';
// 다리 두 개씩 서는 자리(왼쪽부터). 둘로 나눠 만드는 장은 각 장이 제 다리로 선다
export function legX(s, p = plan(s)) {
  const cut = p.split ? p.xs[p.at] - 2 * T : 0, mods = p.split ? [[0, cut + T], [cut + T, s.w]] : [[0, s.w]];
  return mods.flatMap(([a, b]) => b - a > 1400 ? [a + 90, (a + b) / 2, b - 90] : [a + 90, b - 90]);
}
