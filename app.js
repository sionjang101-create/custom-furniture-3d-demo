import { tidy, plan, quote, checks, bounds, canBe, won, MATS, BASES, HANDS, RATES, RATE_NAMES, LIM, INNER, JMATS, isJ, matInfo, lim, slides } from './price.js';
const $ = q => document.querySelector(q), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const ic = { open: '<path d="M2 2h38v28H2z"/>', door: '<path d="M2 2h38v28H2zM21 2v28M17 14v5M25 14v5"/>', drawer: '<path d="M2 2h38v28H2zM2 16h38M18 8h6M18 22h6"/>' };
const KIND = { open: '열린 칸', door: '문', drawer: '서랍' };
const icon = x => ic[isJ(s) && x === 'drawer' ? 'jdrawer' : x];
Object.assign(ic, { long: '<path d="M2 2h38v28H2zM2 7h38M6 10h30"/><path d="M12 10v17M20 10v15M28 10v18"/>', short: '<path d="M2 2h38v28H2zM2 6h38M6 8h30M6 18h30"/><path d="M13 8v8M23 8v7M13 18v9M27 18v8"/>', shelf: '<path d="M2 2h38v28H2zM2 8h38M2 14h38M2 20h38M2 26h38"/>', jdrawer: '<path d="M2 2h38v28H2zM2 6h38M6 9h30M2 18h38M2 24h38M18 21h6M18 27h6"/><path d="M14 9v7M24 9v6"/>' });
const KK = () => isJ(s) ? INNER : KIND, JC = { long: 'l', short: 's', shelf: 'f', drawer: 'x' };
const rows = (...a) => a.map(r => [...r].map(c => ({ o: 'open', d: 'door', w: 'drawer' })[c]));
const PRE = {
  closet: { n: '붙박이장', i: '<path d="M4 2h44v27H4zM15 2v27M26 2v27M37 2v27M12 13v5M18 13v5M34 13v5M40 13v5"/>', s: { type: 'closet', w: 2400, h: 2250, d: 600, cols: 4, rows: 1, mat: 'chalk', base: 'plinth', hand: 'cut', cells: [['long', 'short', 'drawer', 'long']] } },
  tv: { n: 'TV 아래', i: '<path d="M2 15h48v13H2zM18 15v13M34 15v13M12 12V3h28v9"/>', s: { w: 2000, h: 560, d: 400, cols: 4, rows: 1, mat: 'walnut', base: 'leg', hand: 'push', cells: rows('dood') } },
  book: { n: '책장', i: '<path d="M12 2h28v26H12zM12 11h28M12 19h28M21 2v26M31 2v26"/>', s: { w: 1800, h: 1300, d: 350, cols: 4, rows: 4, mat: 'oak', base: 'plinth', hand: 'cut', cells: rows('oodo', 'dooo', 'oood', 'wwww') } },
  hall: { n: '현관', i: '<path d="M17 2h18v26H17zM26 2v26M17 15h18"/>', s: { w: 1100, h: 2100, d: 350, cols: 3, rows: 5, mat: 'ink', base: 'plinth', hand: 'cut', cells: rows('ddd', 'ddd', 'ooo', 'ddd', 'ddd') } },
  wall: { n: '벽걸이', i: '<path d="M8 7h36v13H8zM20 7v13M32 7v13"/>', s: { w: 1500, h: 400, d: 300, cols: 3, rows: 1, mat: 'birch', base: 'wall', hand: 'cut', cells: rows('odo') } },
};
const DEF = { ...structuredClone(RATES) }, clone = o => JSON.parse(JSON.stringify(o));
let s = tidy(read() ?? clone(PRE.closet.s)), stage = null, sel = null, q, pre = read() ? '' : 'closet';

