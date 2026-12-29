// Draws you next to a pro. The pro figure is the average movement from the study,
// resized to your legs, back and arms, and standing on the same spot as you.
import { MODEL } from './promodel.js';
import { rangeOf } from './reference.js';
import { CLUB_MOVE } from './clubmodel.js';
import { withClub, clubAngle, holdAt, HEAD, GRIP } from './club.js';

const BONES = [[11,12],[23,24],[11,23],[12,24],[11,13],[13,15],[12,14],[14,16],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
const YOU = '#ff3b30', PRO = '#19c26b', CLUB = '#5ac8fa', DOWN = '#ffa726';
const mid = (p, a, b) => ({ x: (p[a].x + p[b].x) / 2, y: (p[a].y + p[b].y) / 2 });
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const swap = i => i < 7 ? i : i === 7 ? 8 : i === 8 ? 7 : i % 2 ? i + 1 : i - 1;

// stage: 0 setup, 1 top, 2 impact, 3 finish, and anything in between
export function stageOf(marks, i) {
  const m = [marks.address, marks.top, marks.impact, marks.finish];
  if (i <= m[0]) return 0;
  for (let k = 0; k < 3; k++) if (i <= m[k + 1]) return k + (i - m[k]) / Math.max(1, m[k + 1] - m[k]);
  return 3;
}
function raw(view, club, stage, hand) {
  const list = MODEL[view][club], f = Math.max(0, Math.min(3, stage)) * MODEL.steps, a = Math.floor(f), b = Math.min(list.length - 1, a + 1), k = f - a, out = [];
  MODEL.pts.forEach((id, j) => {
    const x = list[a][j][0] * (1 - k) + list[b][j][0] * k, y = list[a][j][1] * (1 - k) + list[b][j][1] * k;
    out[hand === 'left' ? swap(id) : id] = { x: hand === 'left' ? -x : x, y };
  });
  return out;
}
export function proPose(s, stage) {
  const p = proBody(s, stage), move = CLUB_MOVE[s.view]?.[s.club || 'iron']; if (!move) return p;
  const f = Math.max(0, Math.min(3, stage)) * MODEL.steps, a = Math.floor(f), b = Math.min(move.a.length - 1, a + 1), deg = move.a[a] + (move.a[b] - move.a[a]) * (f - a);
  return withClub(p, [s.hand === 'left' ? 180 - deg : deg, move.len, 0], size(s.setup));
}
// Halfway back and halfway down are where the front arm is level. The pros get there at their own moment, so match on that.
function proStage(s, at, stage) {
  if (at === 'through') { // just after the hit: the pro's front hand is as high as yours
    const mine = stageOf(s.marks, s.marks[at]) - 2, lead = s.hand === 'left' ? 1 : 0, T = size(s.setup); let pro = .3; for (let u = .02; u < .98; u += .02) { const p = proBody(s, 2 + u); if (p[15 + lead].y <= p[11 + lead].y + .35 * T) { pro = u; break; } }
    const u = stage - 2; return u <= 0 ? stage : 2 + (u <= mine ? u / (mine || 1) * pro : pro + (u - mine) / (1 - mine || 1) * (1 - pro));
  }
  if (at !== 'halfBack' && at !== 'halfDown') return stage;
  const k = at === 'halfBack' ? 0 : 1, mine = stageOf(s.marks, s.marks[at]) - k, lead = s.hand === 'left' ? 1 : 0;
  let pro = .6, off = 1e9; for (let u = k ? .02 : .3; u <= .98; u += .02) { const p = proBody(s, k + u), d = Math.abs(p[15 + lead].y - p[11 + lead].y); if (d < off) { off = d; pro = u; } }
  const u = stage - k; return k + (u <= mine ? u / (mine || 1) * pro : pro + (u - mine) / (1 - mine || 1) * (1 - pro));
}
function proBody(s, stage) {
  const A = s.setup, P0 = raw(s.view, s.club || 'iron', 0, s.hand), P = raw(s.view, s.club || 'iron', stage, s.hand);
  const len = (p, a, b, c, d) => far(mid(p, a, b), mid(p, c, d)), lim = (v, m) => Math.max(m * 0.8, Math.min(m * 1.25, v));
  const back = len(A, 11, 12, 23, 24) / len(P0, 11, 12, 23, 24);
  const leg = lim(len(A, 23, 24, 27, 28) / len(P0, 23, 24, 27, 28), back), arm = lim(len(A, 11, 12, 15, 16) / len(P0, 11, 12, 15, 16), back);
  const foot = mid(A, 27, 28), hip = mid(P, 23, 24), sh = mid(P, 11, 12);
  const hipAt = { x: foot.x + hip.x * leg, y: foot.y + hip.y * leg }, shAt = { x: hipAt.x + (sh.x - hip.x) * back, y: hipAt.y + (sh.y - hip.y) * back };
  return P.map((p, i) => i >= 25 ? { x: foot.x + p.x * leg, y: foot.y + p.y * leg }
    : i >= 23 ? { x: hipAt.x + (p.x - hip.x) * back, y: hipAt.y + (p.y - hip.y) * back }
    : i >= 13 ? { x: shAt.x + (p.x - sh.x) * arm, y: shAt.y + (p.y - sh.y) * arm }
    : { x: shAt.x + (p.x - sh.x) * back, y: shAt.y + (p.y - sh.y) * back });
}

// Your body points at frame i, as if the phone never moved.
const grip = (p, i) => p[i + 2] && p[i + 4] ? mid(p, i + 2, i + 4) : p[i]; // the middle of the hand; i is the wrist
export function yourPose(s, f) {
  if (!f?.lm) return null;
  const [a, b, c, d] = f.cam || [1, 0, 0, 0], n = a * a + b * b;
  return withClub(f.lm.map(p => { const x = p.x * s.w - c, y = p.y * s.h - d; return { x: (a * x + b * y) / n, y: (a * y - b * x) / n }; }), f.club, size(s.setup));
}
function photo(ctx, s, f, img) { // the picture, shifted to cancel camera movement
  ctx.save();
  if (f.cam) { const [a, b, c, d] = f.cam, n = a * a + b * b; ctx.transform(a / n, -b / n, b / n, a / n, -(a * c + b * d) / n, -(a * d - b * c) / n); }
  ctx.drawImage(img, 0, 0, s.w, s.h);
  ctx.restore();
}
const headAt = p => mid(p, 7, 8), size = p => far(mid(p, 11, 12), mid(p, 23, 24));

// The spot on each part that the arrow starts from and points to.
function anchor(p, part, hand) {
  const lead = hand === 'left' ? 1 : 0;
  return { spine: mid(p, 11, 12), head: headAt(p), hips: mid(p, 23, 24), shoulders: mid(p, 11, 12), arms: mid(p, 15, 16), leadArm: p[13 + lead], legs: mid(p, 25, 26), trailLeg: p[26 - lead], leadLeg: p[25 + lead], feet: mid(p, 27, 28), club: p[HEAD] && { x: p[GRIP].x + (p[HEAD].x - p[GRIP].x) * .7, y: p[GRIP].y + (p[HEAD].y - p[GRIP].y) * .7 } }[part];
}
function arrow(ctx, a, b, T) { // "move this way"
  const len = far(a, b); if (len < T * .04) return;
  const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, reach = Math.max(len, T * .32), e = { x: a.x + ux * reach, y: a.y + uy * reach }, k = T * .13;
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [c, w] of [['rgba(0,0,0,.75)', T * .1], ['#ffd60a', T * .05]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(e.x, e.y);
    ctx.moveTo(e.x - ux * k - uy * k * .8, e.y - uy * k + ux * k * .8); ctx.lineTo(e.x, e.y); ctx.lineTo(e.x - ux * k + uy * k * .8, e.y - uy * k - ux * k * .8); ctx.stroke();
  }
  ctx.restore();
}
function stick(ctx, p, color, T, w = .035) { // the club
  if (!p[HEAD]) return; const g = p[GRIP], h = p[HEAD];
  ctx.save(); ctx.lineCap = 'round';
  for (const [c, k] of [['rgba(0,0,0,.55)', w + .035], [color, w]]) { ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = T * k; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(h.x, h.y); ctx.stroke(); ctx.beginPath(); ctx.arc(h.x, h.y, T * (.035 + k * .7), 0, 7); ctx.fill(); }
  ctx.restore();
}
// Where the club head was in each picture. A club cannot get shorter in a split second, so a sudden short reading
// (the end was blurred or outside the picture) gets the length seen just before or after.
export function clubHeads(s, frames) {
  const p = frames.map(f => yourPose(s, f)), long = p.map(q => q?.[HEAD] ? far(q[GRIP], q[HEAD]) : 0), most = long.map((l, i) => l && Math.max(...long.slice(Math.max(0, i - 4), i + 5)));
  const even = most.map((l, i) => { const by = most.slice(Math.max(0, i - 3), i + 4).filter(Boolean); return l && by.reduce((a, b) => a + b, 0) / by.length; });
  return p.map((q, i) => { if (!long[i]) return undefined; const g = q[GRIP], h = q[HEAD], k = even[i] / long[i]; return { x: g.x + (h.x - g.x) * k, y: g.y + (h.y - g.y) * k }; });
}
// Where the club head has been so far: blue going back, orange coming down. Gaps are moments it was not seen.
function trail(ctx, s, raw, upto, T) {
  // While the club moves slowly its position trembles a little, so even that out. Fast parts stay exactly as seen.
  const near = (i, j) => raw[i] && raw[j] && far(raw[i], raw[j]) < T * .4, heads = raw.map((p, i) => { const by = [i - 2, i - 1, i, i + 1, i + 2].filter(j => near(i, j)), n = by.length; return p && n > 2 ? { x: by.reduce((v, j) => v + raw[j].x, 0) / n, y: by.reduce((v, j) => v + raw[j].y, 0) / n } : p; });
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, dark] of [[.075, true], [.04, false]]) for (let i = s.marks.address + 1; i <= upto; i++) {
    const a = heads[i - 1], b = heads[i]; if (!a || !b) continue;
    ctx.strokeStyle = dark ? 'rgba(0,0,0,.45)' : i <= s.marks.top ? CLUB : DOWN; ctx.lineWidth = T * w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.restore();
}
function bones(ctx, p, color, T, width = .025) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = T * width; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [a, b] of BONES) { ctx.moveTo(p[a].x, p[a].y); ctx.lineTo(p[b].x, p[b].y); }
  for (const i of [15, 16]) { const g = grip(p, i); ctx.moveTo(p[i].x, p[i].y); ctx.lineTo(g.x, g.y); }
  ctx.stroke(); ctx.restore();
}
function figure(ctx, p, T, hand) { // the solid pro body
  const limb = (list, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = T * w; ctx.beginPath(); list.forEach((i, k) => k ? ctx.lineTo(p[i].x, p[i].y) : ctx.moveTo(p[i].x, p[i].y)); ctx.stroke(); };
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  const lead = hand === 'left' ? 1 : 0, near = 1 - lead;
  limb([23 + lead, 25 + lead, 27 + lead, 31 + lead], .2, '#5f8a78');
  limb([11 + lead, 13 + lead, 15 + lead], .13, '#86b39f');
  limb([23 + near, 25 + near, 27 + near, 31 + near], .2, '#74a08d');
  ctx.fillStyle = ctx.strokeStyle = '#b4dcca'; ctx.lineWidth = T * .2;
  ctx.beginPath(); [11, 12, 24, 23].forEach((i, k) => k ? ctx.lineTo(p[i].x, p[i].y) : ctx.moveTo(p[i].x, p[i].y)); ctx.closePath(); ctx.fill(); ctx.stroke();
  const h = headAt(p), n = mid(p, 11, 12);
  ctx.lineWidth = T * .15; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(h.x, h.y); ctx.stroke();
  ctx.fillStyle = '#e2f5ec'; ctx.beginPath(); ctx.ellipse(h.x, h.y - T * .03, T * .19, T * .24, 0, 0, 7); ctx.fill();
  limb([11 + near, 13 + near, 15 + near], .13, '#e2f5ec');
  stick(ctx, p, '#fff', T);
  ctx.restore();
}
function area(poses, T, s) { // the part of the picture that matters
  const pts = poses.flat().filter(Boolean), xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  let x = Math.min(...xs) - T * .5, y = Math.min(...ys) - T * .5, w = Math.max(...xs) + T * .5 - x, h = Math.max(...ys) + T * .3 - y;
  const want = 0.62; // width : height of one panel
  if (w / h < want) { x -= (h * want - w) / 2; w = h * want; } else { const nh = w / want; y -= (nh - h) / 2; h = nh; }
  return { x, y, w, h };
}
export function frameArea(s, frames) {
  const poses = [];
  for (let i = s.marks.address; i <= s.marks.finish; i += 3) { const p = yourPose(s, frames[i]); if (p) poses.push(p.slice(11, 33)); }
  for (let k = 0; k <= 3; k += .25) poses.push(proPose(s, k).slice(7, 33));
  return area(poses, size(s.setup), s);
}
const PANEL = 420, GAP = 8;
function panels(cv, box, left, right) { // without a right side, the left one gets the whole width at the same zoom
  const H = Math.round(PANEL * box.h / box.w), ctx = cv.getContext('2d'), k = PANEL / box.w, W = right ? PANEL : PANEL * 2 + GAP;
  if (!right) box = { ...box, x: box.x - (W - PANEL) / 2 / k, w: W / k };
  if (cv.width !== PANEL * 2 + GAP || cv.height !== H) { cv.width = PANEL * 2 + GAP; cv.height = H; }
  ctx.clearRect(0, 0, cv.width, H);
  [left, right].filter(Boolean).forEach((fn, i) => {
    const dx = i * (PANEL + GAP);
    ctx.save(); ctx.beginPath(); ctx.rect(dx, 0, W, H); ctx.clip(); ctx.translate(dx, 0); ctx.scale(k, k); ctx.translate(-box.x, -box.y);
    ctx.fillStyle = '#000'; ctx.fillRect(box.x, box.y, box.w, box.h); fn(ctx); ctx.restore();
  });
  return ctx;
}
function ground(ctx, s, box, T) {
  const y = Math.max(s.setup[29].y, s.setup[30].y, s.setup[31].y, s.setup[32].y) + T * .08;
  ctx.strokeStyle = '#3b4570'; ctx.lineWidth = T * .02; ctx.beginPath(); ctx.moveTo(box.x, y); ctx.lineTo(box.x + box.w, y); ctx.stroke();
}
const KIND = { no: YOU, later: '#ffb020', yes: PRO, look: '#4fb4ff' }; // parts: [{ part, kind }], the last one is drawn on top
// The whole-swing player: you on the left, the pro on the right, same size and same spot.
export function drawPair(cv, s, f, img, stage, box, { ghost = true, parts = [], heads = null, i = 0, solo = false } = {}) {
  const T = size(s.setup), pro = proPose(s, stage), you = yourPose(s, f);
  panels(cv, box, ctx => {
    if (img) photo(ctx, s, f, img);
    if (heads) trail(ctx, s, heads, i, T);
    if (you) { bones(ctx, you, 'rgba(0,0,0,.5)', T, .06); bones(ctx, you, '#fff', T, .035); stick(ctx, you, '#fff', T); }
    if (ghost) { bones(ctx, pro, 'rgba(0,0,0,.5)', T, .06); bones(ctx, pro, PRO, T, .035); const h = headAt(pro); ctx.strokeStyle = PRO; ctx.lineWidth = T * .035; ctx.beginPath(); ctx.arc(h.x, h.y, T * .22, 0, 7); ctx.stroke(); }
    if (you) for (const { part, kind } of parts) if (part !== 'club' || you[HEAD]) strokePart(ctx, you, part, s.hand, KIND[kind], T, .085);
  }, solo ? null : ctx => { ground(ctx, s, box, T); figure(ctx, pro, T, s.hand); for (const { part, kind } of parts) if (kind !== 'yes' && (part !== 'club' || pro[HEAD])) strokePart(ctx, pro, part, s.hand, PRO, T, .085); });
}

