// What your swing is compared with. The ranges come from the study of pro swings (ranges.js).
import { PRO, STUDY } from './ranges.js';
import { CLUB_PRO } from './clubmodel.js';
export { STUDY };
export const TORSO_CM = 50; // rough adult torso, only used to show distances in cm
export const CLUBS = { iron: 'Iron (like a 7)', driver: 'Driver or wood' };

// How much each check matters when choosing what to fix first.
// Rising up, weight and setup come first, because they decide whether you hit the ball cleanly.
const WEIGHT = {
  headUpS: 1.4, headUpF: 1.4, spineImpact: 1.3, hipsToBall: 1.3, setupSpine: 1.4, hipShift: 1.4, stance: 1.2, setupKnee: 1.1, armHang: 1,
  headAhead: 1.1, headSide: 1.1, headFront: 1.1, hipSway: 1.1, spineTop: 1.1, turn: 1.1, armImpact: 1, finishWeight: 1,
  tiltTop: 1.2, leadKnee: 0.9, armAfter: 0.8,
  handsTopS: 0.8, handsTopF: 0.8, trailKnee: 0.8, leadArm: 0.6, tempo: 0.5,
  clubSet: 0.9, clubLag: 1.2, clubTop: 0.6, clubPlane: 1.2,
};
// One flat picture is too rough to call these good. They only count when they are clearly off.
export const COARSE = ['leadArm', 'turn', 'armAfter'];
export const rangeOf = (id, club = 'iron') => ({ ...(PRO[club][id] || CLUB_PRO[club][id]), weight: WEIGHT[id] });