function read() { try { let h = location.hash.slice(1); if (!h) return null; const m0 = h.match(/^J(R?)(S?)-/), J = !!m0, RM = !!m0?.[1], SL = !!m0?.[2]; if (J) h = h.slice(m0[0].length); const [w, hh, d, c, r, m, b, n, k] = h.split('-'); const K = { o: 'open', d: 'door', w: 'drawer' }; if (!(J ? JMATS : MATS)[m] || !BASES[b] || !HANDS[n] || !k) return null; if (J) Object.assign(K, { l: 'long', s: 'short', f: 'shelf', x: 'drawer' }); const o = { ...(J ? { type: 'closet', rm: RM, slide: SL } : {}), w: +w, h: +hh, d: +d, cols: +c, rows: +r, mat: m, base: b, hand: n, cells: [] }; if (![o.w, o.h, o.d, o.cols, o.rows].every(Number.isFinite)) return null; for (let i = 0; i < o.rows && i < 20; i++) o.cells.push([...k.slice(i * o.cols, (i + 1) * o.cols)].map(x => K[x] ?? 'open')); return o; } catch { return null; } }
const link = () => (isJ(s) ? 'J' + (s.rm ? 'R' : '') + (s.slide ? 'S' : '') + '-' : '') + [s.w, s.h, s.d, s.cols, s.rows, s.mat, s.base, s.hand, s.cells.flat().map(k => (isJ(s) ? JC : { open: 'o', door: 'd', drawer: 'w' })[k]).join('')].join('-');

// 조작부
const SZ = { w: '가로', h: '높이', d: '깊이' };
for (const k in SZ) { const [a, b] = LIM[k], r = el(`<div class="sl"><label for="r${k}">${SZ[k]}</label><input type="range" id="r${k}" min="${a}" max="${b}" step="10"><span class="num"><input type="number" inputmode="numeric" id="n${k}" min="${a}" max="${b}" step="10" aria-label="${SZ[k]} 밀리미터"><i>mm</i></span></div>`); $('#sizes').append(r); r.querySelector('[type=range]').oninput = e => set({ [k]: +e.target.value }); r.querySelector('[type=number]').onchange = e => { const v = +e.target.value; const [a2, b2] = lim(s)[k]; if (v && (v < a2 || v > b2)) toast(`${SZ[k]}는 ${a2}mm부터 ${b2}mm까지 만들어요`); set({ [k]: v || s[k] }); }; }
for (const [k, n] of [['cols', '가로 칸'], ['rows', '세로 칸']]) { const r = el(`<div class="st"><span>${n}</span><div><button type="button" aria-label="${n} 줄이기">−</button><output id="o${k}"></output><button type="button" aria-label="${n} 늘리기">+</button></div></div>`); const [m, p] = r.querySelectorAll('button'); m.onclick = () => set({ [k]: s[k] - 1 }); p.onclick = () => set({ [k]: s[k] + 1 }); m.id = 'm' + k; p.id = 'p' + k; $('#steps').append(r); }
for (const k in PRE) { const b = el(`<button type="button" data-k="${k}"><svg viewBox="0 0 52 30" aria-hidden="true">${PRE[k].i}</svg>${PRE[k].n}</button>`); b.onclick = () => { pre = k; close(); s = tidy(clone(PRE[k].s)); if (stage) { stage.view(false); const o = $('#bOpen'); o.setAttribute('aria-pressed', false); o.textContent = '모두 열어 보기'; stage.went = false; } draw(); }; $('#presets').append(b); }
const SW = { chalk: '#d6d5cf', ink: '#2b2e31' };
const radios = (box, map, key, make) => { for (const k in map) { const b = make(k); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.k = k; b.onclick = () => set({ [key]: k }); $(box).append(b); } $(box).onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const K = Object.keys(map), n = K[(K.indexOf(s[key]) + d + K.length) % K.length]; set({ [key]: n }); $(`${box} [data-k=${n}]`).focus(); }; };
radios('#mats', MATS, 'mat', k => el(`<button aria-label="${MATS[k].name}" title="${MATS[k].name}" style="${SW[k] ? 'background:' + SW[k] : `background-image:url(tex/${k}_sw.jpg)`}"></button>`));
$('#rw').closest('fieldset').append(el('<ul class="chk2" id="chk2"></ul>'));
$('#hands').closest('fieldset').before(el(`<fieldset class="jx"><legend>문 방식</legend><div class="seg" id="doors" role="radiogroup"><button type="button" role="radio" data-k="0">여닫이</button><button type="button" role="radio" data-k="1">슬라이딩</button></div></fieldset>`)); for (const b of $('#doors').children) b.onclick = () => set({ slide: b.dataset.k === '1' });
$('#hands').closest('fieldset').after(el(`<fieldset class="jx"><legend>함께 맡기기</legend><label class="rm"><input type="checkbox" id="cRm"> 쓰던 붙박이장 철거 <small id="rmP"></small></label></fieldset>`)); $('#cRm').onchange = e => set({ rm: e.target.checked });
radios('#bases', BASES, 'base', k => el(`<button>${BASES[k].name}</button>`)); radios('#hands', HANDS, 'hand', k => el(`<button>${HANDS[k]}</button>`));