/* ---------- one mistake, pinpointed ---------- */
const SIDEWAYS = ['hipSway', 'hipShift', 'hipsToBall', 'headAhead', 'finishWeight', 'armHang'], UPDOWN = ['headUpS', 'headUpF', 'handsTopS', 'handsTopF'];
const FROM_SETUP = ['hipSway', 'hipShift', 'hipsToBall', 'headAhead', 'headUpS', 'headUpF', 'headSide', 'headFront', 'spineTop', 'spineImpact'];
const plus = (p, d) => p.map(q => ({ x: q.x + d.x, y: q.y + d.y })), minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });

// The pro pose moved onto your body, so the only difference left is the one being judged.
function target(s, id, part, you, pro, pro0) {
  const h = s.hand;
  if (part === 'spine') {
    const hip = mid(you, 23, 24), vec = p => minus(mid(p, 11, 12), mid(p, 23, 24));
    const v = FROM_SETUP.includes(id) ? (() => { const a = vec(s.setup), b = vec(pro), c = vec(pro0); return { x: a.x + b.x - c.x, y: a.y + b.y - c.y }; })() : vec(pro);
    const out = you.slice(); out[23] = out[24] = hip; out[11] = out[12] = { x: hip.x + v.x, y: hip.y + v.y }; return out;
  }
  if (FROM_SETUP.includes(id)) {
    const at = anchor(s.setup, part, h), move = minus(anchor(pro, part, h), anchor(pro0, part, h)), now = anchor(you, part, h);
    const to = { x: UPDOWN.includes(id) ? now.x : at.x + move.x, y: SIDEWAYS.includes(id) ? now.y : at.y + move.y };
    return plus(you, minus(to, now));
  }
  if (part === 'arms' || part === 'leadArm') return plus(pro, minus(mid(you, 11, 12), mid(pro, 11, 12)));
  if (part === 'trailLeg') { const a = h === 'left' ? 27 : 28; return plus(pro, minus(you[a], pro[a])); }
  if (id === 'finishWeight') return plus(you, { x: mid(pro, 23, 24).x - mid(you, 23, 24).x, y: 0 });
  return pro;
}
// A plain white line to judge against. The same line is drawn for you and for the pro.
export const LINE_SHORT = { hipSway: 'Start', hipShift: 'Start', hipsToBall: 'Start', headUpS: 'Start', headUpF: 'Start', headAhead: 'Start', headSide: 'Start', headFront: 'Start', spineTop: 'Start', spineImpact: 'Start', handsTopS: 'Shoulders', handsTopF: 'Shoulders', stance: 'Shoulder width', clubTop: 'Level', clubPlane: 'Start', tiltTop: 'Straight up' };
export const LINE_NAME = { hipSway: 'where the hips started', hipShift: 'where the hips started', hipsToBall: 'where the hips started', finishWeight: 'the front foot',
  handsTopS: 'shoulder height', handsTopF: 'shoulder height', headUpS: 'head height at setup', headUpF: 'head height at setup', headAhead: 'where the head started',
  headSide: 'where the head started', headFront: 'where the head started', spineTop: 'the back angle at setup', spineImpact: 'the back angle at setup', setupSpine: 'straight up', tiltTop: 'straight up', armHang: 'straight down from the shoulders', stance: 'shoulder width',
  clubTop: 'level with the ground', clubSet: 'straight on from your front arm', clubLag: 'straight on from your front arm', clubPlane: 'the angle of your club at setup' };
