// Turns several readings of one swing into one clear piece of advice. No camera or screen code here.
import { grade } from './analysis.js';
import { TEXT, words } from './coaching.js';
import { rangeOf, COARSE } from './reference.js';

const middle = a => { const s = [...a].sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

// One answer per check from all readings. sure: far off, and every reading says so. maybe: a little off, or the readings disagree.
// hard: things like the club, which is thin and blurred. One swing is never enough to be certain about those.
export function combine(reads, club, hard = false) {
  const n = reads.length;
  return [...new Set(reads.flatMap(r => r.map(c => c.id)))].map(id => {
    const all = reads.map(r => r.find(c => c.id === id)).filter(Boolean), seen = all.filter(c => c.status !== 'unsure');
    if (!seen.length || seen.length < n / 2) return { ...all[0], status: 'unsure', dir: null, sure: false, votes: 0, reads: n };
    const g = grade(id, middle(seen.map(c => c.value)), true, club), votes = g.dir ? seen.filter(c => c.dir === g.dir).length : 0;
    const wild = seen.length < n || Math.max(...seen.map(c => c.over)) - Math.min(...seen.map(c => c.over)) > 1.5; // the readings are far apart
    const clear = g.status === 'bad' && votes === n && !wild, sure = clear && !hard, off = g.dir && g.over > .5; // closer than that is my own error or a normal difference, also when every reading sees it
    return { ...g, status: sure ? 'bad' : off ? 'warn' : COARSE.includes(id) ? 'rough' : 'good', sure, votes, reads: n };
  });
}

// What usually leads to what. When both are there, the cause is the one to work on.
const CAUSE = {
  'clubTop:low': ['turn:low', 'handsTopF:low'], 'handsTopF:low': ['turn:low'], 'clubTop:high': ['handsTopF:high', 'leadArm:low'],
  'headUpF:high': ['hipShift:low'], 'headAhead:low': ['hipShift:low'], 'hipShift:low': ['hipSway:low'], 'finishWeight:low': ['hipShift:low', 'hipSway:low', 'hipSway:high'], 'armImpact:low': ['hipShift:low', 'headUpF:high'], 'hipSway:high': ['stance:high'], 'tiltTop:high': ['hipSway:low'], 'leadKnee:low': ['hipShift:low'], 'armAfter:low': ['armImpact:low', 'hipShift:low'], 'clubLag:low': ['hipShift:low'],
  'headUpS:high': ['spineImpact:low', 'hipsToBall:high'], 'spineImpact:low': ['hipsToBall:high', 'setupSpine:high'], 'hipsToBall:high': ['armHang:low', 'setupKnee:low'], 'spineTop:low': ['trailKnee:high'], 'headUpS:low': ['trailKnee:low'],
};
const key = c => `${c.id}:${c.dir}`;
export const refused = (s, id) => !!s.wrong?.some(q => q.id === id); // you said the app was wrong about this one
export const isOff = (s, id, dir) => !refused(s, id) && s.checks.some(c => c.id === id && (c.status === 'bad' || c.status === 'warn') && (!dir || c.dir === dir));

// Picks the one thing to fix. earlier: your swings before this one, same side, club and golfer, oldest first.
export function advise(all, { hand = 'right', earlier = [], club = 'iron', wrong = [] }) {
  const checks = all.filter(c => !wrong.some(q => q.id === c.id));
  const off = checks.filter(c => c.status === 'bad' || c.status === 'warn').map(c => {
    // Something that comes back swing after swing is real, even when one swing alone could not prove it.
    const past = earlier.slice(-4).filter(s => s.checks.some(x => x.id === c.id && x.status !== 'unsure')), again = past.filter(s => isOff(s, c.id, c.dir)).length + 1, habit = again >= 3 && again / (past.length + 1) >= .6;
    const sure = c.sure || (habit && c.over > .8); // a small difference that keeps coming back may just be how you are built, so it stays a maybe
    return { ...c, sure, habit, again, of: past.length + 1, score: Math.min(c.over, 4) * rangeOf(c.id, club).weight * (sure ? 1 : .45) };
  }).sort((a, b) => b.score - a.score);
  let main = off[0]; const old = earlier.at(-1)?.main;
  if (main && old && !earlier.at(-1).wrong?.some(q => q.id === old.id)) { const same = off.find(c => c.id === old.id && c.dir === old.dir && c.sure); if (same && main.score < same.score * 1.6) main = same; } // stay on one thing until it is better
  for (let k = 0; k < 3 && main; k++) { const why = (CAUSE[key(main)] || []).map(x => off.find(c => key(c) === x)).find(c => c && (c.sure || !main.sure || (c.over > .6 && c.votes === c.reads)) && c.over > .3); if (!why) break; main = why; }
  const leads = main ? off.filter(c => c !== main && follows(c, main, off)) : [], rest = off.filter(c => c !== main && !leads.includes(c)), slim = c => ({ id: c.id, dir: c.dir, sure: c.sure, votes: c.votes, reads: c.reads, again: c.again, of: c.of, habit: c.habit });
  if (main) return { main: slim(main), leads: leads.map(slim), rest: rest.map(slim) };
  // Nothing wrong? Then name the biggest difference that is left, so there is always a next step.
  const next = checks.filter(c => c.status === 'good' && c.id !== 'tempo' && c.lean > .35).sort((a, b) => b.lean - a.lean)[0];
  return { main: next ? { id: next.id, dir: next.side, tune: true } : null, leads: [], rest: [] };
}
function follows(c, main, off) { const up = CAUSE[key(c)] || []; return up.includes(key(main)) || up.some(x => { const y = off.find(o => key(o) === x); return y && y !== c && (CAUSE[key(y)] || []).includes(key(main)); }); }

// How certain this is, in words you can check yourself.
export function proof(m) {
  if (!m || m.tune) return '';
  if (m.habit && m.again > 1) return `You did it in ${m.again} of your last ${m.of} swings`;
  if (m.id.startsWith('club') && !m.sure) return 'The club is thin and blurry, so I need to see this in more swings';
  return m.votes === m.reads && m.reads > 1 ? m.sure ? `I checked this swing ${m.reads} times and saw it every time` : 'I saw it every time, but it is small or hard to measure' : m.reads > 1 ? `I checked ${m.reads} times and saw it ${m.votes === 1 ? 'once' : `${m.votes} times`}` : 'I could only check it once';
}
export function spoken(s) {
  const m = s.main; if (!s.checks.some(c => c.status !== 'unsure')) return 'I could not see you clearly enough to judge that one.';
  if (!m) return 'Nothing to fix on that one.'; const w = words(m.id, m.dir, s.hand);
  return m.tune ? `Nothing wrong there. To get closer to the pros: ${w.fix}` : `${m.sure ? '' : 'Maybe: '}${w.title}. ${w.fix}`;
}

/* ---------- over time ---------- */
const DAY = 864e5;
// Every mistake you made lately: how often now, and how often before. Weeks when there is enough of both, otherwise your newest swings against the ones before.
export function progress(swings, now = Date.now()) {
  const mine = swings.filter(s => s.who !== 'other').sort((a, b) => a.id - b.id), week = mine.filter(s => s.id > now - 7 * DAY), last = mine.filter(s => s.id <= now - 7 * DAY && s.id > now - 14 * DAY), weeks = week.length >= 3 && last.length >= 3;
  const cut = Math.min(8, mine.length >> 1), A = weeks ? week : mine.slice(-cut || mine.length), B = weeks ? last : cut ? mine.slice(-2 * cut, -cut) : [], out = [];
  for (const k of new Set([...A, ...B].flatMap(s => s.checks.filter(c => c.dir && (c.status === 'bad' || c.status === 'warn')).map(c => `${c.id}:${c.dir}`)))) {
    const [id, dir] = k.split(':'), count = list => { const q = list.filter(s => s.checks.some(c => c.id === id && c.status !== 'unsure')); return { n: q.length, k: q.filter(s => isOff(s, id, dir)).length }; }, a = count(A), b = count(B);
    if (a.n < 2 || (a.k < 2 && b.k < 2)) continue;
    const change = a.n >= 4 && b.n >= 4 ? a.k / a.n - b.k / b.n : null;
    out.push({ id, dir, now: a, before: b, change, trend: change == null ? 'new' : change <= -.25 ? 'better' : change >= .25 ? 'worse' : 'same', swings: mine.filter(s => s.checks.some(c => c.id === id && c.status !== 'unsure')).slice(-14).map(s => ({ id: s.id, off: isOff(s, id, dir) })) });
  }
  return { weeks, size: [A.length, B.length], list: out.sort((x, y) => y.now.k / y.now.n * rangeOf(y.id).weight - x.now.k / x.now.n * rangeOf(x.id).weight) };
}