let hashT, buildT;
function set(o) { const before = s.cells.flat().length; pre = ''; s = tidy({ ...s, ...o }); if (sel && (s.cells.flat().length !== before)) close(); draw(); }
function draw() {
  q = quote(s); const b = bounds(s);
  const J = isJ(s), LM = lim(s); document.body.classList.toggle('jmode', J);
  for (const e of $('#mats').children) { const m = (J ? JMATS : MATS)[e.dataset.k]; e.hidden = !m; if (m) { e.setAttribute('aria-label', m.name); e.title = m.name; } }
  $('#mrows').closest('.st').style.display = J ? 'none' : ''; $('#hint').textContent = J ? (s.slide ? '칸을 누르면 그 앞 문이 밀리고, 안 구성을 바꿀 수 있어요' : '문짝 칸을 누르면 안 구성을 바꿀 수 있어요') : '칸을 누르면 문이나 서랍으로 바꿀 수 있어요'; $('#mcols').closest('.st').querySelector('span').textContent = J ? (s.slide ? '안 칸' : '문짝 칸') : '가로 칸'; $('#bases').closest('fieldset').style.display = J ? 'none' : ''; document.querySelectorAll('.jx').forEach(e => e.style.display = J ? '' : 'none'); for (const b of $('#doors').children) b.setAttribute('aria-checked', String(!!s.slide === (b.dataset.k === '1'))); $('#cRm').checked = !!s.rm; $('#rmP').textContent = `1자 ${won(RATES.j_remove)} (부가세 별도)`; document.querySelector('[data-all=col]').hidden = J; document.querySelector('[data-all=row]').textContent = J ? '모든 칸을 이렇게' : '이 줄 모두';
  for (const k in SZ) { const r = $('#r' + k), [a, z] = LM[k]; for (const e of [r, $('#n' + k)]) { e.min = a; e.max = z; } r.value = s[k]; r.style.setProperty('--v', (s[k] - a) / (z - a) * 100 + '%'); r.setAttribute('aria-valuetext', s[k] + ' 밀리미터'); $('#n' + k).value = s[k]; }
  for (const k of ['cols', 'rows']) { $('#o' + k).textContent = s[k]; $('#m' + k).disabled = s[k] <= b[k][0]; $('#p' + k).disabled = s[k] >= b[k][1]; }
  for (const [box, key] of [['#mats', 'mat'], ['#bases', 'base'], ['#hands', 'hand']]) for (const e of $(box).children) { const on = e.dataset.k === s[key]; e.setAttribute('aria-checked', on); e.tabIndex = on ? 0 : -1; }
  if (!pre) pre = Object.keys(PRE).find(k => JSON.stringify(tidy(clone(PRE[k].s)).cells) + PRE[k].s.w + PRE[k].s.h + PRE[k].s.mat === JSON.stringify(s.cells) + s.w + s.h + s.mat) ?? (isJ(s) ? 'closet' : ''); for (const e of $('#presets').children) e.setAttribute('aria-pressed', e.dataset.k === pre);
  $('#matn').innerHTML = `${matInfo(s).name}<span>${matInfo(s).note}</span>`;
  const dv = o => { const d = quote(tidy({ ...clone(s), ...o })).total - q.total, m = Math.round(Math.abs(d) / 10000); return d === 0 ? '지금' : m ? `${d < 0 ? '−' : '+'}${m}만` : '비슷'; };
  for (const e of $('#mats').children) if (!e.hidden) { let i = e.querySelector('i'); if (!i) e.append(i = el('<i></i>')); i.textContent = dv({ mat: e.dataset.k }); }
  for (const e of $('#hands').children) { let i = e.querySelector('i'); if (!i) e.append(i = el('<i></i>')); i.textContent = dv({ hand: e.dataset.k }); }
  for (const e of $('#doors').children) { let i = e.querySelector('i'); if (!i) e.append(i = el('<i></i>')); i.textContent = dv({ slide: e.dataset.k === '1' }); }
  $('#kg').style.display = J ? 'none' : '';
  const ids = s.cells.flatMap((a, r) => a.map((_, c) => r + ',' + c)); if ($('#grid').children.length !== ids.length || $('#grid').dataset.c != s.cols) { $('#grid').dataset.c = s.cols; $('#grid').replaceChildren(...ids.map(id => { const b = el('<button type="button"></button>'); b.onclick = () => { choose(id); $('#kinds button').focus(); }; b.onfocus = () => stage?.mark(id); return b; })); }
  [...$('#grid').children].forEach((b, i) => { const [r, c] = ids[i].split(',').map(Number); b.textContent = J ? `왼쪽에서 ${c + 1}번째 문짝 칸, ${INNER[s.cells[r][c]]}` : `왼쪽에서 ${c + 1}번째, 위에서 ${r + 1}번째 칸, ${KIND[s.cells[r][c]]}`; });
  money(); $('#lw').textContent = s.w + ' mm'; $('#lh').textContent = s.h + ' mm'; $('#ld').textContent = s.d + ' mm';
  clearTimeout(hashT); hashT = setTimeout(() => history.replaceState(null, '', '#' + link()), 300);
  if (!buildT) buildT = requestAnimationFrame(() => { buildT = 0; stage?.build(s, plan(s)); if (sel) stage?.mark(sel); });
}
let shown = 0, anim;
function money() {
  q = quote(s); const C = checks(s, q), stop = C.some(c => c.lv === 'stop');
  $('#chk2').replaceChildren(...C.filter(c => c.lv === 'info').map(c => el(`<li>${c.t}</li>`)));
  $('#chk').replaceChildren(...C.slice(0, 3).map(c => { const li = el(`<li class="${c.lv}"><span>${c.t}</span></li>`); if (c.b) { const b = el(`<button type="button">${c.b}</button>`); b.onclick = () => set(c.f); li.append(b); } return li; }));
  $('#bQuote').disabled = stop; $('#bQuote').textContent = stop ? '빨간 안내를 확인해 주세요' : '견적서 받기'; $('#days').textContent = `영업일 ${q.days}일`; $('#kg').textContent = `약 ${q.kg}kg`; $('#oT').textContent = won(q.total);
  cancelAnimationFrame(anim); const a = shown || q.total, t0 = performance.now(), go = t => { const k = Math.min(1, Math.max(0, (t - t0) / 260)), v = a + (q.total - a) * (1 - (1 - k) ** 3); $('#total').textContent = won(k < 1 ? Math.round(v / 1000) * 1000 : q.total); shown = v; if (k < 1) anim = requestAnimationFrame(go); }; go(t0);
}