function refLine(ctx, id, p, p0, hand, T, plane = 0) {
  const lead = hand === 'left' ? 28 : 27, L = [], long = T * 1.1;
  const up = (x, y, a = long, b = long) => L.push([{ x, y: y - a }, { x, y: y + b }]), flat = (x, y) => L.push([{ x: x - T * 1.3, y }, { x: x + T * 1.3, y }]);
  const hip = mid(p, 23, 24), hip0 = mid(p0, 23, 24), sh = mid(p, 11, 12), h0 = headAt(p0);
  if (['hipSway', 'hipShift', 'hipsToBall'].includes(id)) up(hip0.x, hip.y);
  else if (id === 'finishWeight') up(p0[lead].x, hip.y, T * 1.2, Math.max(0, p0[lead].y - hip.y));
  else if (id.startsWith('handsTop')) flat(sh.x, sh.y);
  else if (id.startsWith('headUp')) flat(h0.x, h0.y);
  else if (id === 'headAhead') up(h0.x, h0.y, T * .7, T * 1.1);
  else if (id === 'headSide' || id === 'headFront') L.ring = [h0, T * .27];
  else if (id === 'spineTop' || id === 'spineImpact') { const v = minus(mid(p0, 11, 12), hip0); L.push([hip, { x: hip.x + v.x * 1.35, y: hip.y + v.y * 1.35 }]); }
  else if (id === 'clubTop') flat(holdAt(p).x, holdAt(p).y);
  else if (id === 'clubSet' || id === 'clubLag') { const a = p[hand === 'left' ? 12 : 11], b = p[hand === 'left' ? 16 : 15], d = far(a, b) || 1; L.push([b, { x: b.x + (b.x - a.x) / d * T * 1.6, y: b.y + (b.y - a.y) / d * T * 1.6 }]); }
  else if (id === 'clubPlane') { const g = holdAt(p), a = plane * Math.PI / 180, x = Math.cos(a) * T * 1.9, y = Math.sin(a) * T * 1.9; L.push([{ x: g.x - x, y: g.y - y }, { x: g.x + x, y: g.y + y }]); }
  else if (id === 'setupSpine' || id === 'tiltTop') up(hip.x, hip.y, T * 1.2, 0);
  else if (id === 'armHang') up(sh.x, sh.y, 0, T * 1.5);
  else if (id === 'stance') for (const i of [11, 12]) up(p[i].x, p[i].y, 0, p[27].y - p[i].y + T * .2);
  ctx.save(); ctx.lineCap = 'butt';
  for (const [c, w] of [['rgba(0,0,0,.55)', .055], ['#fff', .025]]) {
    ctx.strokeStyle = c; ctx.lineWidth = T * w; ctx.setLineDash([T * .09, T * .05]); ctx.beginPath();
    for (const [a, b] of L) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    if (L.ring) { ctx.moveTo(L.ring[0].x + L.ring[1], L.ring[0].y); ctx.arc(L.ring[0].x, L.ring[0].y, L.ring[1], 0, 7); }
    ctx.stroke();
  }
  ctx.restore(); return L.ring ? { x: L.ring[0].x, y: L.ring[0].y - L.ring[1] } : L[0]?.reduce((a, b) => Math.abs(a.y - b.y) < 1 ? a.x < b.x ? a : b : (a.y > b.y) === !(id.startsWith('spine') || id === 'tiltTop') ? a : b); // where the line gets its name: away from the face
}
// Fills the gap between where you are and the white line, so the size of the mistake is obvious.
function gap(ctx, id, p, p0, hand, T) {
  const hip = mid(p, 23, 24), h = headAt(p), h0 = headAt(p0), foot = p0[hand === 'left' ? 28 : 27], sh = mid(p, 11, 12), wr = mid(p, 15, 16);
  let a, b;
  if (['hipSway', 'hipsToBall', 'finishWeight'].includes(id)) { const x = id === 'finishWeight' ? foot.x : mid(p0, 23, 24).x; a = { x: hip.x, y: hip.y - T * .75 }; b = { x, y: hip.y + T * .75 }; }
  else if (id.startsWith('headUp')) { a = { x: h.x - T * .8, y: h.y }; b = { x: h.x + T * .8, y: h0.y }; }
  else if (id === 'headAhead') { a = { x: h.x, y: h0.y - T * .5 }; b = { x: h0.x, y: h0.y + T * .7 }; }
  else if (id.startsWith('handsTop') && wr.y > sh.y) { a = { x: wr.x - T * .5, y: wr.y }; b = { x: wr.x + T * .5, y: sh.y }; }
  else return;
  ctx.save(); ctx.fillStyle = 'rgba(255,59,48,.38)'; ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  ctx.strokeStyle = YOU; ctx.lineWidth = T * .035; ctx.beginPath(); ctx.moveTo(a.x, a.y);
  if (id.startsWith('headUp') || id.startsWith('handsTop')) ctx.lineTo(b.x, a.y); else ctx.lineTo(a.x, b.y);
  ctx.stroke(); ctx.restore();
}

