// The coaching words. Each check: what it is, when in the swing, which body part to highlight,
// and for each direction: [what is wrong, what it does to the shot, what to do, a drill].
import { TORSO_CM } from './reference.js';
const cm = v => Math.round(Math.abs(v) * TORSO_CM);
const d = v => Math.round(Math.abs(v));
const still = 'Swing slowly with your forehead resting on a cushion against a wall. Keep touching it until your hands pass your legs.';
const wall = 'Stand with your backside touching a wall. Swing slowly without a club and keep touching the wall until after impact.';
const headUp = { label: 'Head height at impact', at: 'impact', part: 'head', group: 'rise', show: v => cm(v) === 0 ? 'same height as setup' : `${cm(v)} cm ${v > 0 ? 'higher' : 'lower'} than setup`,
  high: ['You lift up as you hit', 'When your body rises, the club rises too. You hit the top of the ball or miss it.', 'Let your head stay level or drop a little. Never let it rise before the ball is gone.', 'Stand with a cushion on top of your head, just touching a door frame or a shelf. Swing slowly without a club. If it pushes up, you rose. Do it 10 times.'],
  low: ['You drop down as you hit', 'When your body drops, the club reaches the ground before the ball.', 'Drop less. A few cm is normal, a hand\'s width is too much.', 'Make slow half swings. Brush the same spot on the grass every time. Do it 10 times.'] };
const headMove = { label: 'Head movement', part: 'head', at: 'impact', group: 'head', show: v => `${cm(v)} cm`,
  high: ['Your head moves too much', 'The lowest point of your swing moves with your head, so you hit the ground or the ball in a different place each time.', 'Turn your chest under your head. A little movement is fine, up to about a hand\'s width.', 'Swing slowly with your shadow in front of you. Put a ball on the shadow of your head and keep it covered until your hands pass your legs. Do it 10 times.'] };
const handsTop = { label: 'Hand height at the top', at: 'top', part: 'arms', group: 'top', show: v => `${cm(v)} cm ${v < 0 ? 'below' : 'above'} your shoulders`,
  low: ['Your backswing is short', 'A short backswing often makes you rush and pull with your arms.', 'Turn your chest further until your hands reach shoulder height or above.', 'Swing back slowly. Stop when your {lead} shoulder is under your chin. Check your hands are at least as high as your shoulders. Hold for two seconds, then swing. Do it 10 times.'],
  high: ['Your hands go too high at the top', 'Lifting the arms without turning makes it hard to return the club to the ball.', 'Stop the backswing when your chest stops turning.', 'Cross your arms on your chest and turn back. That is as far as your arms should go too.'] };