// 칸 고르기
function choose(id) {
  if (!id) return close(); sel = id; const [r, c] = id.split(',').map(Number), p = plan(s), k = s.cells[r][c];
  stage.mark(id); stage.peek = id; $('#hint').classList.add('off'); $('#popT').textContent = isJ(s) ? `왼쪽에서 ${c + 1}번째 문짝 칸\n폭 ${Math.round(p.cw)} mm · 안을 고르세요` : `왼쪽에서 ${c + 1}번째, 위에서 ${r + 1}번째\n${Math.round(p.cw)} × ${Math.round(p.rh)} mm`;
  const gap = x => { if (x === k) return '지금'; const z = { ...s, cells: s.cells.map(a => [...a]) }; z.cells[r][c] = x; const d = quote(z).total - q.total, m = Math.round(Math.abs(d) / 10000); return m ? `${d < 0 ? '−' : '+'} 약 ${m}만원` : '거의 같음'; };
  let why = ''; $('#kinds').replaceChildren(...Object.keys(KK()).map(x => { const can = canBe(x, p), b = el(`<button type="button" aria-pressed="${x === k}"><svg viewBox="0 0 42 32" aria-hidden="true">${icon(x)}</svg>${KK()[x]}<small>${gap(x)}</small></button>`); if (can !== true) { b.disabled = true; why = can; } b.onclick = () => { s.cells[r][c] = x; pre = ''; draw(); choose(id); }; return b; }));
  $('#pop .why')?.remove(); if (why) $('#kinds').after(el(`<p class="why">${why}</p>`)); $('#pop').hidden = false; spot();
}
function close() { sel = null; $('#pop').hidden = true; if (stage) { stage.mark(null); stage.peek = null; } }
const phone = matchMedia('(max-width:900px)');
function spot() { if (!sel || !stage) return; if (phone.matches) { $('#pop').style.transform = ''; return; } const [x, y, hw] = stage.at(sel), R = stage.edge(), w = 252, h = $('#pop').offsetHeight, W = stage.w, H = stage.h, g = hw + 14; let px = R[1] + 18; if (px + w > W - 12) px = R[1] < W - w - 8 ? W - w - 12 : R[0] - w - 60 > 10 ? R[0] - w - 60 : x + g + w > W - 12 ? x - w - g : x + g; $('#pop').style.transform = `translate(${Math.round(Math.max(10, Math.min(W - w - 10, px)))}px,${Math.round(Math.max(54, Math.min(H - h - 12, y - h / 2)))}px)`; }
for (const b of document.querySelectorAll('[data-all]')) b.onclick = () => { const [r, c] = sel.split(',').map(Number), k = s.cells[r][c]; s.cells = s.cells.map((a, i) => a.map((v, j) => (b.dataset.all === 'row' ? i === r : j === c) ? k : v)); pre = ''; draw(); };
addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); $('#popX').onclick = close;