/* ---------- your own body, corrected ---------- */
// Your pose at the mistake, with only that one thing put right.
export function corrected(s, id, part, you, pro, pro0, stage = 9) {
  const lead = s.hand === 'left' ? 1 : 0;
  if (part === 'club') return clubFixed(s, id, you, pro, stage);
  const t = target(s, id, part, you, pro, pro0), out = you.slice();
  const shift = (from, to, d, k = 1) => { for (let i = from; i <= to; i++) if (you[i]) out[i] = { x: you[i].x + d.x * k, y: you[i].y + d.y * k }; };
  if (part === 'hips') { const d = minus(mid(t, 23, 24), mid(you, 23, 24)); shift(0, 22, d, id === 'finishWeight' ? 1 : .45); shift(23, 24, d); shift(25, 26, d, .5); }
  else if (part === 'head') shift(0, 10, minus(headAt(t), headAt(you)));
  else if (part === 'spine') { // tip the upper body around the hips
    const h = mid(you, 23, 24), a = mid(you, 11, 12), b = mid(t, 11, 12), r = Math.atan2(b.y - h.y, b.x - h.x) - Math.atan2(a.y - h.y, a.x - h.x), c = Math.cos(r), n = Math.sin(r);
    for (let i = 0; i < 23; i++) out[i] = { x: h.x + (you[i].x - h.x) * c - (you[i].y - h.y) * n, y: h.y + (you[i].x - h.x) * n + (you[i].y - h.y) * c };
  } else if (part === 'feet') {
    const c = mid(you, 27, 28).x, half = far(you[11], you[12]) * rangeOf('stance', s.club).typical / 2;
    for (const i of [27, 28]) { const d = { x: c + half * (Math.sign(you[i].x - c) || 1) - you[i].x, y: 0 }; for (const j of [i, i + 2, i + 4]) out[j] = plus([you[j]], d)[0]; out[i - 2] = { x: you[i - 2].x + d.x * .5, y: you[i - 2].y }; } }
  else if (part === 'arms' || part === 'shoulders') { const d = minus(mid(you, 11, 12), mid(t, 11, 12)); for (const i of part === 'arms' ? [13, 14, 15, 16] : [11, 12, 13, 14, 15, 16]) out[i] = { x: t[i].x + d.x, y: t[i].y + d.y };
    for (let i = 17; i < 23; i++) { const w = i % 2 ? 15 : 16; if (you[i]) out[i] = plus([you[i]], minus(out[w], you[w]))[0]; } } // the pro model has no fingers, so yours follow the wrist
  else if (part === 'leadArm') { // same shoulder and direction, but long
    const S = you[11 + lead], W = you[15 + lead], reach = far(S, you[13 + lead]) + far(you[13 + lead], W), len = far(S, W) || 1, k = Math.max(1, reach * .97 / len);
    const w = { x: S.x + (W.x - S.x) * k, y: S.y + (W.y - S.y) * k }; shift(15, 22, minus(w, W)); out[13 + lead] = { x: (S.x + w.x) / 2, y: (S.y + w.y) / 2 };
  } else if (part === 'legs') { for (const i of [23, 24, 25, 26]) out[i] = t[i]; shift(0, 22, minus(mid(t, 23, 24), mid(you, 23, 24))); }
  else if (part === 'trailLeg' || part === 'leadLeg') { // bend the knee as much as it should be; the foot stays, the body rises or drops with it
    const front = part === 'leadLeg', [h, k, a] = front ? [23 + lead, 25 + lead, 27 + lead] : [24 - lead, 26 - lead, 28 - lead], bend = p => { const u = minus(p[h], p[k]), v = minus(p[a], p[k]); return Math.acos((u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y))); };
    const thigh = far(you[h], you[k]), shin = far(you[k], you[a]), th = Math.min(Math.PI * .98, (front ? 0 : bend(s.setup)) + rangeOf(id, s.club).typical * Math.PI / 180);
    const D = Math.sqrt(thigh ** 2 + shin ** 2 - 2 * thigh * shin * Math.cos(th)), len = far(you[h], you[a]), u = { x: (you[h].x - you[a].x) / len, y: (you[h].y - you[a].y) / len };
    const at = { x: you[a].x + u.x * D, y: you[a].y + u.y * D }, along = (shin ** 2 + D ** 2 - thigh ** 2) / (2 * D), off = Math.sqrt(Math.max(0, shin ** 2 - along ** 2));
    const side = Math.sign((s.setup[k].x - s.setup[a].x) * -u.y + (s.setup[k].y - s.setup[a].y) * u.x) || 1; // the knee keeps bending the way it did at setup
    shift(0, 24, minus(at, you[h])); out[k] = { x: you[a].x + u.x * along - u.y * off * side, y: you[a].y + u.y * along + u.x * off * side };
  }
  if (you[HEAD]) { // the club goes where the hands go
    if (part === 'arms' && pro[HEAD]) return withClub(out, [clubAngle(pro), far(you[GRIP], you[HEAD]) / size(s.setup), 0], size(s.setup));
    const d = minus(holdAt(out), holdAt(you)); for (const i of [HEAD, GRIP]) out[i] = plus([you[i]], d)[0];
  }
  return out;
}
const planeAngle = (s, v) => s.plane + 180 + v * (Math.cos(s.plane * Math.PI / 180) > 0 ? 1 : -1); // side view: v degrees steeper than at setup
// Your hands and arms as they are, with the club where it should be.
function clubFixed(s, id, you, pro, stage) {
  const lead = s.hand === 'left' ? 1 : 0, T = size(s.setup), way = Math.sign(s.setup[11 + lead].x - s.setup[12 - lead].x) || 1, want = rangeOf(id, s.club).typical;
  const arm = p => Math.atan2(p[15 + lead].y - p[11 + lead].y, p[15 + lead].x - p[11 + lead].x) * 180 / Math.PI, turned = Math.max(0, Math.min(1, (((arm(you) - arm(s.setup)) * way % 360 + 540) % 360 - 180) / 75));
  if (id === 'clubLag' || id === 'clubPlane') { // only the way down changes, bit by bit
    const goal = stageOf(s.marks, s.marks.halfDown), w = Math.max(0, Math.min(1, (stage - 1) / (goal - 1 || 1))), to = id === 'clubLag' ? arm(you) + way * want : planeAngle(s, want);
    if (!w || (!you[HEAD] && w < .6)) return you; const now = you[HEAD] ? clubAngle(you) : to;
    return withClub(you, [now + (((to - now) % 360 + 540) % 360 - 180) * w, you[HEAD] ? far(you[GRIP], you[HEAD]) / T : 1.7, 0], T);
  }
  const a = id === 'clubSet' ? arm(you) + way * want * turned : pro[HEAD] ? clubAngle(pro) : (way > 0 ? 0 : 180) + way * want;
  return withClub(you, [a, you[HEAD] ? far(you[GRIP], you[HEAD]) / T : 1.7, 0], T);
}
const PART_BONES = (part, lead) => ({ hips: [[23,24],[11,23],[12,24],[23,25],[24,26]], spine: [[11,12],[23,24],[11,23],[12,24]], head: [], arms: [[11,13],[13,15],[12,14],[14,16]], shoulders: [[11,12],[11,23],[12,24]],
  leadArm: [[11 + lead, 13 + lead], [13 + lead, 15 + lead]], legs: [[23,25],[25,27],[24,26],[26,28]], trailLeg: [[24 - lead, 26 - lead], [26 - lead, 28 - lead]], leadLeg: [[23 + lead, 25 + lead], [25 + lead, 27 + lead]], feet: [[25,27],[26,28],[27,31],[28,32]], club: [] })[part];