export const TEXT = {
  // Side view
  setupSpine: { label: 'Back angle at setup', at: 'address', part: 'spine', group: 'setup', show: v => `${d(v)}° forward`,
    low: ['You stand too upright at setup', 'Your arms have no room to swing down, so it is easy to hit the top of the ball.', 'Push your hips back and tip your chest toward the ball.', 'Hold the club along your back so it touches your head, back and tailbone. Bend from the hips without losing any of the three.'],
    high: ['You bend over too much at setup', 'You will have to stand up during the swing to make room, and that causes misses.', 'Stand taller, with your chest a little higher.', 'Stand straight, bend from the hips only until the club touches the ground, then soften your knees.'] },
  setupKnee: { label: 'Knee bend at setup', at: 'address', part: 'legs', group: 'setup', show: v => `${Math.round(180 - v)}° of bend`,
    low: ['Your knees are too bent at setup', 'You are sitting down, which makes it hard to turn and easy to rise up.', 'Straighten your legs until the knees are only just unlocked.', 'Lock your knees, then unlock them slightly. Stop there.'],
    high: ['Your legs are too straight at setup', 'Stiff legs put you off balance and make your upper body do all the work.', 'Unlock your knees.', 'Bounce lightly twice before each swing and keep the bend you land in.'] },
  armHang: { label: 'Arms at setup', at: 'address', part: 'arms', group: 'setup', show: v => cm(v) < 1 ? 'hands under your shoulders' : `hands ${cm(v)} cm ${v < 0 ? 'inside' : 'in front of'} your shoulders`,
    low: ['Your hands are too close to your body at setup', 'There is no room for your arms, so you have to move out of the way to hit the ball.', 'Stand slightly further from the ball and let your arms hang straight down.', 'Let go with your {trail} hand and let it hang. The grip should be where that hand hangs.'],
    high: ['You reach for the ball at setup', 'Reaching pulls you toward your toes and off balance.', 'Stand closer and let your arms hang straight down.', 'Let go with your {trail} hand and let it hang. The grip should be where that hand hangs.'] },
  spineTop: { label: 'Back angle at the top', at: 'top', part: 'spine', group: 'backswing', show: v => `${d(v)}° ${v < 0 ? 'more upright' : 'more bent'} than setup`,
    low: ['You stand up in the backswing', 'You must then drop back down at exactly the right moment to hit the ball cleanly.', 'Keep your chest tipped over the ball while you turn.', still],
    high: ['You dip down in the backswing', 'You must then rise at exactly the right moment, or you hit the ground first.', 'Turn your shoulders without dropping your chest.', 'Cross your arms on your chest and turn back slowly, keeping your belt at the same height.'] },
  handsTopS: handsTop,
  trailKnee: { label: 'Back knee at the top', at: 'top', part: 'trailLeg', group: 'legs', show: v => `${d(v)}° ${v > 0 ? 'straighter' : 'more bent'} than setup`,
    low: ['Your {trail} knee bends more as you go back', 'Your body drops, so the club can hit the ground first.', 'Keep the {trail} knee steady as you turn.', 'Swing back slowly. Look down at your {trail} knee at the top. It should point where it started. Do it 10 times.'],
    high: ['Your {trail} leg locks straight as you go back', 'Your hips tip and your body rises, which changes where the club comes down.', 'Keep a little bend in your {trail} knee.', 'Swing back slowly and stop at the top. Check your {trail} knee is still soft. Do it 10 times.'] },
  spineImpact: { label: 'Back angle at impact', at: 'impact', part: 'spine', group: 'rise', show: v => `${d(v)}° ${v < 0 ? 'more upright' : 'more bent'} than setup`,
    low: ['You stand up as you hit', 'Your body pulls the club away from the ball, so you hit the top of it or miss.', 'Keep your chest tipped over the ball until it is gone.', wall],
    high: ['You fold down as you hit', 'Your body gets closer to the ground, so the club hits the ground first.', 'Keep your chest at the same height on the way down.', 'Make slow half swings. Brush the same spot on the grass every time. Do it 10 times.'] },
  hipsToBall: { label: 'Hips at impact', at: 'impact', part: 'hips', group: 'rise', show: v => cm(v) < 1 ? 'stay in place' : `${cm(v)} cm ${v < 0 ? 'back from' : 'toward'} the ball`,
    low: ['Your hips slide away from the ball', 'You lose balance and reach for the ball.', 'Keep your weight in the middle of your feet.', 'Swing slowly without a ball. Feel even pressure under your toes and heels. Do it 10 times.'],
    high: ['Your hips push toward the ball', 'They take the space your arms need, so you stand up and hit it badly.', 'Keep your backside where it was at setup.', wall] },
  headUpS: headUp, headSide: headMove,
  // Front view
  stance: { label: 'Stance width', at: 'address', part: 'feet', group: 'setup', show: v => v > .95 && v < 1.05 ? 'feet as wide as your shoulders' : `feet ${v < 1 ? 'narrower' : 'wider'} than your shoulders (${v.toFixed(1)}×)`,
    low: ['Your feet are too close together', 'You have no stable base, so you sway to keep your balance.', 'Put your feet a little wider than your shoulders.', 'Lay two clubs on the ground, a little wider than your shoulders. Stand with one foot on each. Pick them up without moving your feet, then swing.'],
    high: ['Your feet are too far apart', 'Your hips cannot turn, so your weight stays on the back foot.', 'Bring your feet in until they are a little wider than your shoulders.', 'Lay two clubs on the ground, a little wider than your shoulders. Stand with one foot on each. Pick them up without moving your feet, then swing.'] },
  turn: { label: 'Shoulder turn', at: 'top', part: 'shoulders', group: 'top', show: v => `${d(v)}° as the camera sees it`,
    low: ['You do not turn your shoulders enough', 'You swing with your arms only, which is weak and hard to repeat.', 'Turn your back to where the ball will go.', 'Cross your arms on your chest and turn until your {lead} shoulder is under your chin. Do 10 before you hit balls.'] },
  handsTopF: handsTop,
  hipSway: { label: 'Hips in the backswing', at: 'top', part: 'hips', group: 'backswing', show: v => cm(v) < 1 ? 'stay in place' : `${cm(v)} cm toward your ${v > 0 ? 'back' : 'front'} foot`,
    low: ['You lean onto your {lead} foot going back', 'Your weight is already in front, so you fall back when you hit.', 'Keep your hips in the middle and feel your weight on your {trail} foot.', 'Swing back slowly without a ball. Stop at the top and lift your {lead} heel. If you fall forward, your weight was on the wrong foot. Do it 10 times.'],
    high: ['Your hips slide sideways going back', 'You must slide back the same distance to hit the ball cleanly, and that is hard to repeat.', 'Turn your hips on the spot instead of sliding them.', 'Stand with your {trail} hip almost touching a chair. Turn back without bumping it.'] },
  leadArm: { label: 'Front arm at the top', at: 'top', part: 'leadArm', group: 'arms', show: v => `${Math.round(180 - v)}° of bend`,
    low: ['Your {lead} arm folds at the top', 'The club has to travel a different path down, so contact changes every time.', 'Keep your {lead} arm long. Stop the backswing when it wants to bend.', 'Swing back with only your {lead} arm, stop when it starts to bend, then add your other hand.'] },
  hipShift: { label: 'Weight shift at impact', at: 'impact', part: 'hips', group: 'weight', show: v => `hips ${cm(v)} cm toward your ${v < 0 ? 'back' : 'front'} foot`,
    low: ['Your weight stays on your back foot', 'The club reaches the ground too early, so you hit the ground first or catch the top of the ball.', 'Push your hips toward your {lead} foot before your arms come down.', 'Make half swings. Step your {trail} foot forward after each one, as if you were walking after the ball. Do it 10 times.'],
    high: ['You slide too far over your {lead} foot', 'Your body gets ahead of the ball, so the club arrives late.', 'Turn your {lead} hip behind you instead of pushing it sideways.', 'Put a chair just outside your {lead} hip. Swing slowly without pushing into it.'] },
  headAhead: { label: 'Head position at impact', at: 'impact', part: 'head', group: 'head', show: v => cm(v) < 1 ? 'stays in place' : `${cm(v)} cm toward your ${v > 0 ? 'front' : 'back'} foot`,
    low: ['Your head falls back as you hit', 'Your weight goes backward, so the club hits the ground before the ball.', 'Keep your nose over the same spot while your hips move forward.', 'Make half swings with your feet together. If your head falls back, you lose your balance. Do it 10 times.'],
    high: ['Your head slides ahead of the ball', 'You get past the ball before the club arrives, so you hit down on it or miss.', 'Keep your head behind the ball until it is gone.', still] },
  headUpF: headUp, headFront: headMove,
  armImpact: { label: 'Front arm at impact', at: 'impact', part: 'leadArm', group: 'arms', show: v => `${Math.round(180 - v)}° of bend`,
    low: ['Your {lead} arm bends as you hit', 'The club gets shorter, so you hit the top of the ball or miss it.', 'Reach for the ball with a long {lead} arm.', 'Make small swings, from hip height to hip height. Keep your {lead} arm long the whole time. Do it 10 times.'] },
  finishWeight: { label: 'Finish balance', at: 'finish', part: 'hips', group: 'weight', show: v => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}% on the front foot`,
    low: ['You finish on your back foot', 'It shows your weight never moved through the ball.', 'Finish standing on your {lead} foot, chest facing where the ball went.', 'Swing at half speed. At the end, tap the ground with your {trail} toe. If you can tap it without falling, your weight is in the right place. Hold for three seconds, 10 times.'] },
  tiltTop: { label: 'Lean at the top', at: 'top', part: 'spine', group: 'backswing', show: v => d(v) < 2 ? 'straight up' : `${d(v)}° toward your ${v > 0 ? 'front' : 'back'} foot`,
    high: ['You lean the wrong way at the top', 'Your weight is on your {lead} foot too early. You then fall back as you hit, and the club reaches the ground first. It can also strain your lower back.', 'Turn your chest over your {trail} foot, so your back leans a little away from where the ball will go.', 'Swing back slowly without a ball and stop at the top. Your chest should be above your {trail} knee. If it is above your {lead} knee, start again. Do it 10 times.'] },
  leadKnee: { label: 'Front leg at impact', at: 'impact', part: 'leadLeg', group: 'legs', show: v => `${Math.round(180 - v)}° of bend`,
    low: ['Your {lead} leg stays bent as you hit', 'You have nothing firm to turn around. You lose speed, and the club can reach the ground too early.', 'Push your {lead} foot into the ground as you swing down, so that leg gets long.', 'Make slow half swings. Push down with your {lead} foot and feel your {lead} pocket go up and back. Stop where the ball would be and check that the leg is long. Do it 10 times.'] },
  armAfter: { label: 'Front arm after the hit', at: 'through', part: 'leadArm', group: 'arms', show: v => `${Math.round(180 - v)}° of bend`,
    low: ['Your {lead} arm folds right after you hit', 'You pull the club in instead of letting it swing out. You hit the top of the ball, or it curves away.', 'Keep both arms long after the ball, and keep turning your chest.', 'Make small swings, from hip height to hip height. Stop after each one. Both arms should be long, with the club pointing where the ball goes. Do it 10 times.'] },
  // The club, front view
  // The club, side view
  clubPlane: { label: 'Club angle coming down', at: 'halfDown', part: 'club', group: 'club', show: v => d(v) < 3 ? 'same angle as at setup' : `${d(v)}° ${v > 0 ? 'steeper' : 'flatter'} than at setup`,
    high: ['Your club comes down too steep', 'The club chops down across the ball. The ball often curves away to the {trail}, or you hit the ground first.', 'Let your hands drop down first, next to your {trail} hip. Then turn.', 'Swing to the top and stop. Drop your hands slowly until your {lead} arm is level with the ground, without turning your chest. Look at the club. It should lean the same way as at setup. Then turn and hit. Do it 10 times.'],
    low: ['Your club comes down too flat', 'The club gets stuck behind you, so it reaches the ground too early or misses the middle of the club.', 'Turn your chest as you come down, so your hands stay in front of it.', 'Hold a small towel under both arms. Swing slowly to hip height and back without dropping it. Your arms and chest move together. Do it 10 times.'] },
  clubSet: { label: 'Wrist bend going back', at: 'halfBack', part: 'club', group: 'club', show: v => `wrists bent ${d(v)}°`,
    low: ['You do not bend your wrists enough going back', 'The club stays long and heavy, so you swing with your arms and lose speed.', 'When your {lead} arm is level with the ground, the club should point up at the sky.', 'Swing back until your {lead} arm is level with the ground. Stop and look. The club should point up. Bend your wrists until it does. Do it 10 times.'],
    high: ['You bend your wrists too much going back', 'The club gets ahead of your body turn, and it is hard to bring it back to the ball.', 'Turn your chest and arms together. Let your wrists bend later.', 'Swing back slowly. Keep the club and your arms in one line until your hands pass your {trail} leg. Then let your wrists bend. Do it 10 times.'] },
  clubTop: { label: 'Club at the top', at: 'top', part: 'club', group: 'top', show: v => d(v) < 3 ? 'club level with the ground' : `club ${d(v)}° ${v < 0 ? 'short of' : 'past'} level`,
    low: ['Your club stops too early', 'The club has less room to gain speed, so you rush the way down.', 'Turn your chest further and let your wrists bend, so the club goes over your shoulder.', 'Swing back slowly until your {lead} shoulder is under your chin. Let the club drop toward level behind your head. Hold for two seconds. Do it 10 times.'],
    high: ['Your club goes too far back', 'It drops past level with the ground, and you lose control of it on the way down.', 'Stop just before the club is level with the ground.', 'Swing back slowly and ask someone to say stop when the club is level. Hold for two seconds and feel how short it is. Do it 10 times.'] },
  clubLag: { label: 'Wrist bend coming down', at: 'halfDown', part: 'club', group: 'club', show: v => `wrists bent ${d(v)}°`,
    low: ['You throw the club too early', 'Your wrists straighten before you reach the ball. The club slows down and often hits the ground first.', 'Keep your wrists bent until your hands are in front of your {trail} leg.', 'Swing to the top. Bring your hands down slowly to your {trail} hip, with the club still pointing up. Go back to the top. Do that three times, then swing through.'] },
  // Either view
  tempo: { label: 'Rhythm', at: 'top', part: 'arms', group: 'tempo', show: v => `${v.toFixed(1)} to 1`,
    low: ['You rush the backswing', 'Your body has no time to turn.', 'Take the club back more slowly.', 'Count "one, two, three" going back and "one" coming down.'],
    high: ['Your backswing is very slow', 'You lose rhythm and rush the way down.', 'Make the backswing a little quicker and smoother.', 'Count "one, two, three" going back and "one" coming down.'] },
};
const fill = (x, hand) => x.replaceAll('{lead}', hand === 'left' ? 'right' : 'left').replaceAll('{trail}', hand === 'left' ? 'left' : 'right');
export function words(id, dir, hand = 'right') {
  const [title, effect, fix, drill] = TEXT[id][dir].map(x => fill(x, hand));
  return { title, effect, fix, drill };
}

// Short things to say while you practise in front of the phone: [when the value is low, when it is high].
const CUE = {
  setupSpine: ['Tip your chest forward more.', 'Stand a little taller.'], setupKnee: ['Straighten your legs a little.', 'Bend your knees a little.'],
  armHang: ['Hands further from your body.', 'Hands closer to your body.'], stance: ['Feet wider apart.', 'Feet closer together.'],
  spineTop: ['Keep your chest down.', 'Chest a little higher.'], handsTopS: ['Turn more. Hands higher.', 'Hands a little lower.'], handsTopF: ['Turn more. Hands higher.', 'Hands a little lower.'],
  trailKnee: ['Straighten your {trail} knee a little.', 'Soften your {trail} knee.'], turn: ['Turn your shoulders more.'], hipSway: ['Hips more to your {trail}.', 'Hips more to your {lead}.'],
  leadArm: ['Straighten your {lead} arm.'], spineImpact: ['Chest down toward the ball.', 'Chest a little higher.'], hipsToBall: ['Hips toward the ball a little.', 'Push your hips back.'],
  headUpS: ['Head a little higher.', 'Head a little lower.'], headUpF: ['Head a little higher.', 'Head a little lower.'], headSide: ['', 'Head back to the circle.'], headFront: ['', 'Head back to the circle.'],
  hipShift: ['Hips more to your {lead}.', 'Hips more to your {trail}.'], headAhead: ['Head more to your {lead}.', 'Head more to your {trail}.'], armImpact: ['Straighten your {lead} arm.'], tiltTop: ['', 'Chest more over your {trail} foot.'], leadKnee: ['Straighten your {lead} leg.'], finishWeight: ['Move over your {lead} foot.'],
};
export const partOf = (id, hand) => fill(EYES[TEXT[id].part], hand);
export const cue = (id, dir, hand) => fill(CUE[id]?.[dir === 'low' ? 0 : 1] || '', hand);
export const canPractise = id => id in CUE;
// Where to stop during live practice.
export const HOLD_AT = { address: 'Get into your setup and hold it.', top: 'Swing back slowly and stop at the top.', impact: 'Swing back, come down slowly, and stop where the ball would be.', finish: 'Swing through slowly and hold your finish.' };

// The few words on the picture itself: what is off, and how. The number is the difference between the two rounded numbers in the text, so they add up.
export function tagFor(id, dir, { value: a, typical: b }) {
  const c = `${Math.abs(Math.round(a * TORSO_CM) - Math.round(b * TORSO_CM))} cm`, g = `${Math.abs(Math.round(a) - Math.round(b))}°`, low = dir === 'low';
  switch (id) {
    case 'handsTopS': case 'handsTopF': return low ? 'Hands too low' : 'Hands too high';
    case 'headUpS': case 'headUpF': return `Head ${c} too ${low ? 'low' : 'high'}`;
    case 'hipSway': case 'hipShift': case 'hipsToBall': return `Hips ${c} off`;
    case 'headAhead': return `Head ${c} off`;
    case 'armHang': return low ? 'Hands too close' : 'Hands too far away';
    case 'stance': return low ? 'Feet too close' : 'Feet too wide';
    case 'setupSpine': case 'spineTop': case 'spineImpact': return `Back ${g} too ${low ? 'upright' : 'bent'}`;
    case 'setupKnee': case 'trailKnee': return `Knee ${g} too ${low ? 'bent' : 'straight'}`;
    case 'turn': return 'Shoulders turn too little';
    case 'finishWeight': return 'Hips too far back';
    case 'leadArm': case 'armImpact': case 'armAfter': return 'Arm too bent';
    case 'leadKnee': return 'Leg too bent';
    case 'tiltTop': return 'Leans the wrong way';
    case 'headSide': case 'headFront': return 'Head moves too much';
    case 'clubSet': return low ? 'Wrists too straight' : 'Wrists too bent';
    case 'clubLag': return 'Wrists too straight';
    case 'clubPlane': return low ? 'Club too flat' : 'Club too steep';
    case 'clubTop': return low ? 'Club stops too early' : 'Club too far back';
  }
  return '';
}

// How it feels when you do it right: [when your mistake is on the low side, on the high side].
const stretch = 'You feel a stretch across your back, and your back faces where the ball will go.', shorter = 'The swing feels shorter than you are used to. That is normal.', loose = 'Your arms feel heavy and loose. You don\'t reach for anything.', still2 = 'Your chest turns while your eyes stay over the same spot.';
const FEEL = {
  setupSpine: ['Your arms hang free and your weight is in the middle of your feet.', 'You feel taller, with your chin away from your chest.'], setupKnee: ['Your legs feel tall, but not locked.', 'Your legs feel springy, as if you could jump.'],
  armHang: [loose, loose], stance: ['You feel stable. A light push would not make you step.', 'Your hips can turn both ways without getting stuck.'],
  spineTop: ['Your chest still faces the ground at the top.', 'Your belt stays at the same height all the way back.'], handsTopS: [stretch, shorter], handsTopF: [stretch, shorter], turn: [stretch],
  trailKnee: ['You feel pressure on the inside of your {trail} foot.', 'Your {trail} thigh works, but the knee stays soft.'], hipSway: ['At the top, most of your weight is on your {trail} foot.', 'Your {trail} hip turns behind you. It doesn\'t push out to the side.'],
  leadArm: ['Your {lead} arm feels long, but not stiff.'], armImpact: ['Both arms feel long when the club meets the ball.'],
  spineImpact: ['You still look at the ground where the ball was after it has gone.', 'Your chest feels as high as it was at setup.'], hipsToBall: ['You feel the same pressure under your toes and your heels.', 'Your backside feels as if it leans on a wall behind you.'],
  headUpS: ['Your legs feel as tall as they were at setup.', 'You stay down longer than you think you need to.'], headUpF: ['Your legs feel as tall as they were at setup.', 'You stay down longer than you think you need to.'], headSide: ['', still2], headFront: ['', still2],
  hipShift: ['Your {lead} foot presses into the ground before your arms come down.', 'Your {lead} leg feels like a post that you turn around.'], headAhead: ['Your hips go forward and your head stays where it was.', 'Your arms swing past while your head stays back.'],
  tiltTop: ['', 'At the top, your chest is above your {trail} foot.'], leadKnee: ['Your {lead} leg feels tall and firm when the club meets the ball.'], armAfter: ['Your arms feel long, as if you reach out to where the ball goes.'],
  finishWeight: ['You could lift your {trail} foot without falling.'], clubPlane: ['Your chest and your hands arrive together.', 'Your hands fall first. Then your chest turns.'],
  clubSet: ['The club feels light, because it stands up.', 'Club, arms and chest start together, in one piece.'], clubTop: ['You feel a stretch in your {lead} shoulder.', shorter], clubLag: ['Your hands arrive first and the club follows.'],
  tempo: ['Slow and smooth going back, as if you had time.', 'One smooth move, without a stop.'],
};
export const feel = (id, dir, hand) => fill(FEEL[id]?.[dir === 'low' ? 0 : 1] || '', hand);

// The coach's version: one short sentence at a time. [what I see, what it does to the ball (a drawing in strike.js), said in words, what to do]
const again = 'so you can hit the ball in a different place each time.', ground = 'so the club can hit the ground before the ball.', top = 'so the club can hit the top of the ball.', less = 'so the ball may not go as far.';
const handsAt = { low: ['Your hands stop too low.', 'slow', `The club has less room to speed up, ${less}`, 'Turn your chest more, until your hands are above your shoulders.'], high: ['Your hands go too high.', 'vary', `It is hard to bring the club back the same way, ${again}`, 'Stop when your chest stops turning.'] };
const headAt = { low: ['Your head drops too much.', 'ground', `The club drops with you, ${ground}`, 'Stay taller as you swing down.'], high: ['Your head goes up.', 'top', `The club goes up with you, ${top}`, 'Keep your head at the same height.'] };
const headGoes = { high: ['Your head moves too much.', 'vary', `Your whole swing moves with it, ${again}`, 'Keep your head over the same spot.'] };
const SHORT = {
  setupSpine: { low: ['You stand too upright.', 'top', `Your arms have no room, ${top}`, 'Push your hips back and tip your chest forward.'], high: ['You bend over too much.', 'vary', `You have to rise to make room, ${again}`, 'Stand taller. Lift your chest a little.'] },
  setupKnee: { low: ['Your knees bend too much.', 'top', `You easily rise as you swing, ${top}`, 'Straighten your legs, but keep your knees soft.'], high: ['Your legs are too straight.', 'slow', `Your arms do all the work, ${less}`, 'Bend your knees a little.'] },
  armHang: { low: ['Your hands are too close to your body.', 'vary', `Your arms have no room, ${again}`, 'Stand a little further from the ball.'], high: ['You reach too far for the ball.', 'vary', `You lose your balance, ${again}`, 'Stand closer and let your arms hang down.'] },
  stance: { low: ['Your feet are too close together.', 'vary', `You lose your balance, ${again}`, 'Put your feet a little wider than your shoulders.'], high: ['Your feet are too far apart.', 'ground', `Your weight stays on your {trail} foot, ${ground}`, 'Bring your feet closer together.'] },
  spineTop: { low: ['You stand up.', 'vary', `You have to drop back down in time, ${again}`, 'Keep your chest tipped over the ball.'], high: ['You dip down.', 'ground', `The club gets closer to the ground, ${ground}`, 'Keep your chest at the same height.'] },
  handsTopS: handsAt, handsTopF: handsAt, headUpS: headAt, headUpF: headAt, headSide: headGoes, headFront: headGoes,
  trailKnee: { low: ['Your {trail} knee bends more.', 'ground', `Your body drops, ${ground}`, 'Keep that knee still.'], high: ['Your {trail} leg goes straight.', 'top', `Your body rises, ${top}`, 'Keep that knee a little bent.'] },
  turn: { low: ['Your shoulders turn too little.', 'slow', `Only your arms swing, ${less}`, 'Turn your back to where the ball will go.'] },
  hipSway: { low: ['Your hips move toward your {lead} foot.', 'ground', `You fall back when you hit, ${ground}`, 'Keep your hips in the middle.'], high: ['Your hips slide to the side.', 'ground', `You don't always slide back in time, ${ground}`, 'Turn your hips on the spot.'] },
  leadArm: { low: ['Your {lead} arm bends too much.', 'vary', `The club takes a different way down, ${again}`, 'Keep that arm long.'] },
  spineImpact: { low: ['You stand up.', 'top', `The club goes up with you, ${top}`, 'Stay bent over until the ball is gone.'], high: ['You fold down.', 'ground', `The club drops with you, ${ground}`, 'Keep your chest at the same height.'] },
  hipsToBall: { low: ['Your hips move away from the ball.', 'vary', `You lose your balance, ${again}`, 'Keep your weight in the middle of your feet.'], high: ['Your hips push toward the ball.', 'top', `Your arms have no room and you stand up, ${top}`, 'Keep your backside back.'] },
  hipShift: { low: ['Your weight stays on your {trail} foot.', 'ground', `The club comes down too early, ${ground}`, 'Push your hips toward your {lead} foot.'], high: ['Your hips slide too far forward.', 'vary', `Your body gets there before the club, ${again}`, 'Turn your hips. Don\'t push them sideways.'] },
  headAhead: { low: ['Your head falls back.', 'ground', `Your weight goes back with it, ${ground}`, 'Keep your head over the same spot.'], high: ['Your head slides forward.', 'vary', `Your body gets there before the club, ${again}`, 'Keep your head back until the ball is gone.'] },
  armImpact: { low: ['Your {lead} arm bends.', 'top', `The club doesn't reach as low, ${top}`, 'Keep that arm long.'] },
  finishWeight: { low: ['You finish on your {trail} foot.', 'ground', `Your weight didn't move forward, ${ground}`, 'Finish standing on your {lead} foot.'] },
  tiltTop: { high: ['Your back leans the wrong way.', 'ground', `You fall back when you hit, ${ground}`, 'Turn your chest over your {trail} foot.'] },
  leadKnee: { low: ['Your {lead} leg stays bent.', 'slow', `You have nothing firm to turn around, ${less}`, 'Push that foot into the ground, so the leg gets long.'] },
  armAfter: { low: ['Your {lead} arm folds right after the hit.', 'top', `You pull the club up too soon, ${top}`, 'Keep both arms long after the ball.'] },
  clubPlane: { high: ['The club comes down too steep.', 'curve', 'It cuts across the ball, so the ball can curve away.', 'Drop your hands first. Then turn.'], low: ['The club comes down too flat.', 'ground', `It gets stuck behind you, ${ground}`, 'Turn your chest as you swing down.'] },
  clubSet: { low: ['Your wrists stay too straight.', 'slow', `The club feels heavy and slow, ${less}`, 'Bend your wrists, so the club points up.'], high: ['Your wrists bend too much.', 'vary', `It is hard to bring the club back the same way, ${again}`, 'Let your wrists bend later.'] },
  clubTop: { low: ['The club stops too early.', 'slow', `It has less room to speed up, ${less}`, 'Turn more and let your wrists bend.'], high: ['The club goes too far back.', 'vary', `You lose control of it, ${again}`, 'Stop a little earlier.'] },
  clubLag: { low: ['Your wrists straighten too early.', 'ground', `The club gets there too soon, ${ground}`, 'Keep your wrists bent a little longer.'] },
  tempo: { low: ['You swing back too fast.', 'vary', `Your body has no time to turn, ${again}`, 'Swing back more slowly.'], high: ['You swing back very slowly.', 'vary', `You then rush the way down, ${again}`, 'Swing back in one smooth move.'] },
};
const EYES = { spine: 'back', legs: 'knees', arms: 'hands', trailLeg: '{trail} knee', leadLeg: '{lead} leg', hips: 'hips', head: 'head', feet: 'feet', shoulders: 'shoulders', leadArm: '{lead} arm', club: 'club' }, WHILE = { address: 'before you start', halfBack: 'as you swing back', top: 'as you swing back', halfDown: 'as you swing down', impact: 'as you hit', through: 'just after you hit', finish: 'at the end' };
export function coach(id, dir, hand = 'right') { const [see, ball, why, fix] = SHORT[id][dir].map(x => fill(x, hand)); return { look: fill(`${TEXT[id].at === 'address' ? 'Look at' : 'Watch'} your ${id === 'clubSet' || id === 'clubLag' ? 'wrists and the club' : EYES[TEXT[id].part]} ${WHILE[TEXT[id].at]}.`, hand), see, ball, why: /^(The club|It) /.test(why) ? why.replace('so the club can', 'so it can') : why, fix }; }