// 도구
const tog = (id, f) => { const b = $(id); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); f(on, b); }; };
tog('#bOpen', (on, b) => { stage?.view(on); b.textContent = on ? '모두 닫기' : '모두 열어 보기'; });
tog('#bDim', on => { stage.showDim = on; stage.dim.visible = on; stage.paint = true; $('.labels').hidden = !on; $('.labels').style.display = on ? '' : 'none'; });
tog('#bProp', on => { stage.props = on; stage.build(s, plan(s)); });
$('#bLink').onclick = async () => { history.replaceState(null, '', '#' + link()); try { await navigator.clipboard.writeText(location.href); toast('링크를 복사했어요. 열면 이 모습 그대로 나와요'); } catch { toast('주소창의 주소를 복사해 주세요'); } };
let tt; function toast(m) { $('#toast').textContent = m; $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), 2600); }

// 견적서
let spec = [], req = null;
const cut = P => P.map(p => `<tr><td>${p.name}</td><td>${matName(p.mat)}</td><td>${p.t}</td><td>${p.w}</td><td>${p.l}</td><td>${p.n}</td><td>${p.e}</td></tr>`).join(''), num = v => +String(v).replace(/[^0-9]/g, '') || 0, comma = n => n.toLocaleString('ko-KR');
$('#qAsk').onclick = () => {
  $('#cB').textContent = `약 ${q.sheets}장`; req = { total: q.total, parts: q.parts, name: `${s.w}x${s.h}x${s.d}` };
  $('#cN').textContent = [$('#aN').value.trim() || '이름 없음', $('#aT').value.trim()].filter(Boolean).join(' · '); $('#cR').textContent = $('#aR').value; $('#cS').textContent = [spec[0][1], spec[1][1], spec[3][1], spec[5][1]].join(', ');
  if ($('#qimg').src) $('#cI').src = $('#qimg').src; $('#cI').hidden = !$('#qimg').src; $('#cP').value = comma(q.total); diff(); $('#qcut tbody').innerHTML = cut(q.parts); $('#none').hidden = true; $('#card').hidden = false; $('#cSend').textContent = '확정 견적 보내기'; $('#cSend').disabled = false;
  $('#ask').hidden = $('#qAsk').hidden = true; $('#done').hidden = false; $('#badge').hidden = false; $('#done').scrollIntoView({ block: 'center' });
};
const diff = () => { const d = num($('#cP').value) - req.total; $('#cD').textContent = d ? `자동 계산 ${won(req.total)}에서 ${comma(Math.abs(d))}원 ${d > 0 ? '올렸어요' : '깎았어요'}` : '자동으로 계산한 금액이에요. 고쳐서 보낼 수 있어요'; };
$('#cP').oninput = e => { const n = num(e.target.value); e.target.value = n ? comma(n) : ''; diff(); };
$('#cSend').onclick = e => { e.target.textContent = '보냈어요 (견본이라 실제 발송은 안 해요)'; e.target.disabled = true; };
$('#bSee').onclick = () => { $('#dq').close(); owner(); };
const matName = k => k === 'back' ? '같은 마감 합판' : k === 'box' ? '자작 합판' : ((isJ(s) ? JMATS : MATS)[k] ?? MATS[k]).name;
$('#bQuote').onclick = () => {
  close(); const d = new Date(), z = n => String(n).padStart(2, '0'), no = `${d.getFullYear() % 100}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`, until = new Date(+d + 14 * 864e5), k = s.cells.flat(), n = x => k.filter(v => v === x).length;
  $('#qno').textContent = `${no} · ${until.getMonth() + 1}월 ${until.getDate()}일까지 이 가격이에요`;
  const fig = $('#qimg').closest('figure'); fig.hidden = !stage || stage.dead; fig.classList.add('wait'); $('#qimg').removeAttribute('src'); if (!fig.hidden) { stage.build(s, plan(s)); stage.still().then(u => { if (u) $('#qimg').src = u; else fig.hidden = true; fig.classList.remove('wait'); }); }
  const sp = isJ(s) ? [['크기', `${s.w} × ${s.h} × ${s.d}mm · ${q.ja}자`], ['마감', JMATS[s.mat].name], ['문', s.slide ? `슬라이딩 ${slides(s)}짝 · 안 칸 ${s.cols}개` : `여닫이 ${s.cols * q.p.leaves}짝 · ${s.cols}칸`], ['칸 안 구성', Object.keys(INNER).filter(n).map(x => `${INNER[x]} ${n(x)}`).join(' · ')], ['손잡이', HANDS[s.hand]], ['설치까지', `영업일 ${q.days}일 · 현장 설치 포함`]] : [['크기', `${s.w} × ${s.h} × ${s.d}mm`], ['나무와 색', MATS[s.mat].name], ['칸', `가로 ${s.cols} · 세로 ${s.rows}`], ['구성', [n('open') && `열린 칸 ${n('open')}`, n('door') && `문 ${n('door')}`, n('drawer') && `서랍 ${n('drawer')}`].filter(Boolean).join(' · ')], ['받침·손잡이', `${BASES[s.base].name} · ${HANDS[s.hand]}`], ['제작 기간', `영업일 ${q.days}일 · 약 ${q.kg}kg`]];
  $('#qspec').innerHTML = sp.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#qT').textContent = won(q.total); $('#qline tbody').innerHTML = q.lines.map(l => `<tr><td>${l[0]}</td><td>${l[1] ? won(l[1]) : '자당 단가에 포함'}</td></tr>`).join(''); $('#qline tfoot').innerHTML = `<tr><td>부가세</td><td>${won(q.vat)}</td></tr><tr><td>합계</td><td>${won(q.total)}</td></tr>`;
  $('#qnote').innerHTML = checks(s, q).map(c => `<li>${c.t}</li>`).join('') + (isJ(s) ? `<li class="inc"><b>이 금액에 들어 있어요</b> 실측 방문, 배송, 현장 설치, 수평 맞춤과 벽 고정, 천장 틈 마감판, 설치 뒤 청소${s.rm ? ', 쓰던 장 철거(위 금액 줄에 넣었어요)' : ''}</li><li class="inc"><b>따로 들어요</b> ${s.rm ? '' : `쓰던 장 철거 1자 ${won(RATES.j_remove)}(부가세 별도, 고르면 견적에 들어가요), `}엘리베이터가 없을 때 계단 운반은 상담 때 층수를 듣고 알려 드려요.</li>` : ''); $('#ask').hidden = $('#qAsk').hidden = false; $('#done').hidden = true; spec = sp;
  $('#dq').showModal(); $('#dq').scrollTop = 0;
};
$('#qPrint').onclick = () => print();
$('#qCsv').onclick = () => { const t = '\ufeff' + ['부재,재질,두께,폭,길이(결 방향),수량,마감할 변', ...(req?.parts ?? q.parts).map(p => [p.name, matName(p.mat), p.t, p.w, p.l, p.n, p.e].join(','))].join('\r\n'), a = el('<a></a>'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = `재단표_${req?.name ?? ''}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
for (const d of document.querySelectorAll('dialog')) { d.onclick = e => { if (e.target === d) d.close(); }; d.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close()); }
// 단가표
const rates = () => $('#rates').replaceChildren(...Object.keys(RATE_NAMES).map(k => { const l = el(`<label>${RATE_NAMES[k]}<input inputmode="numeric" value="${comma(RATES[k])}" autocomplete="off"></label>`); l.querySelector('input').oninput = e => { const n = num(e.target.value); RATES[k] = n; e.target.value = comma(n); money(); if (sel) choose(sel); }; return l; }));
function owner() { close(); rates(); $('#badge').hidden = true; $('#do').showModal(); $('#do').scrollTop = 0; } $('#bOwner').onclick = owner; $('#oReset').onclick = () => { Object.assign(RATES, DEF); rates(); money(); };

draw();
addEventListener('hashchange', () => { const n = read(); if (n) { s = tidy(n); pre = ''; close(); draw(); } });
try {
  const { Stage } = await import('./scene.js');
  const off = () => $('#load').classList.add('off'); setTimeout(off, 9000);
  stage = window.__stage = new Stage($('#stage'), { pick: choose, ready: () => setTimeout(off, 250) });
  stage.build(s, plan(s));
  const L = { w: $('#lw'), h: $('#lh'), d: $('#ld') };
  const lab = () => { requestAnimationFrame(lab); if (!stage.lab || stage.dead) return; for (const k in L) { const [x, y] = stage.px(stage.lab[k]), e = L[k]; const bw = e.offsetWidth, X = Math.max(6, Math.min(stage.w - bw - 6, k === 'd' ? x + 16 : k === 'h' ? x - bw - 5 : x - bw / 2)); e.style.transform = `translate(${X.toFixed(1)}px,${y.toFixed(1)}px) translateY(-50%)`; } if (sel) spot(); }; lab();
} catch (e) { console.error(e); $('#stage').classList.add('lost'); }