function strokePart(ctx, p, part, hand, col, T, w, dash) {
  if (part === 'club') return stick(ctx, p, col, T, w);
  const list = PART_BONES(part, hand === 'left' ? 1 : 0), H = headAt(p);
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; if (dash) ctx.setLineDash([T * .1, T * .13]);
  for (const [c, k] of [['rgba(0,0,0,.55)', w + .05], [col, w]]) {
    ctx.strokeStyle = c; ctx.lineWidth = T * k; ctx.beginPath();
    for (const [a, b] of list) { ctx.moveTo(p[a].x, p[a].y); ctx.lineTo(p[b].x, p[b].y); }
    for (const [a, b] of list) if (b === 15 || b === 16) { const g = grip(p, b); ctx.moveTo(p[b].x, p[b].y); ctx.lineTo(g.x, g.y); }
    if (part === 'head') { ctx.moveTo(H.x + T * .25, H.y); ctx.arc(H.x, H.y, T * .25, 0, 7); }
    ctx.stroke();
  }
  ctx.restore();
}
function wholeBody(ctx, p, T) {
  bones(ctx, p, 'rgba(0,0,0,.45)', T, .055); bones(ctx, p, 'rgba(255,255,255,.92)', T, .03);
  stick(ctx, p, 'rgba(255,255,255,.92)', T, .03);
  const H = headAt(p); ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = T * .03; ctx.beginPath(); ctx.arc(H.x, H.y, T * .25, 0, 7); ctx.stroke(); ctx.restore();
}
function push(ctx, you, fix, part, hand, T) { // the yellow "move this way" arrows
  if (part === 'club' && !you[HEAD]) return;
  if (part === 'feet') { for (const i of [27, 28]) arrow(ctx, you[i], fix[i], T * 1.2); return; }
  const a = anchor(you, part, hand), b = anchor(fix, part, hand); arrow(ctx, a, b, T * 1.3);
}
// One fixed picture for a whole swing: every fix, and both views, use the same size and the same place, so nothing jumps.
const SHAPE = .886, STAGE_W = 780, STAGE_H = STAGE_W / SHAPE, SPLIT = 8;
const MOMENTS = ['address', 'top', 'impact', 'finish'], stageAt = (s, at) => stageOf(s.marks, s.marks[at]);
// Left and right edge of you, you corrected, and the pro, at the moment of one mistake.
function edges(s, f, id, part, stage) {
  const you = yourPose(s, f) || s.setup, pro = proPose(s, stage), xs = [you, corrected(s, id, part, you, pro, proPose(s, 0), stage), pro].flatMap(p => [...p.slice(11, 17), ...p.slice(23, 33), ...(part === 'club' && p[HEAD] ? [p[HEAD]] : [])].map(q => q.x));
  return [Math.min(...xs), Math.max(...xs)];
}
export function stageBox(s, frames, parts) { // parts: { mistake id: body part } for the mistakes shown in this swing
  const T = size(s.setup), feet = Math.max(...[27, 28, 31, 32].map(i => s.setup[i].y)), mx = mid(s.setup, 27, 28).x;
  const high = MOMENTS.flatMap((k, i) => [yourPose(s, frames[s.marks[k]]), proPose(s, i)]).filter(Boolean)
    .map(p => Math.min(headAt(p).y - T * .28, p[15].y - T * .1, p[16].y - T * .1));
  for (const { part, at } of Object.values(parts)) if (part === 'club') for (const p of [yourPose(s, frames[s.marks[at]]), proPose(s, proStage(s, at, stageAt(s, at)))]) if (p?.[HEAD]) high.push(p[HEAD].y - T * .15);
  const tall = feet - Math.min(...high);
  const widest = Math.max(...Object.entries(parts).map(([id, { part, at }]) => { const [a, b] = edges(s, frames[s.marks[at]], id, part, stageAt(s, at)); return b - a; }), 0) + T * .3;
  const h = Math.max(tall * 1.1, widest * 2.02 / SHAPE), w = h * SHAPE;
  return { x: w < s.w ? Math.max(0, Math.min(s.w - w, mx - w / 2)) : (s.w - w) / 2, y: feet - tall - (h - tall) * .4, w, h };
}
// Side by side there is only half the width, so centre on the body. Same zoom as the big picture.
export function centreOf(s, f, id, part, stage) { const [a, b] = edges(s, f, id, part, stage); return (a + b) / 2; }
function spotlight(ctx, c, T, box, strength) { // darken everything except the part to look at
  const g = ctx.createRadialGradient(c.x, c.y, T * .55, c.x, c.y, T * 1.7);
  g.addColorStop(0, 'rgba(7,10,26,.08)'); g.addColorStop(1, `rgba(7,10,26,${strength})`); ctx.fillStyle = g; ctx.fillRect(box.x, box.y, box.w, box.h);
}
const lookAt = (p, part, hand) => part === 'feet' ? mid(p, 27, 28) : anchor(p, part, hand);
// A label on the picture itself, with a line to the exact spot.
function flag(ctx, text, at, dir, colour, line, w, h) {
  const cv = ctx.canvas, z = Math.min(cv.clientHeight / cv.height, cv.clientWidth / cv.width) || .44, px = Math.max(32, Math.min(48, 14 / z)); /* never smaller than 14 px on the screen */ ctx.save(); ctx.font = `700 ${px}px -apple-system, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const W = ctx.measureText(text).width + px, H = px * 1.62, reach = Math.abs(dir.x) > Math.abs(dir.y) ? W / 2 + 95 : 105, hold = (v, a, b) => Math.max(a, Math.min(b, v));
  const c = { x: hold(at.x + dir.x * reach, W / 2 + 10, w - W / 2 - 10), y: hold(at.y + dir.y * reach, H / 2 + 10, h - H / 2 - 80) };
  ctx.lineCap = 'round'; if (line) for (const [col, lw] of [['rgba(0,0,0,.6)', 10], ['#fff', 5]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(at.x, at.y); ctx.stroke(); }
  if (line) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(at.x, at.y, 9, 0, 7); ctx.fill(); }
  ctx.fillStyle = colour; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.rect(c.x - W / 2, c.y - H / 2, W, H); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillText(text, c.x, c.y + 1); ctx.restore();
}
function blend(a, b, m) { // from your body to the corrected one; the club turns and keeps its length
  const out = a.map((p, i) => ({ x: p.x + (b[i].x - p.x) * m, y: p.y + (b[i].y - p.y) * m })); if (!a[HEAD]) return m > .5 ? b : out;
  const L = far(a[GRIP], a[HEAD]), A = clubAngle(a), t = (A + (((clubAngle(b) - A) % 360 + 540) % 360 - 180) * m) * Math.PI / 180;
  out[HEAD] = { x: out[GRIP].x + Math.cos(t) * L, y: out[GRIP].y + Math.sin(t) * L }; return out;
}
// You, with the mistake marked. m = 0 is what you did, m = 1 is your own body with it put right.
// step: 'watch' plays up to it, 'wrong' and 'right' point at it, 'move' plays your swing with it put right, 'good' has no mistake to show.
function youScene(ctx, s, f, img, stage, box, w, h, { id, part, step, m = 0, ring = 0, tag, line = '', soft = false, off = false, parts = [], heads = null, i = 0 }) { // parts: [{ part, kind }] to colour when no single mistake is shown // soft: nothing is wrong, so no red
  const T = size(s.setup), k = w / box.w, you = yourPose(s, f), px = p => ({ x: (p.x - box.x) * k, y: (p.y - box.y) * k }), hand = s.hand;
  let flags = null, named = null;
  ctx.save(); ctx.scale(k, k); ctx.translate(-box.x, -box.y);
  if (img) photo(ctx, s, f, img);
  if (you) {
    const still = step === 'watch' || step === 'good', fix = still ? you : corrected(s, id, part, you, proPose(s, stage), proPose(s, 0), stage);
    const now = m ? blend(you, fix, m) : you;
    if (step === 'watch') { ctx.fillStyle = 'rgba(7,10,26,.15)'; ctx.fillRect(box.x, box.y, box.w, box.h); }
    else if (step === 'move') { ctx.fillStyle = 'rgba(7,10,26,.6)'; ctx.fillRect(box.x, box.y, box.w, box.h); }
    else spotlight(ctx, lookAt(now, part, hand) || holdAt(you), T, box, .66);
    if (step === 'wrong' && !soft) gap(ctx, id, you, s.setup, hand, T);
    const end = step !== 'watch' && step !== 'move' ? refLine(ctx, id, you, s.setup, hand, T, s.plane) : null; if (end && line) named = [line, px(end)];
    if (heads) trail(ctx, s, heads, i, T);
    wholeBody(ctx, now, T);
    if (step === 'watch') for (const q of parts) if (q.part !== 'club' || you[HEAD]) strokePart(ctx, you, q.part, hand, KIND[q.kind], T, .075);
    if (step === 'watch' && off && !soft) strokePart(ctx, you, part, hand, YOU, T, .085); // it is already going wrong here
    if (step !== 'watch') {
      if (step === 'right') strokePart(ctx, you, part, hand, soft ? '#ffd60a' : 'rgba(255,59,48,.9)', T, .025); // where you were stays visible
      strokePart(ctx, now, part, hand, step === 'wrong' ? soft ? '#ffd60a' : YOU : PRO, T, .085);
      if (step === 'right') push(ctx, you, fix, part, hand, T);
    }
    const b = lookAt(fix, part, hand) || holdAt(you), a = lookAt(you, part, hand) || b, d = far(a, b) || 1;
    if (ring > 0 && !soft) { ctx.strokeStyle = YOU; ctx.lineWidth = T * .06; ctx.globalAlpha = 1 - ring * .6; ctx.beginPath(); ctx.arc(a.x, a.y, T * (.65 + ring * 1.2), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    // The label sits on the side the mistake leans to, so it never covers the way back.
    let lean = part === 'feet' || d < T * .02 ? { x: 1, y: 0 } : { x: (a.x - b.x) / d, y: (a.y - b.y) / d }, on = { x: -lean.x, y: -lean.y };
    if (part === 'feet') on = lean;
    if (w < STAGE_W && Math.abs(lean.x) > .7) lean = on = { x: 0, y: part === 'feet' ? -1 : 1 }; // no room beside the body, so go below it
    if (step === 'wrong' && tag) flags = [tag, px(part === 'feet' ? you[you[27].x > you[28].x ? 27 : 28] : a), lean, soft ? '#0d1330' : '#d3281c', true];
    if (step === 'right' && m > .95 && tag) flags = ['Move here', px(part === 'feet' ? fix[fix[27].x > fix[28].x ? 27 : 28] : b), on, '#0a7d46', false];
  }
  ctx.restore();
  if (named) { // the white line says what it is
    const cv = ctx.canvas, z = Math.min(cv.clientHeight / cv.height, cv.clientWidth / cv.width) || .6, size = 14 / z; ctx.save(); ctx.font = `650 ${size}px -apple-system, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const W = ctx.measureText(named[0]).width + size, H = size * 1.6, x = Math.max(W / 2 + 8, Math.min(w - W / 2 - 8, named[1].x)), y = Math.max(H / 2 + 8, Math.min(h - H / 2 - 8, named[1].y + (id.startsWith('spine') || id === 'tiltTop' || id.startsWith('headUp') || id === 'headSide' || id === 'headFront' || id.startsWith('hands') || id === 'clubTop' ? -H * .7 : H * .7))); ctx.fillStyle = 'rgba(11,16,36,.82)'; ctx.fillRect(x - W / 2, y - H / 2, W, H); ctx.fillStyle = '#fff'; ctx.fillText(named[0], x, y + 1); ctx.restore();
  }
  if (flags) flag(ctx, ...flags, w, h);
}
export function drawFix(cv, s, f, img, stage, box, { pair = false, half = 0, centre, at, ...o }) { // half: only you, in a tall picture this wide, to go next to another one
  if (half) pair = true; const ctx = cv.getContext('2d'), W = half || STAGE_W; if (cv.width !== W || cv.height !== STAGE_H) { cv.width = W; cv.height = STAGE_H; }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, STAGE_H);
  const w = half || (pair ? (STAGE_W - SPLIT) / 2 : STAGE_W), bw = box.w * w / STAGE_W, view = pair ? { ...box, x: centre - bw / 2, w: bw } : box;
  const panel = (x, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(x, 0, w, STAGE_H); ctx.clip(); ctx.translate(x, 0); fn(); ctx.restore(); };
  panel(0, () => youScene(ctx, s, f, img, stage, view, w, STAGE_H, o));
  if (!pair || half) return;
  ctx.fillStyle = '#eef1f8'; ctx.fillRect(w, 0, SPLIT, STAGE_H);
  panel(w + SPLIT, () => {
    const T = size(s.setup), pro0 = proPose(s, 0), body = proPose(s, proStage(s, at, stage)), pro = o.id === 'clubPlane' && o.step !== 'watch' && stage > 1 ? withClub(body, [planeAngle(s, rangeOf(o.id, s.club).typical), 1.75, 0], T) : body, k = w / view.w; ctx.scale(k, k); ctx.translate(-view.x, -view.y);
    ctx.fillStyle = '#000'; ctx.fillRect(view.x, view.y, view.w, view.h); ground(ctx, s, view, T); figure(ctx, pro, T, s.hand);
    if (o.step !== 'watch') { refLine(ctx, o.id, pro, pro0, s.hand, T, s.plane); if (o.part !== 'club' || pro[HEAD]) strokePart(ctx, pro, o.part, s.hand, PRO, T, .085); }
  });
}
export const spotOf = (s, f, part) => { const you = yourPose(s, f) || s.setup; return (part !== 'club' && lookAt(you, part, s.hand)) || holdAt(you); }; // where to look for one mistake
export const bodySize = s => mid(s.setup, 27, 28).y - headAt(s.setup).y; // how tall you are in the picture at setup, to show two swings equally large
// Live practice: you on camera, mirrored, with the place to move to in green.
export function drawPractice(cv, video, s, you, stage, { id, part, state }) { // state: free, wrong, right
  const { w, h } = s, ctx = cv.getContext('2d');
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  ctx.save(); if (s.mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, 0, 0, w, h);
  if (you) {
    const T = size(s.setup || you);
    if (state === 'free' || !s.setup) wholeBody(ctx, you, T);
    else {
      ctx.fillStyle = 'rgba(7,10,26,.3)'; ctx.fillRect(0, 0, w, h);
      refLine(ctx, id, you, s.setup, s.hand, T); wholeBody(ctx, you, T);
      strokePart(ctx, you, part, s.hand, state === 'right' ? PRO : YOU, T, .085);
      if (state === 'wrong') { const fix = corrected(s, id, part, you, proPose(s, stage), proPose(s, 0)); strokePart(ctx, fix, part, s.hand, PRO, T, .05, true); push(ctx, you, fix, part, s.hand, T); }
    }
  }
  ctx.restore();
}