// How much, in things you can see on yourself. The cm are rough, so they are rounded and always "about".
const LIKE = [[3.5, 'two fingers'], [6.5, 'three fingers'], [11.5, 'the width of your hand'], [22.5, 'the length of your hand'], [36, 'the length of your shoe']];
const size = v => { const n = v < 10 ? Math.round(v) : Math.round(v / 5) * 5, like = LIKE.find(q => v <= q[0])?.[1]; return { n, say: `about ${n} cm`, like: like ? `, ${like}` : '', that: like ? ` That is ${like}.` : '' }; };
export function amount(s, x) { // { off: how far off you are, fix: what to do, with the amount in it }
  const c = s.checks.find(q => q.id === x.id); if (!c || x.tune) return {}; const v = Math.abs(c.value - c.typical) * TORSO_CM, low = x.dir === 'low', q = size(v), gap = Math.abs(c.value - c.typical);
  if (x.id === 'stance') { const g = s.setup, w = Math.hypot(g[11].x - g[12].x, g[11].y - g[12].y), T = Math.hypot((g[11].x + g[12].x - g[23].x - g[24].x) / 2, (g[11].y + g[12].y - g[23].y - g[24].y) / 2), each = size(gap * w / T * TORSO_CM / 2); return each.n < 2 ? {} : { fix: `Move each foot ${low ? 'out' : 'in'} by ${each.say}${each.like}.` }; }
  if (q.n < 2) return {};
  if (['hipSway', 'hipShift', 'hipsToBall', 'headAhead'].includes(x.id)) return { off: `${TEXT[x.id].part === 'head' ? 'It is' : 'They are'} ${q.say} out of place.${q.that}` };
  if (['headUpS', 'headUpF'].includes(x.id)) return { off: `It is ${q.say} too ${low ? 'low' : 'high'}.${q.that}` };
  if (['handsTopS', 'handsTopF'].includes(x.id)) return { off: `They are ${q.say} too ${low ? 'low' : 'high'}.${q.that}` };
  if (x.id === 'armHang') return { off: `They are ${q.say} too ${low ? 'close' : 'far away'}.${q.that}` };
  if (['headSide', 'headFront'].includes(x.id)) return { off: `It moves ${size(Math.abs(c.value) * TORSO_CM).say}.` };
  if (x.id === 'clubTop' && x.sure && gap >= 30) return { off: gap > 70 ? 'It has about a quarter of a circle to go.' : 'It is clearly off, not only a little.' };
  return ['setupSpine', 'spineTop', 'spineImpact', 'setupKnee', 'trailKnee', 'tiltTop', 'leadKnee', 'clubPlane', 'clubSet', 'clubLag'].includes(x.id) && x.sure ? { off: gap < 12 ? 'Only a little, but enough to matter.' : 'It is clearly off, not only a little.' } : {};
}

// What you did well, said in full.
export const RIGHT = {
  setupSpine: 'You bend forward the right amount', setupKnee: 'Your knees are bent the right amount', armHang: 'Your hands are the right distance from you', stance: 'Your feet are the right width apart',
  spineTop: 'You keep your back angle going back', handsTopS: 'Your hands go high enough', handsTopF: 'Your hands go high enough', trailKnee: 'Your back knee stays steady', hipSway: 'Your hips stay in the middle going back', turn: 'You turn your shoulders', leadArm: 'Your front arm stays long',
  spineImpact: 'You stay bent over the ball as you hit', hipsToBall: 'Your hips keep their distance from the ball', headUpS: 'Your head stays at a good height', headUpF: 'Your head stays at a good height', headSide: 'Your head stays steady', headFront: 'Your head stays steady', hipShift: 'Your weight moves to your front foot', headAhead: 'Your head stays in place as you hit', armImpact: 'Your front arm is long when you hit',
  tiltTop: 'You lean the right way at the top', leadKnee: 'Your front leg is long when you hit', armAfter: 'Your arms stay long after the hit',
  finishWeight: 'You finish on your front foot', clubPlane: 'Your club comes down at a good angle', clubSet: 'You bend your wrists enough going back', clubTop: 'Your club stops in the right place', clubLag: 'You keep your wrists bent coming down', tempo: 'Your rhythm is good',
};

// What the two ends of each measurement mean: [low, high].
export const ENDS = {
  setupSpine: ['Upright', 'Bent over'], setupKnee: ['Bent', 'Straight'], armHang: ['Close to you', 'Far from you'], spineTop: ['Upright', 'Bent over'], spineImpact: ['Upright', 'Bent over'], handsTopS: ['Hands low', 'Hands high'], handsTopF: ['Hands low', 'Hands high'],
  trailKnee: ['More bent', 'Straighter'], hipsToBall: ['Away from the ball', 'Toward the ball'], headUpS: ['Lower', 'Higher'], headUpF: ['Lower', 'Higher'], headSide: ['Still', 'Moves a lot'], headFront: ['Still', 'Moves a lot'], stance: ['Narrow', 'Wide'], turn: ['Small turn', 'Big turn'],
  hipSway: ['Toward front foot', 'Toward back foot'], hipShift: ['Toward back foot', 'Toward front foot'], headAhead: ['Toward back foot', 'Toward front foot'], leadArm: ['Bent arm', 'Long arm'], armImpact: ['Bent arm', 'Long arm'], armAfter: ['Bent arm', 'Long arm'], leadKnee: ['Bent leg', 'Long leg'], tiltTop: ['Toward back foot', 'Toward front foot'], finishWeight: ['Back foot', 'Front foot'],
  clubSet: ['Straight wrists', 'Bent wrists'], clubLag: ['Straight wrists', 'Bent wrists'], clubTop: ['Short', 'Past level'], clubPlane: ['Flat', 'Steep'], tempo: ['Quick back', 'Slow back'],
};

// How a measurement reads in a sentence.
const NOUN = { hipSway: 'Hips', hipsToBall: 'Hips', headAhead: 'Head', headUpS: 'Head', headUpF: 'Head', headSide: 'Head moved', headFront: 'Head moved', handsTopS: 'Hands', handsTopF: 'Hands' };
export const cap = (id, v) => `${NOUN[id] ? NOUN[id] + ' ' : ''}${TEXT[id].show(v)}`.replace(/^./, x => x.toUpperCase()).replace(/(\d) cm/g, '$1 cm');
const AIM = { clubTop: 'Club just short of level', clubSet: 'Club pointing up', leadArm: 'A long front arm', armImpact: 'A long front arm', armAfter: 'A long front arm', leadKnee: 'A long front leg' }; // a flat video exaggerates the bend, so the pro number would mislead
export const aimOf = c => AIM[c.id] || cap(c.id, c.typical);
